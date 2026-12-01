package tn.devtec.stages.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import tn.devtec.stages.entity.Mentor;
import tn.devtec.stages.entity.Role;
import tn.devtec.stages.exception.RegleMetierException;
import tn.devtec.stages.repository.CompetenceRepository;
import tn.devtec.stages.repository.MentorRepository;
import tn.devtec.stages.repository.TacheRepository;

// Integration tests: the REAL services + the REAL MySQL database (with the demo data)
@SpringBootTest     // starts the whole application
@Transactional      // ★ every test is rolled back at the end → the demo data stays intact
class RegleMetierServicesTest {

    @Autowired
    private MentorService mentorService;

    @Autowired
    private CompteService compteService;

    @Autowired
    private MentorRepository mentorRepository;
    
    @Autowired
    private ProjetService projetService;

    @Autowired
    private CompetenceRepository competenceRepository;

    @Autowired
    private TacheRepository tacheRepository;

    // Finds a demo mentor by name
    private Mentor mentor(String nom) {
        return mentorRepository.findAll().stream()
                .filter(m -> m.getNom().equals(nom))
                .findFirst()
                .orElseThrow();
    }
    
 // A minimal valid project with one skill and one task
    private ProjetDonnees projet(String titre, String competence, String tache) {
        return new ProjetDonnees(titre, LocalDate.of(2027, 2, 1), LocalDate.of(2027, 4, 30),
                List.of("Objectif"), List.of("Licence"),
                List.of(new CompetencePoids(competence, 2)), List.of(tache),
                2, 50);
    }

    @Test
    void supprimerUnMentorQuiEncadreDesProjets_estRefuse() {
        Long idAhmed = mentor("Ahmed Karray").getId(); // he supervises 2 projects

        RegleMetierException e = assertThrows(RegleMetierException.class,
                () -> mentorService.supprimer(idAhmed));

        assertEquals("Ce mentor encadre 2 projet(s) : réaffectez-les avant de le supprimer.", e.getMessage());
    }

    @Test
    void supprimerUnMentorSansProjet_fonctionne() {
        Long idHamza = mentor("Hamza Masmoudi").getId(); // 0 projects

        mentorService.supprimer(idHamza);

        assertFalse(mentorRepository.existsById(idHamza));
        // ...and thanks to @Transactional, Hamza is back after the test!
    }

    @Test
    void creerUnCompteAvecUnLoginDejaUtilise_estRefuse() {
        CompteDonnees donnees = new CompteDonnees(Role.RH, "Test", null, "a.karray", "secret1", true, null);

        assertThrows(RegleMetierException.class, () -> compteService.creer(donnees));
    }
    
    @Test
    void uneNouvelleCompetenceOuTacheEstCreeeUneSeuleFoisPuisPartagee() {
        Long idAhmed = mentor("Ahmed Karray").getId();

        // Two projects, the same NEW skill and task, written with different letter case
        projetService.creer(idAhmed, projet("Projet A", "Docker", "Rédiger la documentation"));
        projetService.creer(idAhmed, projet("Projet B", "docker", "rédiger la documentation"));

        long nbDocker = competenceRepository.findAll().stream()
                .filter(c -> c.getLibelle().equalsIgnoreCase("Docker"))
                .count();
        long nbDoc = tacheRepository.findAll().stream()
                .filter(t -> t.getLibelle().equalsIgnoreCase("Rédiger la documentation"))
                .count();

        assertEquals(1, nbDocker);  // created by project A, REUSED by project B
        assertEquals(1, nbDoc);
        // @Transactional on the class → everything is rolled back after the test
    }
}