// projets.js — display helpers only (the data now comes from the Spring Boot API)

// Number of months between two dates, e.g. Feb 1 → Apr 30 = 3 months
export function dureeEnMois(dateDebut, dateFin) {
  const d = new Date(dateDebut);
  const f = new Date(dateFin);
  return (
    (f.getFullYear() - d.getFullYear()) * 12 + (f.getMonth() - d.getMonth()) + 1
  );
}

// '2026-11-30' → '30 novembre 2026'
export function formatDate(isoDate) {
  return new Date(isoDate).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
