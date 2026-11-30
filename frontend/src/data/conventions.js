// conventions.js — fixed information printed on every convention (Annexe 2)
// (numbering and data now come from the backend)

export const ENTREPRISE = {
  nom: "DevTec",
  adresse: "123 Rue de l'Innovation, 3000 Sfax",
};

export const CONDITIONS = {
  horaires: "Du lundi au vendredi, de 9h à 17h",
  lieu: "Locaux de DevTec, Sfax",
};

// cle   = value expected by the API (enum Signataire of ConventionService)
// champ = field of ConventionResponse that says if this person signed
export const SIGNATAIRES = [
  { cle: "DIRECTEUR", champ: "signeDirecteur", label: "Directeur général" },
  { cle: "MENTOR", champ: "signeMentor", label: "Mentor" },
  { cle: "STAGIAIRE", champ: "signeStagiaire", label: "Stagiaire" },
];

// Number of signatures (0–3, from the DTO's nbSignatures) → badge text + color
export function etatSignatures(n) {
  if (n === 3) return { texte: "Signée (3/3)", tone: "success" };
  if (n === 0) return { texte: "À signer", tone: "danger" };
  return { texte: `En cours (${n}/3)`, tone: "warning" };
}
