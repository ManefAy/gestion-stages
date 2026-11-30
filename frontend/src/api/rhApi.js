// rhApi.js — calls for the use cases "gérer stagiaires" and "gérer conventions" (Service RH)
import { api } from './client';
import { getProjets, getSession } from './catalogueApi'; // public data reused by the RH pages

// ==================== gérer stagiaires ====================

// All applications, ALREADY ranked by score by the backend
export const getCandidatures = () => api.get('/rh/candidatures');

// Template literal: `...${id}...` inserts the value of id into the string
// → "/rh/candidatures/6/statut"
export const changerStatut = (id, statut) =>
  api.patch(`/rh/candidatures/${id}/statut`, { statut });

// → { envoyes: 2 }
export const envoyerEmails = () => api.post('/rh/candidatures/emails-acceptation');

// Everything the RH stagiaires page needs, in parallel
export async function chargerStagiaires() {
  const [candidatures, projets, session] = await Promise.all([
    getCandidatures(),
    getProjets(),   // for the "filter by project" select and the levels in the details panel
    getSession(),
  ]);
  return { candidatures, projets, session };
}

// ==================== gérer conventions ====================

export const getConventions = () => api.get('/rh/conventions');
export const getNombreAGenerer = () => api.get('/rh/conventions/a-generer'); // → { nombre: 1 }
export const genererConventions = () => api.post('/rh/conventions/generer');  // → the new conventions

// signataire = "DIRECTEUR" | "MENTOR" | "STAGIAIRE" (the backend's enum)
export const basculerSignature = (id, signataire) =>
  api.patch(`/rh/conventions/${id}/signatures/${signataire}`);

export const annulerConvention = (id) => api.delete(`/rh/conventions/${id}`);

export async function chargerConventions() {
  const [conventions, aGenerer, session] = await Promise.all([
    getConventions(),
    getNombreAGenerer(),
    getSession(),
  ]);
  return { conventions, aGenerer: aGenerer.nombre, session };
}

// ==================== gérer mentors ====================

export const getMentors = () => api.get('/rh/mentors');
export const creerMentor = (mentor) => api.post('/rh/mentors', mentor);
export const modifierMentor = (id, mentor) => api.put(`/rh/mentors/${id}`, mentor);
export const supprimerMentor = (id) => api.delete(`/rh/mentors/${id}`);