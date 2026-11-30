package tn.devtec.stages.dto;

import tn.devtec.stages.entity.Mentor;

// Short version for a <select>: { "id": 4, "nom": "Hamza Masmoudi", "specialite": "DevOps & Cloud" }
public record MentorSimpleResponse(Long id, String nom, String specialite) {

    public static MentorSimpleResponse from(Mentor m) {
        return new MentorSimpleResponse(m.getId(), m.getNom(), m.getSpecialite());
    }
}