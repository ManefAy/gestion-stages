package tn.devtec.stages.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import tn.devtec.stages.dto.ProjetRequest;
import tn.devtec.stages.dto.ProjetResponse;
import tn.devtec.stages.exception.RegleMetierException;
import tn.devtec.stages.service.ProjetService;

// Use case "gérer projets" (actor: Mentor) → only role MENTOR (SecurityConfig)
// ★ No more {mentorId} in the URL: WHO is calling comes from the signed token
@RestController
@RequestMapping("/api/mentor/projets")
@RequiredArgsConstructor
public class MentorProjetController {

    private final ProjetService projetService;

    // The logged-in mentor's id, read from the token's "mentorId" claim (added by AuthService).
    // The token is signed: the user CANNOT change this value (unlike the old URL or localStorage)
    private Long mentorId(Jwt jwt) {
        Object valeur = jwt.getClaim("mentorId");
        if (valeur == null) {
            throw new RegleMetierException("Ce compte n'est lié à aucun mentor.");
        }
        return ((Number) valeur).longValue(); // JSON numbers arrive as Long/Integer → Number covers both
    }

    // GET /api/mentor/projets → MY projects
    @GetMapping
    public List<ProjetResponse> lister(@AuthenticationPrincipal Jwt jwt) {
        return projetService.listerParMentor(mentorId(jwt)).stream()
                .map(ProjetResponse::from)
                .toList();
    }

    // POST /api/mentor/projets → 201
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ProjetResponse creer(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ProjetRequest req) {
        return ProjetResponse.from(projetService.creer(mentorId(jwt), req.toDonnees()));
    }

    // PUT /api/mentor/projets/4 → the service still checks it's MY project
    @PutMapping("/{projetId}")
    public ProjetResponse modifier(@AuthenticationPrincipal Jwt jwt, @PathVariable Long projetId,
                                   @Valid @RequestBody ProjetRequest req) {
        return ProjetResponse.from(projetService.modifier(projetId, mentorId(jwt), req.toDonnees()));
    }

    // DELETE /api/mentor/projets/4 → 204
    @DeleteMapping("/{projetId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void supprimer(@AuthenticationPrincipal Jwt jwt, @PathVariable Long projetId) {
        projetService.supprimer(projetId, mentorId(jwt));
    }
}