// comptes.js — display helpers for accounts and roles
// (accounts and passwords now live ONLY in MySQL, hashed with BCrypt)

// Where each role goes after login (its first use case)
export const HOME_BY_ROLE = {
  admin: '/admin/comptes',
  rh: '/rh/stagiaires',
  mentor: '/mentor/projets',
};

// Role → French label
export const ROLE_LABELS = {
  admin: 'Administrateur',
  rh: 'Agent RH',
  mentor: 'Mentor',
};

// 'Amira Trabelsi' → 'AT' (for the avatars)
export function initiales(nom) {
  return nom
    .split(' ')
    .map((mot) => mot[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}