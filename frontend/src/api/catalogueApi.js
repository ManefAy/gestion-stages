// catalogueApi.js — calls for the use case "soumettre candidature" (public)
import { api } from "./client";

export const getSession = () => api.get("/public/session");
export const getNiveaux = () => api.get("/public/niveaux");
export const getCompetences = () => api.get("/public/competences");
export const getProjets = () => api.get("/public/projets");
export const soumettreCandidature = (candidature) =>
  api.post("/public/candidatures", candidature);

// Everything the Catalogue page needs, loaded IN PARALLEL
// Promise.all = start the 4 requests at the same time, wait until ALL are done
// (4 awaits one after another would take 4× longer)
export async function chargerCatalogue() {
  const [session, niveaux, competences, projets] = await Promise.all([
    getSession(),
    getNiveaux(),
    getCompetences(),
    getProjets(),
  ]);
  return { session, niveaux, competences, projets };
}
