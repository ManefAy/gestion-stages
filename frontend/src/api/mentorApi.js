// mentorApi.js — calls for the use case "gérer projets" (Mentor)
// ⚠️ TEMPORARY: the mentorId is in the URL. In Step 7 it comes from the login token.
import { api } from './client';
import { getNiveaux, getCompetences } from './catalogueApi';

export const getMesProjets = (mentorId) => api.get(`/mentor/${mentorId}/projets`);
export const creerProjet = (mentorId, projet) => api.post(`/mentor/${mentorId}/projets`, projet);
export const modifierProjet = (mentorId, projetId, projet) =>
  api.put(`/mentor/${mentorId}/projets/${projetId}`, projet);
export const supprimerProjet = (mentorId, projetId) =>
  api.delete(`/mentor/${mentorId}/projets/${projetId}`);

// His projects + the reference lists for the checkboxes and the skills select
export async function chargerProjetsMentor(mentorId) {
  const [projets, niveaux, competences] = await Promise.all([
    getMesProjets(mentorId),
    getNiveaux(),
    getCompetences(),
  ]);
  return { projets, niveaux, competences };
}