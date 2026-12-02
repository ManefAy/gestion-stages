package tn.devtec.stages.service;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;
import tn.devtec.stages.entity.Competence;
import tn.devtec.stages.entity.CompetenceProjet;
import tn.devtec.stages.entity.Mentor;
import tn.devtec.stages.entity.NiveauEtudes;
import tn.devtec.stages.entity.ProjetStage;
import tn.devtec.stages.entity.Tache;
import tn.devtec.stages.exception.RegleMetierException;
import tn.devtec.stages.exception.RessourceIntrouvableException;
import tn.devtec.stages.repository.CandidatureRepository;
import tn.devtec.stages.repository.CompetenceRepository;
import tn.devtec.stages.repository.MentorRepository;
import tn.devtec.stages.repository.NiveauEtudesRepository;
import tn.devtec.stages.repository.ProjetStageRepository;
import tn.devtec.stages.repository.TacheRepository;

// Business rules of the use case "gérer projets" (actor: Mentor)
// + the public catalogue (read only)
@Service
@RequiredArgsConstructor
public class ProjetService {

    private final ProjetStageRepository projetRepository;
    private final MentorRepository mentorRepository;
    private final NiveauEtudesRepository niveauRepository;
    private final CompetenceRepository competenceRepository;
    private final CandidatureRepository candidatureRepository;
    private final TacheRepository tacheRepository;

    // ==================== Read ====================

    // Public catalogue + RH filter "by project"
    @Transactional(readOnly = true)
    public List<ProjetStage> listerTous() {
        return projetRepository.findAll();
    }

    // "gérer projets": a mentor only sees HIS projects (mentorId comes from the login token)
    @Transactional(readOnly = true)
    public List<ProjetStage> listerParMentor(Long mentorId) {
        return projetRepository.findByMentor(trouverMentor(mentorId));
    }

    // One project by its id (404 if it doesn't exist)
    @Transactional(readOnly = true)
    public ProjetStage trouver(Long id) {
        return projetRepository.findById(id)
                .orElseThrow(() -> new RessourceIntrouvableException("Projet introuvable : " + id));
    }

    // ==================== Create / Update / Delete ====================

    @Transactional
    public ProjetStage creer(Long mentorId, ProjetDonnees d) {
        valider(d, null); // ★ null = new project → the start date is always checked
        ProjetStage p = new ProjetStage(d.titre().trim(), d.dateDebut(), d.dateFin(),
                joindreObjectifs(d.objectifs()), trouverMentor(mentorId));
        p.setNombrePlaces(d.nombrePlaces());
        p.setScoreMinimum(d.scoreMinimum());
        appliquerNiveaux(p, d.niveaux());
        appliquerCompetences(p, d.competences());
        appliquerTaches(p, d.taches());
        return projetRepository.save(p); // cascade → the CompetenceProjet rows are saved too
    }

    @Transactional
    public ProjetStage modifier(Long projetId, Long mentorId, ProjetDonnees d) {
        ProjetStage p = trouverProjetDuMentor(projetId, mentorId);
        valider(d, p.getDateDebut()); // ★ the OLD start date: checked only if it was changed
        p.setTitre(d.titre().trim());
        p.setDateDebut(d.dateDebut());
        p.setDateFin(d.dateFin());
        p.setObjectifs(joindreObjectifs(d.objectifs()));
        p.setNombrePlaces(d.nombrePlaces());
        p.setScoreMinimum(d.scoreMinimum());
        appliquerNiveaux(p, d.niveaux());
        appliquerCompetences(p, d.competences());
        appliquerTaches(p, d.taches());
        return p; // dirty checking + cascade
    }

    @Transactional
    public void supprimer(Long projetId, Long mentorId) {
        ProjetStage p = trouverProjetDuMentor(projetId, mentorId);

        // Candidature 0..* —— 1 ProjetStage: each application needs its project
        // → a project that already received applications can't disappear
        if (candidatureRepository.existsByProjet(p)) {
            throw new RegleMetierException("Ce projet a déjà reçu des candidatures : il ne peut plus être supprimé.");
        }
        // The CompetenceProjet rows are deleted with the project (cascade).
        // The tasks are SHARED: only the links in projet_tache disappear, the tasks stay.
        projetRepository.delete(p);
    }

    // ==================== Validation (business rules) ====================

    // ancienneDateDebut: null when CREATING, the stored start date when EDITING
    private void valider(ProjetDonnees d, LocalDate ancienneDateDebut) {
        if (d.dateDebut() == null || d.dateFin() == null) {
            throw new RegleMetierException("Les dates de début et de fin sont obligatoires.");
        }

        // ★ NEW RULE: a project can't START IN THE PAST.
        //   Checked only if the start date is NEW (creation) or was CHANGED (edit):
        //   otherwise an older project whose start date has passed could never be edited again.
        boolean dateDebutModifiee = ancienneDateDebut == null || !d.dateDebut().equals(ancienneDateDebut);
        if (dateDebutModifiee && d.dateDebut().isBefore(LocalDate.now())) {
            throw new RegleMetierException("La date de début ne peut pas être dans le passé.");
        }

        if (!d.dateFin().isAfter(d.dateDebut())) {
            throw new RegleMetierException("La date de fin doit être après la date de début.");
        }
        if (d.objectifs() == null || d.objectifs().stream().allMatch(String::isBlank)) {
            throw new RegleMetierException("Ajoutez au moins un objectif.");
        }
        // Multiplicity 1..* towards NiveauEtudes
        if (d.niveaux() == null || d.niveaux().isEmpty()) {
            throw new RegleMetierException("Choisissez au moins un niveau d'études.");
        }
        // Without skills, the automatic sorting can't compute a score
        if (d.competences() == null || d.competences().isEmpty()) {
            throw new RegleMetierException("Ajoutez au moins une compétence requise.");
        }
        Set<String> dejaVues = new HashSet<>();
        for (CompetencePoids cp : d.competences()) {
            if (cp.poids() < 1 || cp.poids() > 5) {
                throw new RegleMetierException("Le poids de « " + cp.libelle() + " » doit être entre 1 et 5.");
            }
            // Set.add() returns false if the value was ALREADY in the set → a duplicate
            if (!dejaVues.add(cp.libelle())) {
                throw new RegleMetierException("La compétence « " + cp.libelle() + " » est en double.");
            }
        }
    }

