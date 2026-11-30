// authApi.js — use case "s'authentifier"
import { api } from './client';

// → { token, login, nom, role, mentorId }   (401 + message if refused)
export const seConnecter = (login, mdp) => api.post('/auth/login', { login, mdp });