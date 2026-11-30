/* eslint-disable no-useless-assignment */
// client.js — ONE place to talk to the Spring Boot API
// Every page uses api.get / api.post / ... instead of calling fetch directly
import { CLE_UTILISATEUR } from "../context/authContext";

// Base URL from frontend/.env (with a fallback if the variable is missing)
const BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8080/api";

// Our own error type: carries the HTTP status and the field errors of ErreurResponse
// e.g. status 400, message "Ce projet n'accepte pas le niveau Mastère.", champs { email: "..." }
export class ApiError extends Error {
  constructor(status, message, champs = {}) {
    super(message); // Error's constructor stores the message
    this.status = status; // 0 = server unreachable
    this.champs = champs; // field → message (validation errors)
  }
}

// Reads the token of the logged-in user from localStorage (null if not logged in)
function lireToken() {
  try {
    const texte = localStorage.getItem(CLE_UTILISATEUR);
    return texte ? (JSON.parse(texte).token ?? null) : null;
  } catch {
    return null;
  }
}

// Sends one request and returns the JSON response (or throws an ApiError)
async function requete(methode, chemin, corps) {
  const token = lireToken();

  // Headers: JSON body (if any) + the token (if logged in)
  const headers = {};
  if (corps !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers["Authorization"] = `Bearer ${token}`; // ★ the JWT goes in EVERY request

  let reponse;
  try {
    reponse = await fetch(BASE_URL + chemin, {
      method: methode,
      headers,
      body: corps !== undefined ? JSON.stringify(corps) : undefined,
    });
  } catch {
    throw new ApiError(
      0,
      "Impossible de joindre le serveur. Le backend est-il démarré ?",
    );
  }

  // ★ 401 while we HAD a token = token expired or modified → log out and go to the login page.
  //   (A 401 WITHOUT a token, e.g. a wrong password at login, is handled normally below.)
  if (reponse.status === 401 && token) {
    try {
      localStorage.removeItem(CLE_UTILISATEUR);
    } catch {
      // ignore
    }
    window.location.assign("/login"); // full reload → AuthProvider starts with no user
    throw new ApiError(
      401,
      "Votre session a expiré. Veuillez vous reconnecter.",
    );
  }

  if (reponse.status === 204) {
    return null;
  }

  let donnees = null;
  try {
    donnees = await reponse.json();
  } catch {
    donnees = null;
  }

  if (!reponse.ok) {
    throw new ApiError(
      reponse.status,
      donnees?.message ?? `Erreur ${reponse.status}`,
      donnees?.champs ?? {},
    );
  }

  return donnees;
}

// The shortcuts the pages use
export const api = {
  get: (chemin) => requete("GET", chemin),
  post: (chemin, corps) => requete("POST", chemin, corps),
  put: (chemin, corps) => requete("PUT", chemin, corps),
  patch: (chemin, corps) => requete("PATCH", chemin, corps),
  delete: (chemin) => requete("DELETE", chemin),
};
