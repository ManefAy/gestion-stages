package tn.devtec.stages.dto;

import java.time.LocalDateTime;
import java.util.List;

import tn.devtec.stages.entity.Candidature;
import tn.devtec.stages.entity.Competence;
import tn.devtec.stages.entity.StatutCandidature;
import tn.devtec.stages.service.DetailCompetence;
import tn.devtec.stages.service.ResultatScore;
import tn.devtec.stages.service.ScoreCalculator;

// An application + its /score and the explanation — the shape used by RHStagiaires.jsx
public record CandidatureResponse(
        Long id,
        String nomCandidate,
        String email,
        LocalDateTime dateCandidature,
        StatutCandidature statut,
        boolean emailEnvoye,
        String niveau,
        Long projetId,
        String projetTitre,
        List<String> competences,
        // ---- result of the /score calculation ----
        int score,
        boolean niveauOk,
        List<DetailCompetence> details,
        int obtenu,
        int total) {

    // When the score is already calculated (ranked list)
    public static CandidatureResponse from(Candidature c, ResultatScore r) {
        return new CandidatureResponse(
                c.getId(), c.getNomCandidate(), c.getEmail(), c.getDateCandidature(),
                c.getStatut(), c.isEmailEnvoye(),
                c.getNiveau().getNiveau(),
                c.getProjet().getId(), c.getProjet().getTitre(),
                c.getCompetences().stream().map(Competence::getLibelle).sorted().toList(),
                r.score(), r.niveauOk(), r.details(), r.obtenu(), r.total());
    }

    // When we only have the entity (after a status change): calculate the score here
    public static CandidatureResponse from(Candidature c) {
        return from(c, ScoreCalculator.calculer(c));
    }
}