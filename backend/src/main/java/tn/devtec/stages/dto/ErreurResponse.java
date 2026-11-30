package tn.devtec.stages.dto;

import java.time.LocalDateTime;
import java.util.Map;

// The JSON returned for EVERY error, so React always reads errors the same way:
// { "date": "...", "status": 400, "erreur": "Bad Request",
//   "message": "Ce projet n'accepte pas le niveau Mastère.", "champs": {} }
public record ErreurResponse(
        LocalDateTime date,
        int status,
        String erreur,
        String message,
        Map<String, String> champs   // field → message (validation errors), empty otherwise
) {
}