window.Simulateur = window.Simulateur || {};

window.Simulateur.VERDICT = {
    analyser: function(resultats) {
        let statut = "VIABLE";
        let message = "Projet sain et rentable.";
        let cssClass = "status-viable";

        // On se base sur le Net Annuel (qui inclut maintenant le B2B et la saisonnalité)
        const net = resultats.financier.Resultat_Net_Annuel; 
        const saturation = resultats.metrics.Taux_Saturation;
        const erreurs = resultats.erreurs;

        // 1. Check IMPOSSIBLE (Erreurs techniques)
        if (erreurs.length > 0) {
            statut = "IMPOSSIBLE";
            message = "Contraintes bloquantes détectées (voir alertes ci-dessous).";
            cssClass = "status-impossible";
            return { statut, message, cssClass, details: erreurs };
        }

        // 2. Check NON RENTABLE
        if (net < 0) {
            statut = "NON RENTABLE";
            message = "Déficit annuel projeté. Augmentez le flux, le prix ou la part B2B.";
            cssClass = "status-impossible"; 
            
        // 3. Check TENDU (Rentable mais risqué)
        } else {
            const marge = resultats.financier.Marge;
            
            // Seuils d'alerte : Marge < 15% ou Saturation > 85%
            if (marge < 15 || saturation >= 85) {
                statut = "FLUX TENDU";
                cssClass = "status-tendu";
                
                if (saturation >= 85) {
                    message = "Saturation critique (>85%) : La salle est trop petite pour ce flux.";
                } else if (marge < 15) {
                    message = "Rentabilité faible (<15%) : Le moindre imprévu vous met dans le rouge.";
                }
                
                if (marge < 15 && saturation >= 85) {
                    message = "Double Risque : Saturation technique ET Marge financière faible.";
                }
            }
        }

        return { statut, message, cssClass, details: [] };
    }
};