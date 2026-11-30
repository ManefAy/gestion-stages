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
import tn.devtec.stages.dto.CompteRequest;
import tn.devtec.stages.dto.CompteResponse;
import tn.devtec.stages.dto.MentorSimpleResponse;
import tn.devtec.stages.service.CompteService;
import tn.devtec.stages.service.MentorService;

// Use case "gérer comptes" (actor: Administrateur) → in Step 7: role ADMIN only
@RestController
@RequestMapping("/api/admin/comptes")
@RequiredArgsConstructor
public class AdminCompteController {

    private final CompteService compteService;
    private final MentorService mentorService;

    // GET /api/admin/comptes → RH and Mentor accounts (never the passwords)
    @GetMapping
    public List<CompteResponse> lister() {
        return compteService.lister().stream()
                .map(CompteResponse::from)
                .toList();
    }

    // GET /api/admin/comptes/mentors-sans-compte → for the "link to an existing mentor" select
    @GetMapping("/mentors-sans-compte")
    public List<MentorSimpleResponse> mentorsSansCompte() {
        return mentorService.listerSansCompte().stream()
                .map(MentorSimpleResponse::from)
                .toList();
    }

    // POST /api/admin/comptes → create → 201
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CompteResponse creer(@Valid @RequestBody CompteRequest req) {
        return CompteResponse.from(compteService.creer(req.toDonnees()));
    }

    // PUT /api/admin/comptes/7 → REPLACE with the full form (PUT = the whole resource)
    @PutMapping("/{id}")
    public CompteResponse modifier(@PathVariable Long id, @Valid @RequestBody CompteRequest req) {
        return CompteResponse.from(compteService.modifier(id, req.toDonnees()));
    }

    // DELETE /api/admin/comptes/7 → 204
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void supprimer(@PathVariable Long id) {
        compteService.supprimer(id);
    }
}