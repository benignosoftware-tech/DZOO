window.Simulateur = window.Simulateur || {};

window.Simulateur.LOGIC = {

    calculer: function(inputs, mode) {
        const resultats = {
            erreurs: [],
            warnings: [],
            metrics: {},
            financier: {},
            capex: {} 
        };

        // --- 1. CONFIGURATION DU FLUX (CAPACITÉ TECHNIQUE MAX) ---
        const groupesParHeure = inputs.Objectif_Flux / inputs.Pers_Par_Groupe;
        const intervalleTheorique = 60 / groupesParHeure;
        
        if (intervalleTheorique < inputs.Intervalle_Min_Entree) {
            resultats.warnings.push(`Flux irréaliste : Intervalle théorique (${intervalleTheorique.toFixed(1)} min) trop court.`);
        }
        
        const intervalleReel = Math.max(intervalleTheorique, inputs.Intervalle_Min_Entree);
        // Ceci est le FLUX MAXIMALE POSSIBLE (100% de charge)
        const fluxReelCalculé = (60 / intervalleReel) * inputs.Pers_Par_Groupe;

        resultats.metrics.Intervalle_Reel = intervalleReel;
        resultats.metrics.Flux_Cible_Horaire = fluxReelCalculé;

        // --- 2. BESOINS VR ---
        const persSimultaneesVR = (inputs.Duree_Experience / intervalleReel) * inputs.Pers_Par_Groupe;
        let casquesNecessaires = Math.ceil(persSimultaneesVR);
        
        let casquesUtilises = 0;
        if (mode === "DIMENSIONNEMENT") {
            casquesUtilises = casquesNecessaires;
        } else {
            casquesUtilises = inputs.Nombre_Casques_Dispo;
            if (persSimultaneesVR > casquesUtilises) {
                resultats.erreurs.push(`Saturation VR : Besoin de ${casquesNecessaires} casques, seulement ${casquesUtilises} dispos.`);
            }
        }
        resultats.metrics.Casques_Actifs = casquesUtilises;

        // --- 3. ESPACE & ZONES ---
        const ratios = window.Simulateur.DATA.CONSTANTES.Ratios_Zones;
        const m2 = window.Simulateur.DATA.CONSTANTES;

        let surfaceTotale = 0;
        let zones = {};

        if (mode === "DIMENSIONNEMENT") {
            const cap_Attente = Math.ceil((15 / intervalleReel) * inputs.Pers_Par_Groupe);
            const cap_Onboarding = Math.ceil((inputs.Duree_Onboarding / intervalleReel) * inputs.Pers_Par_Groupe);
            const cap_Experience = casquesUtilises; 
            const cap_Outboarding = Math.ceil((inputs.Duree_Outboarding / intervalleReel) * inputs.Pers_Par_Groupe);

            zones.Surface_Attente = cap_Attente * m2.m2_Attente_par_pers;
            zones.Surface_Onboarding = cap_Onboarding * m2.m2_Onboarding_par_pers;
            zones.Surface_Experience = cap_Experience * m2.m2_Experience_par_pers;
            zones.Surface_Outboarding = cap_Outboarding * m2.m2_Outboarding_par_pers;
            
            const surfaceNet = zones.Surface_Attente + zones.Surface_Onboarding + zones.Surface_Experience + zones.Surface_Outboarding;
            zones.Surface_Buffer = surfaceNet * 0.10;
            surfaceTotale = surfaceNet + zones.Surface_Buffer;

        } else {
            surfaceTotale = inputs.Surface_Totale_Dispo;
            zones.Surface_Attente = surfaceTotale * ratios.Attente;
            zones.Surface_Onboarding = surfaceTotale * ratios.Onboarding;
            zones.Surface_Experience = surfaceTotale * ratios.Experience;
            zones.Surface_Outboarding = surfaceTotale * ratios.Outboarding;
        }

        const cap_Attente = zones.Surface_Attente / m2.m2_Attente_par_pers;
        const cap_Onboarding = zones.Surface_Onboarding / m2.m2_Onboarding_par_pers;
        const cap_Experience = zones.Surface_Experience / m2.m2_Experience_par_pers;
        const cap_Outboarding = zones.Surface_Outboarding / m2.m2_Outboarding_par_pers;

        const capaciteLimitante = Math.min(
            cap_Attente, cap_Onboarding, cap_Experience, cap_Outboarding, casquesUtilises
        );

        const dureeCycle = inputs.Duree_Onboarding + inputs.Duree_Experience + inputs.Duree_Outboarding;
        const intervalleLimitant = Math.max(intervalleReel, (inputs.Pers_Par_Groupe * (dureeCycle/60) / capaciteLimitante));
        
        // FLUX FINAL : C'est la capacité technique MAXIMALE de la salle
        let fluxFinal = (60 / intervalleLimitant) * inputs.Pers_Par_Groupe;

        resultats.metrics.Surface_Totale = surfaceTotale;
        resultats.metrics.Flux_Final_Reel = fluxFinal;
        resultats.metrics.Taux_Saturation = (fluxFinal / inputs.Objectif_Flux) * 100;

        // --- 4. RESSOURCES HUMAINES ---
        const persSimultaneesTotales = (dureeCycle / 60) * fluxFinal;
        
        // Ratio Automatisé depuis data.js
        const ratioStaff = window.Simulateur.DATA.CONSTANTES.Ratio_Clients_Par_Staff || 10;
        
        // NOTE IMPORTANTE : Le staff est dimensionné sur la CAPACITÉ MAX (fluxFinal)
        // On ne peut pas avoir moins de staff le mardi si on veut pouvoir accueillir les gens.
        const staffRequis = Math.ceil(((dureeCycle/60) * fluxFinal) / ratioStaff);
        
        let staffUtilise = staffRequis + (inputs.Securite_Presente ? 1 : 0);

        if (mode === "VALIDATION_SITE") {
            if (staffUtilise > inputs.Nombre_Operateurs_Dispo) {
                resultats.erreurs.push(`Manque de Staff : Besoin de ${staffUtilise}, seulement ${inputs.Nombre_Operateurs_Dispo} dispos.`);
                staffUtilise = inputs.Nombre_Operateurs_Dispo;
            }
        }
        resultats.metrics.Staff_Total = staffUtilise;

        // =========================================================
        // --- 5. RENTABILITÉ HYBRIDE (B2C + B2B + MARKETING) ---
        // =========================================================
        
        // A. CALCUL DE LA PARTIE B2C (Grand Public)
        // -----------------------------------------
        const tauxSemaine = (inputs.Taux_Semaine !== undefined ? inputs.Taux_Semaine : 30) / 100;
        const tauxWeekend = (inputs.Taux_Weekend !== undefined ? inputs.Taux_Weekend : 85) / 100;

        // Flux réel B2C (Moyenne pondérée Semaine/Weekend)
        const fluxMoyenSemaine = fluxFinal * tauxSemaine;
        const fluxMoyenWeekend = fluxFinal * tauxWeekend;
        const fluxMoyenB2C = ((fluxMoyenSemaine * 5) + (fluxMoyenWeekend * 2)) / 7;

        // Panier moyen B2C
        const panierMoyenB2C = inputs.Prix_Entree + (inputs.Revenu_Annexe || 0);
        
        // CA Horaire généré par le B2C (quand la salle est ouverte au public)
        const caHoraireB2C = fluxMoyenB2C * panierMoyenB2C;


        // B. CALCUL DE LA PARTIE B2B (Privatisation)
        // ------------------------------------------
        // Le prix B2B est fixe à l'heure (ex: 500€/h peu importe le nombre de joueurs)
        const caHoraireB2B = inputs.Prix_Heure_B2B || 0;


        // C. CONSOLIDATION (MIX B2C / B2B)
        // --------------------------------
        const partB2B = (inputs.Part_CA_B2B || 0) / 100; // ex: 0.10
        const partB2C = 1 - partB2B;                     // ex: 0.90

        // CA Horaire Global (Moyenne pondérée par le temps consacré à chaque activité)
        // Si 10% du temps est B2B, alors CA_Moyen = (10% x Tarif_B2B) + (90% x Tarif_B2C)
        const caHoraireMoyenGlobal = (caHoraireB2B * partB2B) + (caHoraireB2C * partB2C);


        // D. PROJECTION MENSUELLE & ANNUELLE
        // ----------------------------------
        const caJournalier = caHoraireMoyenGlobal * inputs.Heures_Ouverture_Jour;
        const caMensuel = caJournalier * inputs.Jours_Ouverture_Mois;

        // 1. Coûts Fixes
        const coutLoyer = surfaceTotale * inputs.Cout_Location_m2;
        const coutStaff = staffUtilise * inputs.Cout_Operateur_Mensuel;
        const coutMateriel = casquesUtilises * inputs.Cout_Casque_Mensuel;
        
        // 2. Coût Marketing (Variable selon le CA)
        // On récupère le pourcentage (ex: 5%) et on calcule le montant en €
        const partPub = (inputs.Marketing_Part_CA || 0) / 100;
        const coutMarketing = caMensuel * partPub; 

        // 3. Total des charges mensuelles
        const coutTotalMensuel = coutLoyer + coutStaff + coutMateriel + coutMarketing + inputs.Autres_Couts_Fixes;

        // Résultats Annuels
        const moisOuverture = inputs.Mois_Ouverture_An || 12;
        const caAnnuel = caMensuel * moisOuverture;
        
        // Les coûts fixes sont dus sur 12 mois (Loyer, Staff CDI, Crédits) même si fermé 1 mois
        const coutAnnuel = coutTotalMensuel * 12; 
        const resultatAnnuel = caAnnuel - coutAnnuel;

        resultats.financier = {
            CA_Mensuel: caMensuel,
            Cout_Total: coutTotalMensuel,
            Resultat_Net: caMensuel - coutTotalMensuel,
            
            // Données annuelles
            CA_Annuel: caAnnuel,
            Cout_Annuel: coutAnnuel,
            Resultat_Net_Annuel: resultatAnnuel,

            // Marge Nette
            Marge: (caMensuel > 0) ? (( (caMensuel - coutTotalMensuel) / caMensuel) * 100) : 0,
            
            // Point mort (Complexe en mixte, on garde la base ticket moyen pour l'indication)
            Point_Mort: panierMoyenB2C > 0 ? (coutTotalMensuel / panierMoyenB2C) : 0,

            // Détails pour le graphique
            Details: {
                Loyer: coutLoyer,
                Staff: coutStaff,
                Marketing: coutMarketing, // <--- La nouvelle barre rose !
                Materiel: coutMateriel,
                Autres: inputs.Autres_Couts_Fixes,
                Total: coutTotalMensuel
            }
        };
        
        if(caAnnuel > 0) {
             resultats.financier.Marge = (resultatAnnuel / caAnnuel) * 100;
        }

        // --- 6. CALCUL CAPEX & ROI ---
        const totalCapex = (inputs.Capex_Travaux || 0) + (inputs.Capex_Materiel || 0) + (inputs.Capex_Lancement || 0);
        
        // Cash Flow Mensuel moyen (Basé sur le résultat annuel réel)
        const cashFlowMensuelMoyen = resultatAnnuel / 12;
        
        let roiMois = -1;
        if (cashFlowMensuelMoyen > 0) {
            roiMois = totalCapex / cashFlowMensuelMoyen;
        }

        resultats.capex = {
            Total: totalCapex,
            ROI_Mois: roiMois,
            Cash_An1: resultatAnnuel - totalCapex
        };

        return resultats;
    }
};