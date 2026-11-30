package tn.devtec.stages.controller;

import java.util.List;

import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import tn.devtec.stages.config.SessionStage;
import tn.devtec.stages.dto.CandidatureCreeeResponse;
import tn.devtec.stages.dto.CandidatureRequest;
import tn.devtec.stages.dto.ProjetResponse;
import tn.devtec.stages.dto.SessionResponse;
import tn.devtec.stages.entity.Candidature;
import tn.devtec.stages.entity.Competence;
import tn.devtec.stages.entity.NiveauEtudes;
import tn.devtec.stages.repository.CompetenceRepository;
import tn.devtec.stages.repository.NiveauEtudesRepository;
import tn.devtec.stages.service.CandidatureService;
import tn.devtec.stages.service.ProjetService;

// Use case "soumettre candidature" (actor: Candidat) — PUBLIC, no login
@RestController
@RequestMapping("/api/public")
@RequiredArgsConstructor
public class CatalogueController {

    private final ProjetService projetService;
    private final CandidatureService candidatureService;
    private final SessionStage session;
    // Simple read-only reference lists, no business rule → using the repositories directly is acceptable
    private final NiveauEtudesRepository niveauRepository;
    private final CompetenceRepository competenceRepository;

    // GET /api/public/session → deadline + "is it still open?"
    @GetMapping("/session")
    public SessionResponse session() {
        return SessionResponse.from(session);
    }

    // GET /api/public/niveaux → ["Licence", "Mastère", "Ingénieur"]
    @GetMapping("/niveaux")
    public List<String> niveaux() {
        return niveauRepository.findAll(Sort.by("id")).stream()
                .map(NiveauEtudes::getNiveau)
                .toList();
    }

    // GET /api/public/competences → ["API REST", "Data visualisation", ...]
    @GetMapping("/competences")
    public List<String> competences() {
        return competenceRepository.findAll(Sort.by("libelle")).stream()
                .map(Competence::getLibelle)
                .toList();
    }

    // GET /api/public/projets → the catalogue
    @GetMapping("/projets")
    public List<ProjetResponse> projets() {
        return projetService.listerTous().stream()
                .map(ProjetResponse::from)   // entity → DTO
                .toList();
    }

    // GET /api/public/projets/1 → one project (404 if unknown)
    @GetMapping("/projets/{id}")
    public ProjetResponse projet(@PathVariable Long id) {
        return ProjetResponse.from(projetService.trouver(id));
    }

    // POST /api/public/candidatures → submit an application → 201 Created
    @PostMapping("/candidatures")
    @ResponseStatus(HttpStatus.CREATED)
    public CandidatureCreeeResponse soumettre(@Valid @RequestBody CandidatureRequest req) {
        // 1) @Valid has ALREADY checked the format (otherwise → 400, we never get here)
        // 2) the service checks the BUSINESS rules
        Candidature c = candidatureService.soumettre(
                req.nomCandidate(), req.email(), req.projetId(), req.niveau(), req.competences());
        return new CandidatureCreeeResponse(c.getId(), c.getStatut(),
                "Candidature envoyée. Vous recevrez un email après la date limite si elle est retenue.");
    }
}