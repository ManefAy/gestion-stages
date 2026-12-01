// mentorApi.js — calls for the use case "gérer projets" (Mentor)
// ★ No mentorId anymore: the backend knows WHO is calling from the token
import { api } from './client';
import { getNiveaux, getCompetences } from './catalogueApi';

export const getMesProjets = () => api.get('/mentor/projets');
export const creerProjet = (projet) => api.post('/mentor/projets', projet);
export const modifierProjet = (projetId, projet) => api.put(`/mentor/projets/${projetId}`, projet);
export const supprimerProjet = (projetId) => api.delete(`/mentor/projets/${projetId}`);
// Shared list of tasks (for the editor's suggestions)
export const getTaches = () => api.get('/mentor/taches');

export async function chargerProjetsMentor() {
  const [projets, niveaux, competences, taches] = await Promise.all([
    getMesProjets(),
    getNiveaux(),
    getCompetences(),
    getTaches(),          
  ]);
  return { projets, niveaux, competences, taches };
}