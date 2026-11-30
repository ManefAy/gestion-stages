package tn.devtec.stages.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import tn.devtec.stages.entity.Role;
import tn.devtec.stages.service.CompteDonnees;

// JSON sent by the admin form "Nouveau compte / Modifier le compte"
// FORMAT here; BUSINESS rules (unique login, {XOR}...) in CompteService
public record CompteRequest(

        @NotNull(message = "Choisissez le titulaire : RH ou MENTOR.")
        Role role,

        @NotBlank(message = "Le nom est obligatoire.")
        @Size(max = 100, message = "100 caractères maximum.")
        String nom,

        @Size(max = 100, message = "100 caractères maximum.")
        String specialite,           // required for a NEW mentor → checked in the service

        @NotBlank(message = "Le login est obligatoire.")
        @Pattern(regexp = "^[a-z0-9.-]{3,50}$",
                 message = "Au moins 3 caractères : minuscules, chiffres, point ou tiret.")
        String login,

        // Empty or missing = keep the current one (edit). Required at creation → checked in the service
        @Pattern(regexp = "^$|^.{6,}$", message = "Au moins 6 caractères.")
        String mdp,

        boolean actif,

        Long mentorExistantId) {     // optional: link to an existing mentor without account

    // Request DTO → the record the service expects
    public CompteDonnees toDonnees() {
        return new CompteDonnees(role, nom, specialite, login, mdp, actif, mentorExistantId);
    }
}