package tn.devtec.stages.exception;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import lombok.extern.slf4j.Slf4j;
import tn.devtec.stages.dto.ErreurResponse;

// Catches the exceptions of ALL controllers and turns them into clean JSON errors
@RestControllerAdvice
@Slf4j
public class GestionnaireErreurs {

    // Our "not found" → 404
    @ExceptionHandler(RessourceIntrouvableException.class)
    public ResponseEntity<ErreurResponse> introuvable(RessourceIntrouvableException e) {
        return reponse(HttpStatus.NOT_FOUND, e.getMessage(), Map.of());
    }

    // Our business rules → 400 (the message is written for the user)
    @ExceptionHandler(RegleMetierException.class)
    public ResponseEntity<ErreurResponse> regleMetier(RegleMetierException e) {
        return reponse(HttpStatus.BAD_REQUEST, e.getMessage(), Map.of());
    }

    // @Valid failed on an input DTO → 400 + the message of each wrong field
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErreurResponse> validation(MethodArgumentNotValidException e) {
        Map<String, String> champs = new LinkedHashMap<>();
        for (FieldError fe : e.getBindingResult().getFieldErrors()) {
            champs.putIfAbsent(fe.getField(), fe.getDefaultMessage()); // first error of each field
        }
        return reponse(HttpStatus.BAD_REQUEST, "Certains champs sont invalides.", champs);
    }

    // Broken JSON, or an unknown enum value like "statut": "PEUT_ETRE" → 400
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErreurResponse> jsonIllisible(HttpMessageNotReadableException e) {
        return reponse(HttpStatus.BAD_REQUEST,
                "Le corps de la requête est illisible (JSON mal formé ou valeur inconnue).", Map.of());
    }

    // Wrong type in the URL, e.g. /candidatures/abc instead of a number → 400
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ErreurResponse> mauvaisParametre(MethodArgumentTypeMismatchException e) {
        return reponse(HttpStatus.BAD_REQUEST, "Paramètre invalide : " + e.getName(), Map.of());
    }

    // URL that doesn't exist → 404 (otherwise the handler below would turn it into a 500)
    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ErreurResponse> urlInconnue(NoResourceFoundException e) {
        return reponse(HttpStatus.NOT_FOUND, "Cette URL n'existe pas.", Map.of());
    }

    // ANY other exception = a bug → 500
    // ⚠️ We log the details for US, but send a generic message to the client:
    //    never expose stack traces or SQL errors (security, Question 1)
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErreurResponse> erreurInattendue(Exception e) {
        log.error("Erreur inattendue", e);
        return reponse(HttpStatus.INTERNAL_SERVER_ERROR, "Erreur interne du serveur.", Map.of());
    }
    
    // Login refused → 401 (not authenticated)
    @ExceptionHandler(AuthentificationException.class)
    public ResponseEntity<ErreurResponse> authentification(AuthentificationException e) {
        return reponse(HttpStatus.UNAUTHORIZED, e.getMessage(), Map.of());
    }

    // Builds the response: HTTP status + ErreurResponse body
    private ResponseEntity<ErreurResponse> reponse(HttpStatus status, String message, Map<String, String> champs) {
        ErreurResponse body = new ErreurResponse(
                LocalDateTime.now(), status.value(), status.getReasonPhrase(), message, champs);
        return ResponseEntity.status(status).body(body);
    }
}