window.Simulateur = window.Simulateur || {};

window.Simulateur.DATA = {
    // PARAMÈTRES SCÉNARIOS AVANCÉS
    DEFAULTS: {
        // Business Input
        Prix_Entree: 15, // €
        
        // --- INTELLIGENCE BUSINESS ---
        Revenu_Annexe: 0,     // € (Boissons/Snack par pers)
        
        // --- NOUVEAU : MARKETING MENSUEL (OPEX) ---
        Marketing_Part_CA: 5,  // % du CA réinvesti en pub (ex: 5%)
        // ------------------------------------------

        // --- PARAMÈTRES B2B ---
        Part_CA_B2B: 10,       // % du temps dédié aux entreprises (ex: 10%)
        Prix_Heure_B2B: 500,   // Prix forfaitaire d'une heure de privatisation (ex: 500€)
        // ----------------------

        Taux_Semaine: 50,     // % Remplissage moyen Lundi-Vendredi
        Taux_Weekend: 85,     // % Remplissage moyen Samedi-Dimanche

        Objectif_Flux: 50, // pers/heure
        Objectif_Mode: "Débit", // Débit | Qualité | Équilibre
        
        // Paramètre Annuel
        Mois_Ouverture_An: 12, // Nombre de mois d'ouverture facturable par an

        // Structurels
        Pers_Par_Groupe: 5,
        Duree_Experience: 25, // min
        Duree_Onboarding: 10, // min
        Duree_Outboarding: 5, // min
        Intervalle_Min_Entree: 1, // min

        // Validation Site (Ressources existantes)
        Nombre_Casques_Dispo: 20,
        Surface_Totale_Dispo: 200, // m²
        Nombre_Operateurs_Dispo: 3,
        Securite_Presente: false,

        // Coûts
        Heures_Ouverture_Jour: 10,
        Jours_Ouverture_Mois: 26,
        Cout_Location_m2: 25, // €/m²/mois
        Cout_Operateur_Mensuel: 2800, // € chargé
        Cout_Casque_Mensuel: 150, // € (Lissing/Amortissement)
        Autres_Couts_Fixes: 2000, // € (Assurance, élec, marketing hors pub)
        
        // --- PATCH CAPEX (INVESTISSEMENT) ---
        Capex_Travaux: 50000,    // Travaux
        Capex_Materiel: 40000,   // Matériel (Achat)
        Capex_Lancement: 10000   // Marketing de Lancement (One-shot)
    },

    CONSTANTES: {
        // Ratios m²
        m2_Attente_par_pers: 1.5,
        m2_Onboarding_par_pers: 2.0,
        m2_Experience_par_pers: 6.0, 
        m2_Outboarding_par_pers: 1.5,
        
        // Ratios Zones par défaut
        Ratios_Zones: {
            Attente: 0.10,    
            Onboarding: 0.15, 
            Experience: 0.60, 
            Outboarding: 0.10,
            Buffer: 0.05      
        },

        // --- STAFF AUTOMATISÉ ---
        Ratio_Clients_Par_Staff: 25, // 1 staff pour 25 clients
        // ------------------------

        Taux_NoShow: 0.05,
        Seuil_Risque: 0.10
    }
};