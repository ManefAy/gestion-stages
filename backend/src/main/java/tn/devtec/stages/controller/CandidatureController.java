package tn.devtec.stages.controller;

import java.util.List;
import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import tn.devtec.stages.dto.CandidatureResponse;
import tn.devtec.stages.dto.StatutRequest;
import tn.devtec.stages.entity.StatutCandidature;
import tn.devtec.stages.service.CandidatureService;

// Use case "gérer stagiaires" (actor: Service RH)
@RestController
@RequestMapping("/api/rh/candidatures")
@RequiredArgsConstructor
public class CandidatureController {

    private final CandidatureService candidatureService;

    // GET /api/rh/candidatures                      → all, ranked by score
    // GET /api/rh/candidatures?statut=EN_ATTENTE    → only pending
    // GET /api/rh/candidatures?projetId=3           → only one project
    @GetMapping
    public List<CandidatureResponse> lister(
            @RequestParam(required = false) StatutCandidature statut,  // "EN_ATTENTE" → enum, automatically
            @RequestParam(required = false) Long projetId) {
        return candidatureService.listerClassees(statut, projetId).stream()
                .map(cc -> CandidatureResponse.from(cc.candidature(), cc.resultat()))
                .toList();
    }

    // PATCH /api/rh/candidatures/2/statut   body: { "statut": "ACCEPTEE" }
    @PatchMapping("/{id}/statut")
    public CandidatureResponse changerStatut(@PathVariable Long id, @Valid @RequestBody StatutRequest req) {
        return CandidatureResponse.from(candidatureService.changerStatut(id, req.statut()));
    }

    // POST /api/rh/candidatures/emails-acceptation → { "envoyes": 2 }
    // POST (not GET): it's an ACTION that changes data
    @PostMapping("/emails-acceptation")
    public Map<String, Integer> envoyerEmails() {
        return Map.of("envoyes", candidatureService.envoyerEmailsAcceptation());
    }
}