package tn.devtec.stages.dto;

import java.time.LocalDate;
import java.util.List;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import tn.devtec.stages.service.CompetencePoids;
import tn.devtec.stages.service.ProjetDonnees;

// JSON sent by the mentor's project editor (same structure as the React form)
// Dates arrive as "2027-02-01" → converted to LocalDate automatically
public record ProjetRequest(

        @NotBlank(message = "Le titre est obligatoire.")
        @Size(max = 150, message = "150 caractères maximum.")
        String titre,

        @NotNull(message = "La date de début est obligatoire.")
        LocalDate dateDebut,

        @NotNull(message = "La date de fin est obligatoire.")
        LocalDate dateFin,

        @NotEmpty(message = "Ajoutez au moins un objectif.")
        List<String> objectifs,

        @NotEmpty(message = "Choisissez au moins un niveau.")            // 1..*
        List<String> niveaux,

        @NotEmpty(message = "Ajoutez au moins une compétence requise.")
        List<CompetencePoids> competences,                               // [{ "libelle", "poids" }]

        List<String> taches,
        
        @NotNull(message = "Indiquez le nombre de places.")
        @Min(value = 1, message = "Au moins 1 place.")
        @Max(value = 50, message = "50 places maximum.")
        Integer nombrePlaces,

        @NotNull(message = "Indiquez le score minimum.")
        @Min(value = 0, message = "Le score minimum doit être entre 0 et 100.")
        @Max(value = 100, message = "Le score minimum doit être entre 0 et 100.")
        Integer scoreMinimum) {                                           // optional (0..*)

	public ProjetDonnees toDonnees() {
        // Integer → int automatically (unboxing): safe because @NotNull already checked them
        return new ProjetDonnees(titre, dateDebut, dateFin, objectifs, niveaux, competences, taches,
                nombrePlaces, scoreMinimum);
    }
}