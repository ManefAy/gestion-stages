package tn.devtec.stages.service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;
import tn.devtec.stages.entity.AgentRH;
import tn.devtec.stages.entity.Compte;
import tn.devtec.stages.entity.Mentor;
import tn.devtec.stages.entity.Role;
import tn.devtec.stages.exception.AuthentificationException;
import tn.devtec.stages.repository.AgentRHRepository;
import tn.devtec.stages.repository.CompteRepository;
import tn.devtec.stages.repository.MentorRepository;

// Use case "s'authentifier": check the password, then create a signed token
@Service
@RequiredArgsConstructor
public class AuthService {

    private final CompteRepository compteRepository;
    private final AgentRHRepository agentRHRepository;
    private final MentorRepository mentorRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtEncoder jwtEncoder;

    // Not final: @Value fills it after the constructor
    @Value("${app.jwt.expiration-heures}")
    private long expirationHeures;

    // What the login returns to React (exactly what AuthProvider needs — no password, ever)
    public record ResultatConnexion(String token, String login, String nom, Role role, Long mentorId) {
    }

    @Transactional(readOnly = true)
    public ResultatConnexion connecter(String login, String mdp) {
        Compte compte = compteRepository.findByLogin(login).orElse(null);

        // ★ Same message whether the login doesn't exist OR the password is wrong:
        //   we never tell an attacker which logins exist (same rule as our React login)
        //   matches() re-hashes the typed password with the stored salt and compares
        if (compte == null || !passwordEncoder.matches(mdp, compte.getMdp())) {
            throw new AuthentificationException("Login ou mot de passe incorrect.");
        }
        if (!compte.isActif()) {
            throw new AuthentificationException("Ce compte est désactivé. Contactez l'administrateur.");
        }

        // Find the holder's name (and the mentor's id) — {XOR}: at most one of them exists
        String nom = "Administrateur";
        Long mentorId = null;
        if (compte.getRole() == Role.RH) {
            nom = agentRHRepository.findByCompte(compte).map(AgentRH::getNom).orElse(login);
        } else if (compte.getRole() == Role.MENTOR) {
            Mentor m = mentorRepository.findByCompte(compte).orElse(null);
            if (m != null) {
                nom = m.getNom();
                mentorId = m.getId();
            }
        }

        // ---------- Build the token ----------
        Instant maintenant = Instant.now();
        JwtClaimsSet.Builder claims = JwtClaimsSet.builder()
                .issuer("devtec-stages")                                    // who created it
                .issuedAt(maintenant)                                       // when
                .expiresAt(maintenant.plus(expirationHeures, ChronoUnit.HOURS)) // until when
                .subject(compte.getLogin())                                 // WHO (the "sub" claim)
                .claim("roles", List.of(compte.getRole().name()))           // ["RH"] → ROLE_RH
                .claim("compteId", compte.getId())
                .claim("nom", nom);
        if (mentorId != null) {
            // ★ The mentor's id is now INSIDE the signed token → the user can't change it
            claims.claim("mentorId", mentorId);
        }

        // Header: "signed with HMAC-SHA256" + encode + sign with our secret key
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        String token = jwtEncoder.encode(JwtEncoderParameters.from(header, claims.build())).getTokenValue();

        return new ResultatConnexion(token, compte.getLogin(), nom, compte.getRole(), mentorId);
    }
}