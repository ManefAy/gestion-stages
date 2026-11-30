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
import tn.devtec.stages.dto.MentorRequest;
import tn.devtec.stages.dto.MentorResponse;
import tn.devtec.stages.service.MentorService;

// Use case "gérer mentors" (actor: Service RH) → in Step 7: role RH only
@RestController
@RequestMapping("/api/rh/mentors")
@RequiredArgsConstructor
public class RHMentorController {

    private final MentorService mentorService;

    // GET /api/rh/mentors → the cards (with projects and number of interns)
    @GetMapping
    public List<MentorResponse> lister() {
        return mentorService.lister().stream()
                .map(MentorResponse::from)
                .toList();
    }

    // POST /api/rh/mentors → 201 (the new mentor has no account yet)
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public MentorResponse creer(@Valid @RequestBody MentorRequest req) {
        return MentorResponse.from(mentorService.creer(req.toDonnees()));
    }

    // PUT /api/rh/mentors/1 → update his personal information
    @PutMapping("/{id}")
    public MentorResponse modifier(@PathVariable Long id, @Valid @RequestBody MentorRequest req) {
        return MentorResponse.from(mentorService.modifier(id, req.toDonnees()));
    }

    // DELETE /api/rh/mentors/4 → 204 (400 if he still supervises projects)
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void supprimer(@PathVariable Long id) {
        mentorService.supprimer(id);
    }
}