package tn.devtec.stages.dto;

import java.util.List;

import tn.devtec.stages.entity.Mentor;
import tn.devtec.stages.service.MentorService.MentorResume;

// A mentor card on the RH page (same fields as React's mentors.js + the counters)
public record MentorResponse(
        Long id,
        String nom,
        String specialite,
        String email,
        String telephone,
        String adresse,
        String login,             // null → React shows "Compte à créer"
        List<String> projets,     // titles of the projects he supervises
        long nbStagiaires) {

    public static MentorResponse from(MentorResume r) {
        Mentor m = r.mentor();
        String login = (m.getCompte() != null) ? m.getCompte().getLogin() : null;
        return new MentorResponse(m.getId(), m.getNom(), m.getSpecialite(), m.getEmail(),
                m.getTelephone(), m.getAdresse(), login, r.projets(), r.nbStagiaires());
    }
}