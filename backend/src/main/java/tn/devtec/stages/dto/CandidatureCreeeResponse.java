package tn.devtec.stages.dto;

import tn.devtec.stages.entity.StatutCandidature;

// What the CANDIDATE gets back after submitting (no score: that's for the RH only)
public record CandidatureCreeeResponse(Long id, StatutCandidature statut, String message) {
}