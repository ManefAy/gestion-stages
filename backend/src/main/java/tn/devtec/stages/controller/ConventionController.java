package tn.devtec.stages.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import lombok.RequiredArgsConstructor;
import tn.devtec.stages.dto.ConventionResponse;
import tn.devtec.stages.service.ConventionService;
import tn.devtec.stages.service.ConventionService.Signataire;

// Use case "gérer conventions" (actor: Service RH)
@RestController
@RequestMapping("/api/rh/conventions")
@RequiredArgsConstructor
public class ConventionController {

    private final ConventionService conventionService;

    // GET /api/rh/conventions → all, sorted by number
    @GetMapping
    public List<ConventionResponse> lister() {
        return conventionService.lister().stream()
                .map(ConventionResponse::from)
                .toList();
    }

    // GET /api/rh/conventions/a-generer → { "nombre": 1 } (React button "Générer (1)")
    @GetMapping("/a-generer")
    public Map<String, Long> aGenerer() {
        return Map.of("nombre", conventionService.compterSansConvention());
    }

    // POST /api/rh/conventions/generer → the conventions just created
    @PostMapping("/generer")
    public List<ConventionResponse> generer() {
        return conventionService.genererPourAcceptees().stream()
                .map(ConventionResponse::from)
                .toList();
    }

    // PATCH /api/rh/conventions/1/signatures/STAGIAIRE → check / uncheck that signature
    @PatchMapping("/{id}/signatures/{signataire}")
    public ConventionResponse basculerSignature(@PathVariable Long id, @PathVariable Signataire signataire) {
        return ConventionResponse.from(conventionService.basculerSignature(id, signataire));
    }

    // DELETE /api/rh/conventions/2 → 204 No Content (nothing to return)
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void annuler(@PathVariable Long id) {
        conventionService.annuler(id);
    }
}