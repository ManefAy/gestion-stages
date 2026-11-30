// useChargement.js — load data from the API when a page appears
// Usage:
//   const { donnees, chargement, erreur, recharger } = useChargement(chargerCatalogue);
// ⚠️ "charger" must be a function defined OUTSIDE the component (e.g. imported from src/api),
//    so it's the same function at every render (otherwise: infinite reloading).
import { useState, useEffect } from "react";

export function useChargement(charger) {
  const [donnees, setDonnees] = useState(null); // the result (null until it arrives)
  const [chargement, setChargement] = useState(true); // true while waiting
  const [erreur, setErreur] = useState(""); // error message, '' if none
  const [version, setVersion] = useState(0); // +1 → reload

  useEffect(() => {
    let annule = false; // becomes true if the page disappears before the answer

    charger()
      .then((resultat) => {
        if (!annule) setDonnees(resultat);
      })
      .catch((e) => {
        if (!annule) setErreur(e.message);
      })
      .finally(() => {
        if (!annule) setChargement(false);
      });

    // Cleanup: runs when the page disappears (or before reloading)
    return () => {
      annule = true;
    };
  }, [charger, version]); // re-run if the function or the version changes

  // Load again.
  //  - recharger()                       → shows "Chargement…" (e.g. "Réessayer" button)
  //  - recharger({ silencieux: true })   → refreshes in the background (after a create/edit/delete)
  // "= {}" : if called with no argument, use an empty object → silencieux = false
  function recharger({ silencieux = false } = {}) {
    if (!silencieux) {
      setChargement(true);
      setErreur("");
    }
    setVersion((v) => v + 1); // re-runs the useEffect → new request
  }

  // setDonnees is also returned: a page can update the list locally after an action
  return { donnees, setDonnees, chargement, erreur, recharger };
}
