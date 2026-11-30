// authContext.js — the "channel" through which the logged-in user is shared
import { createContext } from 'react';

export const AuthContext = createContext(null);

// localStorage key of the logged-in user (+ his token). Used by AuthProvider AND client.js
export const CLE_UTILISATEUR = 'devtec-user';