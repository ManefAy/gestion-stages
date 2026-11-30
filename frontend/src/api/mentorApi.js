// mentorApi.js — calls for the use case "gérer projets" (Mentor)
// ★ No mentorId anymore: the backend knows WHO is calling from the token
import { api } from './client';
import { getNiveaux, getCompetences } from './catalogueApi';

export const getMesProjets = () => api.get('/mentor/projets');
export const creerProjet = (projet) => api.post('/mentor/projets', projet);
export const modifierProjet = (projetId, projet) => api.put(`/mentor/projets/${projetId}`, projet);
export const supprimerProjet = (projetId) => api.delete(`/mentor/projets/${projetId}`);

export async function chargerProjetsMentor() {
  const [projets, niveaux, competences] = await Promise.all([
    getMesProjets(),
    getNiveaux(),
    getCompetences(),
  ]);
  return { projets, niveaux, competences };
}