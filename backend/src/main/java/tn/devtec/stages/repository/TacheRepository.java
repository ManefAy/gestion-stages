package tn.devtec.stages.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import tn.devtec.stages.entity.Tache;

public interface TacheRepository extends JpaRepository<Tache, Long> {

    // Find-or-create: does this task already exist? ("tests unitaires" = "Tests unitaires")
    Optional<Tache> findByLibelleIgnoreCase(String libelle);
}