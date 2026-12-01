// rhApi.js — calls for the Service RH use cases:
// "gérer stagiaires", "gérer conventions", "gérer mentors"
import { api } from './client';
import { getProjets, getSession } from './catalogueApi'; // public data reused by the RH pages

// ==================== gérer stagiaires ====================

// All applications, ALREADY ranked by the backend:
// score (highest first) → earliest application → id
export const getCandidatures = () => api.get('/rh/candidatures');

// ★ NEW REQUIREMENT: the SYSTEM accepts/refuses, the RH only launches it (after the deadline)
// → [{ projetId, titre, nombrePlaces, scoreMinimum, acceptes: [names], nbRefuses }, ...]
export const lancerSelection = () => api.post('/rh/candidatures/selection');

// ★ Real emails through Gmail → { envoyes: 5, echecs: ["name", ...] }
export const envoyerEmails = () => api.post('/rh/candidatures/emails-acceptation');

// Everything the RH stagiaires page needs, in parallel
export async function chargerStagiaires() {
  const [candidatures, projets, session] = await Promise.all([
    getCandidatures(),
    getProjets(),   // filter select + each project's places / minimum score
    getSession(),   // deadline: is the selection allowed yet?
  ]);
  return { candidatures, projets, session };
}

// ==================== gérer conventions ====================

export const getConventions = () => api.get('/rh/conventions');
export const getNombreAGenerer = () => api.get('/rh/conventions/a-generer'); // → { nombre: 5 }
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