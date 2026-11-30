package tn.devtec.stages.dto;

import jakarta.validation.constraints.NotNull;
import tn.devtec.stages.entity.StatutCandidature;

// Body of PATCH .../statut → { "statut": "ACCEPTEE" }
public record StatutRequest(
        @NotNull(message = "Le statut est obligatoire.")
        StatutCandidature statut) {
}