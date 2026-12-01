package tn.devtec.stages.controller;

import java.util.List;

import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import lombok.RequiredArgsConstructor;
import tn.devtec.stages.entity.Tache;
import tn.devtec.stages.repository.TacheRepository;

// Shared list of tasks, for the mentor's project editor
// /api/mentor/** → role MENTOR only (SecurityConfig, Step 7.2)
@RestController
@RequestMapping("/api/mentor/taches")
@RequiredArgsConstructor
public class MentorTacheController {

    // Simple read-only reference list → using the repository directly is acceptable
    private final TacheRepository tacheRepository;

    // GET /api/mentor/taches → ["Analyser les besoins", "Concevoir la base MySQL", ...]
    @GetMapping
    public List<String> lister() {
        return tacheRepository.findAll(Sort.by("libelle")).stream()
                .map(Tache::getLibelle)
                .toList();
    }
}