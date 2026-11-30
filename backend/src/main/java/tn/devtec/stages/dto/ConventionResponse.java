package tn.devtec.stages.dto;

import java.time.LocalDate;

import tn.devtec.stages.entity.Candidature;
import tn.devtec.stages.entity.ConventionStage;
import tn.devtec.stages.entity.ProjetStage;
import tn.devtec.stages.service.ConventionService;

// A convention with everything the document (Annexe 2) needs
// → the navigation convention → candidature → projet → mentor, done ONCE here
public record ConventionResponse(
        Long id,
        String numero,
        LocalDate dateCreation,
        boolean signeDirecteur,
        boolean signeMentor,
        boolean signeStagiaire,
        int nbSignatures,          // 0 to 3 → "En cours (2/3)"
        Long candidatureId,
        String stagiaire,
        String email,
        String niveau,
        String projetTitre,
        LocalDate dateDebut,
        LocalDate dateFin,
        String mentor) {

    public static ConventionResponse from(ConventionStage conv) {
        Candidature c = conv.getCandidature();
        ProjetStage p = c.getProjet();
        return new ConventionResponse(
                conv.getId(), conv.getNumero(), conv.getDateCreation(),
                conv.isSigneDirecteur(), conv.isSigneMentor(), conv.isSigneStagiaire(),
                ConventionService.nombreSignatures(conv),
                c.getId(), c.getNomCandidate(), c.getEmail(), c.getNiveau().getNiveau(),
                p.getTitre(), p.getDateDebut(), p.getDateFin(),
                p.getMentor().getNom());
    }
}