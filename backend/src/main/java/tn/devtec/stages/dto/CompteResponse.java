package tn.devtec.stages.dto;

import tn.devtec.stages.entity.Compte;
import tn.devtec.stages.entity.Role;
import tn.devtec.stages.service.CompteService.CompteAvecTitulaire;

// An account as JSON — ⚠️ NO "mdp" field: a password never leaves the server
public record CompteResponse(
        Long id,
        String login,
        Role role,
        boolean actif,
        String nom,          // name of the holder (AgentRH or Mentor)
        String specialite) { // only for a mentor (null otherwise)

    public static CompteResponse from(CompteAvecTitulaire ct) {
        Compte c = ct.compte();
        return new CompteResponse(c.getId(), c.getLogin(), c.getRole(), c.isActif(),
                ct.nom(), ct.specialite());
    }
}