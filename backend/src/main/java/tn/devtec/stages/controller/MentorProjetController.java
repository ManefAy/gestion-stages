package tn.devtec.stages.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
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
import tn.devtec.stages.service.ProjetService;

// Use case "gérer projets" (actor: Mentor)
// ⚠️ TEMPORARY: {mentorId} in the URL. In Step 7 it comes from the login token instead.
@RestController
@RequestMapping("/api/mentor/{mentorId}/projets")
@RequiredArgsConstructor
public class MentorProjetController {

    private final ProjetService projetService;

    // GET /api/mentor/1/projets → only the projects of mentor 1
    @GetMapping
    public List<ProjetResponse> lister(@PathVariable Long mentorId) {
        return projetService.listerParMentor(mentorId).stream()
                .map(ProjetResponse::from)
                .toList();
    }

    // POST /api/mentor/1/projets → 201
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ProjetResponse creer(@PathVariable Long mentorId, @Valid @RequestBody ProjetRequest req) {
        return ProjetResponse.from(projetService.creer(mentorId, req.toDonnees()));
    }

    // PUT /api/mentor/1/projets/4 → replace the project with the full form
    @PutMapping("/{projetId}")
    public ProjetResponse modifier(@PathVariable Long mentorId, @PathVariable Long projetId,
                                   @Valid @RequestBody ProjetRequest req) {
        return ProjetResponse.from(projetService.modifier(projetId, mentorId, req.toDonnees()));
    }

    // DELETE /api/mentor/1/projets/4 → 204 (400 if it already has applications)
    @DeleteMapping("/{projetId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void supprimer(@PathVariable Long mentorId, @PathVariable Long projetId) {
        projetService.supprimer(projetId, mentorId);
    }
}