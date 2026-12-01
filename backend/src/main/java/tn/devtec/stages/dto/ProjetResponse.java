package tn.devtec.stages.dto;

import java.time.LocalDate;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;

import tn.devtec.stages.entity.NiveauEtudes;
import tn.devtec.stages.entity.ProjetStage;
import tn.devtec.stages.service.CompetencePoids;

// A project as JSON — EXACTLY the shape of the objects in React's projets.js
public record ProjetResponse(
        Long id,
        String titre,
        LocalDate dateDebut,          // → "2027-02-01" in JSON
        LocalDate dateFin,
        List<String> objectifs,       // text lines → array
        Long mentorId,
        String mentor,                // the mentor's name (React shows it on the cards)
        List<String> niveaux,
        List<CompetencePoids> competences,
        List<TacheResponse> taches,
        int nombrePlaces,
        int scoreMinimum) {

    // Entity → DTO
    public static ProjetResponse from(ProjetStage p) {
        return new ProjetResponse(
                p.getId(),
                p.getTitre(),
                p.getDateDebut(),
                p.getDateFin(),
                Arrays.asList(p.getObjectifs().split("\n")),  // "A\nB" → ["A", "B"]
                p.getMentor().getId(),
                p.getMentor().getNom(),
                p.getNiveaux().stream()
                        .sorted(Comparator.comparing(NiveauEtudes::getId)) // Licence, Mastère, Ingénieur
                        .map(NiveauEtudes::getNiveau)
                        .toList(),
                p.getCompetences().stream()
                        .map(cp -> new CompetencePoids(cp.getCompetence().getLibelle(), cp.getPoids()))
                        .toList(),
                p.getTaches().stream()
                        .map(t -> new TacheResponse(t.getId(), t.getLibelle()))
                        .toList(),
        		p.getNombrePlaces(),     
                p.getScoreMinimum());
    }
}