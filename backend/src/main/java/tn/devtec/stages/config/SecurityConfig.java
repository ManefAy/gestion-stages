package tn.devtec.stages.config;

import java.util.Base64;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.web.SecurityFilterChain;

import com.nimbusds.jose.jwk.source.ImmutableSecret;

import java.io.IOException;
import java.time.LocalDateTime;

import org.springframework.http.HttpMethod;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

// Security configuration: BCrypt + JWT + access rules
@Configuration
@EnableWebSecurity
public class SecurityConfig {

    // The Base64 key from application-local.properties (never in Git)
    @Value("${app.jwt.secret}")
    private String secretBase64;

    // ==================== Passwords ====================

    // BCrypt: one-way, salted, slow on purpose
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    // ==================== JWT ====================

    // Base64 text → the secret key used for HMAC-SHA256 (HS256)
    private SecretKey cleSecrete() {
        byte[] octets = Base64.getDecoder().decode(secretBase64);
        return new SecretKeySpec(octets, "HmacSHA256");
    }

    // CREATES + SIGNS tokens (used by AuthService at login)
    @Bean
    public JwtEncoder jwtEncoder() {
        return new NimbusJwtEncoder(new ImmutableSecret<>(cleSecrete()));
    }

    // VERIFIES tokens: signature OK? not expired? (used on every request)
    @Bean
    public JwtDecoder jwtDecoder() {
        return NimbusJwtDecoder.withSecretKey(cleSecrete())
                .macAlgorithm(MacAlgorithm.HS256)
                .build();
    }

    // Token claim "roles": ["RH"] → Spring authority "ROLE_RH" (used by hasRole("RH") in Step 7.2)
    @Bean
    public JwtAuthenticationConverter jwtAuthenticationConverter() {
        JwtGrantedAuthoritiesConverter roles = new JwtGrantedAuthoritiesConverter();
        roles.setAuthoritiesClaimName("roles"); // read the "roles" claim (default is "scope")
        roles.setAuthorityPrefix("ROLE_");      // Spring's convention for roles

        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(roles);
        return converter;
    }

    // ==================== The rules ====================

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .csrf(csrf -> csrf.disable())
            .cors(Customizer.withDefaults())
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))

            // ★ WHO can call WHAT = the use case diagram, enforced by the SERVER
            //   Order matters: the FIRST matching rule wins
            .authorizeHttpRequests(auth -> auth
                // CORS preflight requests carry no token: always let them through
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                // Public: Candidat (no account) + the login itself
                .requestMatchers("/api/ping", "/api/auth/login", "/api/public/**").permitAll()
                // One rule per actor. hasRole("ADMIN") checks the authority "ROLE_ADMIN"
                // (built from the token's "roles" claim by jwtAuthenticationConverter)
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .requestMatchers("/api/rh/**").hasRole("RH")
                .requestMatchers("/api/mentor/**").hasRole("MENTOR")
                // Everything else (e.g. /api/auth/moi): any valid token
                .anyRequest().authenticated()
            )

            // ★ Clear JSON errors instead of empty 401/403 bodies
            .exceptionHandling(e -> e
                .authenticationEntryPoint(this::nonAuthentifie)  // no token / invalid token → 401
                .accessDeniedHandler(this::accesRefuse)          // valid token, wrong role → 403
            )

            .oauth2ResourceServer(oauth -> oauth
                .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter()))
                .authenticationEntryPoint(this::nonAuthentifie)  // also for a modified/expired token
                .accessDeniedHandler(this::accesRefuse)
            );

        return http.build();
    }

    // ==================== JSON errors (same shape as ErreurResponse) ====================

    // 401: who are you? (no token, modified token, expired token)
    private void nonAuthentifie(HttpServletRequest req, HttpServletResponse res,
                                AuthenticationException ex) throws IOException {
        ecrireErreur(res, 401, "Unauthorized",
                "Vous devez être connecté (jeton absent, invalide ou expiré).");
    }

    // 403: I know who you are, but you're not allowed
    private void accesRefuse(HttpServletRequest req, HttpServletResponse res,
                             AccessDeniedException ex) throws IOException {
        ecrireErreur(res, 403, "Forbidden",
                "Accès refusé : votre rôle ne permet pas cette action.");
    }

    // Writes the JSON by hand (text block = multi-line string, Java 15+)
    private void ecrireErreur(HttpServletResponse res, int status, String erreur, String message)
            throws IOException {
        res.setStatus(status);
        res.setContentType("application/json");
        res.setCharacterEncoding("UTF-8"); // for the accents
        String json = """
                {"date":"%s","status":%d,"erreur":"%s","message":"%s","champs":{}}
                """.formatted(LocalDateTime.now(), status, erreur, message);
        res.getWriter().write(json);
    }
}