    // ==================== Apply the form to the entity ====================

    // ManyToMany: replace the set of levels
    private void appliquerNiveaux(ProjetStage p, List<String> niveaux) {
        p.getNiveaux().clear();
        for (String libelle : niveaux) {
            NiveauEtudes n = niveauRepository.findByNiveau(libelle)
                    .orElseThrow(() -> new RessourceIntrouvableException("Niveau inconnu : " + libelle));
            p.getNiveaux().add(n);
        }
    }

    // Association class: UPDATE IN PLACE, comparing skills by ID
    private void appliquerCompetences(ProjetStage p, List<CompetencePoids> demandees) {
        // 0) Resolve every requested name to a REAL skill (existing or newly created)
        //    LinkedHashMap keeps the mentor's order
        Map<Long, Integer> poidsParId = new LinkedHashMap<>();
        Map<Long, Competence> competenceParId = new HashMap<>();
        for (CompetencePoids cp : demandees) {
            Competence c = trouverOuCreerCompetence(cp.libelle());
            if (poidsParId.containsKey(c.getId())) {
                // e.g. "Python" and "python" in the same project
                throw new RegleMetierException("La compétence « " + c.getLibelle() + " » est en double.");
            }
            poidsParId.put(c.getId(), cp.poids());
            competenceParId.put(c.getId(), c);
        }

        // 1) Remove the skills no longer wanted (orphanRemoval → DELETE)
        p.getCompetences().removeIf(cp -> !poidsParId.containsKey(cp.getCompetence().getId()));

        // 2) Update the weight of the skills that stay
        for (CompetenceProjet cp : p.getCompetences()) {
            cp.setPoids(poidsParId.get(cp.getCompetence().getId()));
        }

        // 3) Add only the NEW ones
        Set<Long> dejaPresentes = p.getCompetences().stream()
                .map(cp -> cp.getCompetence().getId())
                .collect(Collectors.toSet());
        poidsParId.forEach((id, poids) -> {
            if (!dejaPresentes.contains(id)) {
                p.ajouterCompetence(competenceParId.get(id), poids);
            }
        });
    }

    // Shared tasks: replace the LINKS of this project (never deletes a task from the database)
    private void appliquerTaches(ProjetStage p, List<String> libelles) {
        p.getTaches().clear(); // removes the rows of projet_tache for this project only
        if (libelles == null) {
            return;
        }
        Set<Long> dejaAjoutees = new HashSet<>();
        for (String libelle : libelles) {
            if (libelle == null || libelle.isBlank()) {
                continue; // ignore empty lines
            }
            Tache t = trouverOuCreerTache(libelle);
            // Set.add() returns false if the id is already there → the same task twice is ignored
            if (dejaAjoutees.add(t.getId())) {
                p.ajouterTache(t);
            }
        }
    }

    // ["Objectif 1", " ", "Objectif 2"] → "Objectif 1\nObjectif 2" (empty lines removed)
    private String joindreObjectifs(List<String> objectifs) {
        return objectifs.stream()
                .map(String::trim)
                .filter(l -> !l.isEmpty())
                .collect(Collectors.joining("\n"));
    }

    // ==================== Helpers ====================

    // FIND-OR-CREATE a skill: reuse the existing one, or add it to the SHARED list
    private Competence trouverOuCreerCompetence(String libelle) {
        String propre = libelle == null ? "" : libelle.trim();
        if (propre.isEmpty() || propre.length() > 80) {
            throw new RegleMetierException("Une compétence doit contenir entre 1 et 80 caractères.");
        }
        // orElseGet: the lambda runs ONLY if nothing was found → then we create it
        return competenceRepository.findByLibelleIgnoreCase(propre)
                .orElseGet(() -> competenceRepository.save(new Competence(propre)));
    }

    // FIND-OR-CREATE a task, same principle
    private Tache trouverOuCreerTache(String libelle) {
        String propre = libelle.trim();
        if (propre.length() > 200) {
            throw new RegleMetierException("Une tâche doit contenir au maximum 200 caractères.");
        }
        return tacheRepository.findByLibelleIgnoreCase(propre)
                .orElseGet(() -> tacheRepository.save(new Tache(propre)));
    }

    private Mentor trouverMentor(Long mentorId) {
        return mentorRepository.findById(mentorId)
                .orElseThrow(() -> new RessourceIntrouvableException("Mentor introuvable : " + mentorId));
    }

    // A mentor can only modify or delete HIS OWN projects
    private ProjetStage trouverProjetDuMentor(Long projetId, Long mentorId) {
        ProjetStage p = projetRepository.findById(projetId)
                .orElseThrow(() -> new RessourceIntrouvableException("Projet introuvable : " + projetId));
        if (!p.getMentor().getId().equals(mentorId)) {
            throw new RegleMetierException("Ce projet n'appartient pas à ce mentor.");
        }
        return p;
    }
}