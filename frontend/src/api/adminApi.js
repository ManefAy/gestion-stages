// adminApi.js — calls for the use case "gérer comptes" (Administrateur)
import { api } from './client';

export const getComptes = () => api.get('/admin/comptes');
export const getMentorsSansCompte = () => api.get('/admin/comptes/mentors-sans-compte');
export const creerCompte = (compte) => api.post('/admin/comptes', compte);
export const modifierCompte = (id, compte) => api.put(`/admin/comptes/${id}`, compte);
export const supprimerCompte = (id) => api.delete(`/admin/comptes/${id}`);

// The accounts + the mentors still waiting for one ("Compte à créer")
export async function chargerComptes() {
  const [comptes, mentorsSansCompte] = await Promise.all([getComptes(), getMentorsSansCompte()]);
  return { comptes, mentorsSansCompte };
}