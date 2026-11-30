package tn.devtec.stages.dto;

import jakarta.validation.constraints.NotBlank;

// Body of POST /api/auth/login → { "login": "a.trabelsi", "mdp": "rh123" }
public record LoginRequest(
        @NotBlank(message = "Le login est obligatoire.") String login,
        @NotBlank(message = "Le mot de passe est obligatoire.") String mdp) {
}