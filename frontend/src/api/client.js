// client.js — ONE place to talk to the Spring Boot API
// Every page uses api.get / api.post / ... instead of calling fetch directly

// Base URL from frontend/.env (with a fallback if the variable is missing)
const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8080/api';

// Our own error type: carries the HTTP status and the field errors of ErreurResponse
// e.g. status 400, message "Ce projet n'accepte pas le niveau Mastère.", champs { email: "..." }
export class ApiError extends Error {
  constructor(status, message, champs = {}) {
    super(message);        // Error's constructor stores the message
    this.status = status;  // 0 = server unreachable
    this.champs = champs;  // field → message (validation errors)
  }
}

// Sends one request and returns the JSON response (or throws an ApiError)
async function requete(methode, chemin, corps) {
  let reponse;

  // 1) Send the request
  try {
    reponse = await fetch(BASE_URL + chemin, {
      method: methode,
      // Only say "I'm sending JSON" when there IS a body
      headers: corps !== undefined ? { 'Content-Type': 'application/json' } : {},
      body: corps !== undefined ? JSON.stringify(corps) : undefined, // JS object → JSON text
    });
  } catch {
    // fetch only throws when the server can't be reached at all (stopped, wrong URL, CORS...)
    throw new ApiError(0, 'Impossible de joindre le serveur. Le backend est-il démarré ?');
  }

  // 2) 204 No Content (e.g. DELETE) → nothing to read
  if (reponse.status === 204) {
    return null;
  }

  // 3) Read the body as JSON (safely: an empty or non-JSON body gives null)
  let donnees = null;
  try {
    donnees = await reponse.json();
  } catch {
    donnees = null;
  }

  // 4) HTTP error (400, 404, 500...) → throw with the backend's message
  //    ⚠️ fetch does NOT throw on 400/500: we must check reponse.ok ourselves
  if (!reponse.ok) {
    throw new ApiError(
      reponse.status,
      donnees?.message ?? `Erreur ${reponse.status}`, // ?. = "if donnees exists"
      donnees?.champs ?? {}
    );
  }

  return donnees;
}

// The shortcuts the pages use
export const api = {
  get: (chemin) => requete('GET', chemin),
  post: (chemin, corps) => requete('POST', chemin, corps),
  put: (chemin, corps) => requete('PUT', chemin, corps),
  patch: (chemin, corps) => requete('PATCH', chemin, corps),
  delete: (chemin) => requete('DELETE', chemin),
};