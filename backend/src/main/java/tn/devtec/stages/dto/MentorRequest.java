package tn.devtec.stages.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import tn.devtec.stages.service.MentorDonnees;

// JSON sent by the RH mentor form (personal information required by the case study)
public record MentorRequest(

        @NotBlank(message = "Le nom est obligatoire.")
        @Size(max = 100, message = "100 caractères maximum.")
        String nom,

        @NotBlank(message = "La spécialité est obligatoire.")
        @Size(max = 100, message = "100 caractères maximum.")
        String specialite,

        @NotBlank(message = "L'email est obligatoire.")
        @Email(message = "Entrez un email valide.")
        String email,

        // Optional "+", then 8 to 15 digits or spaces: "+216 74 000 101"
        @NotBlank(message = "Le téléphone est obligatoire.")
        @Pattern(regexp = "^\\+?[0-9 ]{8,15}$", message = "Ex. +216 74 000 101")
        String telephone,

        @Size(max = 150, message = "150 caractères maximum.")
        String adresse) {            // optional

    public MentorDonnees toDonnees() {
        return new MentorDonnees(nom, specialite, email, telephone, adresse);
    }
}