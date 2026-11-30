package tn.devtec.stages.controller;

import java.util.Map;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import tn.devtec.stages.dto.LoginRequest;
import tn.devtec.stages.service.AuthService;
import tn.devtec.stages.service.AuthService.ResultatConnexion;

// Use case "s'authentifier" (included by every "gérer..." use case)
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    // POST /api/auth/login → { token, login, nom, role, mentorId }   (public)
    @PostMapping("/login")
    public ResultatConnexion login(@Valid @RequestBody LoginRequest req) {
        return authService.connecter(req.login(), req.mdp());
    }

    // GET /api/auth/moi → who am I, according to my token?   (requires a valid token)
    // Without a token, Spring Security answers 401 BEFORE even calling this method
    @GetMapping("/moi")
    public Map<String, Object> moi(@AuthenticationPrincipal Jwt jwt) {
        return Map.of(
                "login", jwt.getSubject(),
                "roles", jwt.getClaimAsStringList("roles"),
                "nom", jwt.getClaimAsString("nom"),
                "expireLe", jwt.getExpiresAt());
    }
}