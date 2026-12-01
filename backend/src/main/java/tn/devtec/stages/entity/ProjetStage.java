package tn.devtec.stages.entity;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;


import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import jakarta.persistence.OrderColumn;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

// Class "ProjetStage" of the diagram (titre, dateDebut, dateFin, objectifs)
@Entity
@Table(name = "projet_stage")
@Getter
@Setter
@NoArgsConstructor
public class ProjetStage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 150)
    private String titre;

    // LocalDate (date without time) → MySQL type DATE
    @Column(nullable = false)
    private LocalDate dateDebut;

    @Column(nullable = false)
    private LocalDate dateFin;
    
    // How many interns this project can take
    @Column(nullable = false)
    private int nombrePlaces = 1;

    // Minimum /score (in %) to be eligible — a place can stay empty if nobody reaches it
    @Column(nullable = false)
    private int scoreMinimum = 50;

    // One objective per line (same format as the React textarea)
    // TEXT = long text in MySQL (VARCHAR is limited)
    @Column(nullable = false, columnDefinition = "TEXT")
    private String objectifs;

    // ---------- Mentor 1 —— 0..* ProjetStage ----------
    // optional = false → every project MUST have a mentor (the "1")
    @ManyToOne(optional = false)
    @JoinColumn(name = "mentor_id", nullable = false)
    private Mentor mentor;

    // ---------- ProjetStage 0..* —— 1..* NiveauEtudes ----------
    // Join table: projet_niveau(projet_id, niveau_id)
    // (the "1..*" = at least one level is checked in the service, Step 4)
    @ManyToMany
    @JoinTable(
            name = "projet_niveau",
            joinColumns = @JoinColumn(name = "projet_id"),         // column pointing to THIS class
            inverseJoinColumns = @JoinColumn(name = "niveau_id")   // column pointing to the OTHER class
    )
    private Set<NiveauEtudes> niveaux = new HashSet<>();

    // ---------- Compétence via association class CompetenceProjet (poids) ----------
    // The weights belong to the project's definition → cascade + orphanRemoval
    @OneToMany(mappedBy = "projet", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id ASC")
    private List<CompetenceProjet> competences = new ArrayList<>();

 // ---------- ProjetStage 0..* —— 0..* Tâche (shared list — NO LONGER a composition) ----------
    // Join table projet_tache(projet_id, tache_id, ordre)
    // No cascade: deleting a project removes only the LINKS, never the shared tasks
    // @OrderColumn: stores each task's position, so the mentor's order is kept (1st, 2nd, 3rd...)
    @ManyToMany
    @JoinTable(
            name = "projet_tache",
            joinColumns = @JoinColumn(name = "projet_id"),
            inverseJoinColumns = @JoinColumn(name = "tache_id")
    )
    @OrderColumn(name = "ordre")
    private List<Tache> taches = new ArrayList<>();
    

    public ProjetStage(String titre, LocalDate dateDebut, LocalDate dateFin, String objectifs, Mentor mentor) {
        this.titre = titre;
        this.dateDebut = dateDebut;
        this.dateFin = dateFin;
        this.objectifs = objectifs;
        this.mentor = mentor;
    }

    // ---------- Helper methods: keep BOTH sides of the relationship in sync ----------
    // In a two-way relationship, Java doesn't link the two sides for us:
    // adding the task to the list is not enough, the task must also know its project
    // (it's the TASK that holds the foreign key projet_id).

    // Links an EXISTING task to this project (the task is shared, it isn't created here)
    public void ajouterTache(Tache tache) {
        this.taches.add(tache);
    }

    public void ajouterCompetence(Competence competence, int poids) {
        CompetenceProjet cp = new CompetenceProjet(this, competence, poids);
        this.competences.add(cp);
    }
}