package tn.devtec.stages.service;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import tn.devtec.stages.config.SessionStage;
import tn.devtec.stages.entity.Candidature;
import tn.devtec.stages.entity.ProjetStage;
import tn.devtec.stages.entity.StatutCandidature;
import tn.devtec.stages.exception.RegleMetierException;
import tn.devtec.stages.repository.CandidatureRepository;

// NEW REQUIREMENT: the SYSTEM accepts or refuses the applications.
// The RH only launches it (after the deadline), and can't change the result.
@Service
@RequiredArgsConstructor
@Slf4j
public class SelectionService {

    private final CandidatureRepository candidatureRepository;
    private final SessionStage session;

    // The result for ONE project (what the RH sees after launching the selection)
    public record ResultatProjet(
            Long projetId,
            String titre,
            int nombrePlaces,
            int scoreMinimum,
            List<String> acceptes,   // names of the accepted candidates, in ranking order
            int nbRefuses) {
    }

    @Transactional
    public List<ResultatProjet> lancerSelection() {
        // Rule 1: only AFTER the deadline (every candidate had the same chance)
        if (session.estOuverte()) {
            throw new RegleMetierException("La sélection ne peut être lancée qu'après la date limite des candidatures ("
                    + session.getDateLimite() + ").");
        }

        // Rule 2: only the applications still waiting (the selection runs once, its result is final)
        List<Candidature> enAttente = candidatureRepository.findByStatut(StatutCandidature.EN_ATTENTE);
        if (enAttente.isEmpty()) {
            throw new RegleMetierException("Aucune candidature en attente : la sélection a déjà été effectuée.");
        }

        // Group the applications by project: { projectId → its applications }
        // TreeMap → the projects come out sorted by id
        Map<Long, List<Candidature>> parProjet = enAttente.stream()
                .collect(Collectors.groupingBy(c -> c.getProjet().getId(), TreeMap::new, Collectors.toList()));

        List<ResultatProjet> resultats = new ArrayList<>();

        for (List<Candidature> candidatures : parProjet.values()) {
            ProjetStage projet = candidatures.get(0).getProjet();

            // Rank: score → earliest application → id  (the SAME order as the RH list)
            List<CandidatureService.CandidatureClassee> classement = candidatures.stream()
                    .map(c -> new CandidatureService.CandidatureClassee(c, ScoreCalculator.calculer(c)))
                    .sorted(CandidatureService.ORDRE_CLASSEMENT)
                    .toList();

            List<String> acceptes = new ArrayList<>();
            int nbRefuses = 0;

            // Go down the ranking: accept while eligible AND places are left
            for (CandidatureService.CandidatureClassee cc : classement) {
                ResultatScore r = cc.resultat();
                Candidature c = cc.candidature();

                boolean eligible = r.niveauOk() && r.score() >= projet.getScoreMinimum();
                boolean placeLibre = acceptes.size() < projet.getNombrePlaces();

                if (eligible && placeLibre) {
                    c.setStatut(StatutCandidature.ACCEPTEE);
                    acceptes.add(c.getNomCandidate());
                } else {
                    c.setStatut(StatutCandidature.REFUSEE);
                    nbRefuses++;
                }
                c.setEmailEnvoye(false);
                // No save(): dirty checking writes the new statuses at the end of the transaction
            }

            log.info("Sélection « {} » : {} acceptée(s) sur {} place(s), {} refusée(s).",
                    projet.getTitre(), acceptes.size(), projet.getNombrePlaces(), nbRefuses);
            resultats.add(new ResultatProjet(projet.getId(), projet.getTitre(),
                    projet.getNombrePlaces(), projet.getScoreMinimum(), acceptes, nbRefuses));
        }
        return resultats;
    }
}