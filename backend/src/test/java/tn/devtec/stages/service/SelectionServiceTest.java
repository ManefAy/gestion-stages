package tn.devtec.stages.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.TestPropertySource;
import org.springframework.transaction.annotation.Transactional;

import tn.devtec.stages.entity.StatutCandidature;
import tn.devtec.stages.exception.RegleMetierException;
import tn.devtec.stages.repository.CandidatureRepository;

// Integration test of the automatic selection, on the demo data (see A2.2)
@SpringBootTest
@Transactional                                                         // rolled back after each test
@TestPropertySource(properties = "stages.session.date-limite=2020-01-01") // ★ session CLOSED for this class only
class SelectionServiceTest {

    @Autowired
    private SelectionService selectionService;

    @Autowired
    private CandidatureRepository candidatureRepository;

    // Status of a demo candidate, found by name
    private StatutCandidature statutDe(String nom) {
        return candidatureRepository.findAll().stream()
                .filter(c -> c.getNomCandidate().equals(nom))
                .findFirst()
                .orElseThrow()
                .getStatut();
    }

    @Test
    void laSelectionAppliqueLesPlacesLeScoreMinimumEtLeDepartage() {
        selectionService.lancerSelection();

        // Mobile: 2 places, minimum 50 %
        assertEquals(StatutCandidature.ACCEPTEE, statutDe("Sirine Ben Salah"));  // 100 %
        assertEquals(StatutCandidature.ACCEPTEE, statutDe("Nadia Gargouri"));    // 83 %, applied FIRST
        assertEquals(StatutCandidature.REFUSEE, statutDe("Rania Chaabane"));     // 83 % too, but later → no place
        assertEquals(StatutCandidature.REFUSEE, statutDe("Salma Hammami"));      // level not accepted

        // Tableau de bord: 1 place, minimum 60 %
        assertEquals(StatutCandidature.ACCEPTEE, statutDe("Mohamed Ali Fakhfakh"));
        assertEquals(StatutCandidature.REFUSEE, statutDe("Omar Bouzid"));        // 43 % < 60 %

        // Tickets: 2 places, minimum 70 %
        assertEquals(StatutCandidature.ACCEPTEE, statutDe("Wassim Elloumi"));    // 83 %
        assertEquals(StatutCandidature.REFUSEE, statutDe("Ines Zouari"));        // 67 % < 70 %, place stays EMPTY
    }

    @Test
    void uneDeuxiemeSelectionEstRefusee() {
        selectionService.lancerSelection();

        // Everything is decided → the result is final
        assertThrows(RegleMetierException.class, () -> selectionService.lancerSelection());
    }
}