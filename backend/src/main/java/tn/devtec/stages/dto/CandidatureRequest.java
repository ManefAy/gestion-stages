package tn.devtec.stages.dto;

import java.util.List;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

// The JSON sent by the Catalogue form (same field names as React's "candidature" object)
// FORMAT checks here; BUSINESS rules (level accepted, deadline...) stay in the service
public record CandidatureRequest(

        @NotBlank(message = "Le nom est obligatoire.")
        @Size(max = 100, message = "100 caractères maximum.")
        String nomCandidate,

        @NotBlank(message = "L'email est obligatoire.")
        @Email(message = "Entrez un email valide.")
        String email,

        @NotNull(message = "Choisissez un projet.")
        Long projetId,

        @NotBlank(message = "Choisissez votre niveau d'études.")
        String niveau,

        @NotEmpty(message = "Cochez au moins une compétence.")   // multiplicity 1..*
        List<String> competences) {
}