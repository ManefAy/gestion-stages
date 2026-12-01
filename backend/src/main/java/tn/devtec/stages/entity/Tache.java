package tn.devtec.stages.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

// Class "Tâche" — NEW REQUIREMENT: a shared reference list (like Compétence)
// One task (e.g. "Effectuer des tests unitaires") can be linked to MANY projects.
// It no longer has a "projet" field: the links are in the join table projet_tache.
@Entity
@Table(name = "tache")
@Getter
@Setter
@NoArgsConstructor
public class Tache {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // unique → the same task exists only ONCE in the database
    @Column(nullable = false, unique = true, length = 200)
    private String libelle;

    public Tache(String libelle) {
        this.libelle = libelle;
    }
}