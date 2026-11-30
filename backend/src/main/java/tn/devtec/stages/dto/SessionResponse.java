package tn.devtec.stages.dto;

import java.time.LocalDate;

import tn.devtec.stages.config.SessionStage;

// The current session (React's SESSION object, now coming from the backend)
public record SessionResponse(int mois, int annee, LocalDate dateLimite, boolean ouverte) {

    public static SessionResponse from(SessionStage s) {
        return new SessionResponse(s.getMois(), s.getAnnee(), s.getDateLimite(), s.estOuverte());
    }
}