package tn.devtec.stages.dto;

// { "id": 12, "libelle": "Créer des maquettes" } — same shape as React's taches
public record TacheResponse(Long id, String libelle) {
}