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
            // CSRF protects COOKIE-based sessions. We send the token in a header, not a cookie
            // → CSRF doesn't apply to us, and would block our POST/PUT/DELETE
            .csrf(csrf -> csrf.disable())

            // Use our CorsConfig (React on port 5173). Security runs BEFORE the controllers,
            // so it must know about CORS too (otherwise the preflight OPTIONS would be blocked)
            .cors(Customizer.withDefaults())

            // Stateless: no server session, every request carries its token
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))

            // WHO can call WHAT (order matters: the first matching rule wins)
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/auth/login").permitAll()      // the login itself is public
                .requestMatchers("/api/auth/**").authenticated()     // /api/auth/moi needs a valid token
                .anyRequest().permitAll()                            // ⚠️ TEMPORARY: everything else open until 7.2
            )

            // Read "Authorization: Bearer <token>" on every request, verify it with jwtDecoder()
            .oauth2ResourceServer(oauth -> oauth
                .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter()))
            );

        return http.build();
    }
}