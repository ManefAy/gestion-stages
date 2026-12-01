package tn.devtec.stages.service;

import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.TestPropertySource;
import org.springframework.transaction.annotation.Transactional;

import tn.devtec.stages.exception.RegleMetierException;

// The selection must be refused while applications are still open
@SpringBootTest
@Transactional
@TestPropertySource(properties = "stages.session.date-limite=2099-12-31") // session still OPEN
class SelectionAvantDateLimiteTest {

    @Autowired
    private SelectionService selectionService;

    @Test
    void laSelectionEstRefuseeAvantLaDateLimite() {
        assertThrows(RegleMetierException.class, () -> selectionService.lancerSelection());
    }
}