// AuthProvider.jsx — holds the logged-in user (+ his JWT) and shares it with the whole app
import { useState } from 'react';
import { AuthContext, CLE_UTILISATEUR } from './authContext';

function lireUtilisateur() {
  try {
    const texte = localStorage.getItem(CLE_UTILISATEUR);
    return texte ? JSON.parse(texte) : null;
  } catch {
    return null;
  }
}

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(lireUtilisateur);

  // resultat = the answer of POST /api/auth/login: { token, login, nom, role: "RH", mentorId }
  function login(resultat) {
    const u = {
      login: resultat.login,
      nom: resultat.nom,
      // The API sends "RH" / "MENTOR" / "ADMIN"; our menus and routes use lowercase keys
      role: resultat.role.toLowerCase(),
      mentorId: resultat.mentorId,   // only for display now: the API reads it from the token
      token: resultat.token,         // ★ sent with every request by client.js
    };
    setUser(u);
    try {
      localStorage.setItem(CLE_UTILISATEUR, JSON.stringify(u));
    } catch {
      // not saved: the user will just have to log in again after a reload
    }
  }

  function logout() {
    setUser(null);
    try {
      localStorage.removeItem(CLE_UTILISATEUR);
    } catch {
      // nothing to do
    }
  }

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}