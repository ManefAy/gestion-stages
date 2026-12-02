// MentorProjets.jsx — use case "gérer projets" (actor: Mentor)
// ★ Projects, levels and skills now come from the Spring Boot API
import { useState } from "react";
import { Plus, Save, Trash2, X, FolderKanban, RefreshCw } from "lucide-react";
import PageHeader from "../components/PageHeader";
import Button from "../components/Button";
import Field from "../components/Field";
import ConfirmDialog from "../components/ConfirmDialog";
import { dureeEnMois } from "../data/projets";
import { useChargement } from "../hooks/useChargement";
import {
  chargerProjetsMentor,
  creerProjet,
  modifierProjet,
  supprimerProjet,
} from "../api/mentorApi";
import { ApiError } from "../api/client";
import Badge from "../components/Badge";

// "  Python " and "python" are the SAME text — same rule as findByLibelleIgnoreCase on the backend
const normaliser = (texte) => texte.trim().toLowerCase();
const memeTexte = (a, b) => normaliser(a) === normaliser(b);

// true if this name is NOT in the shared list yet → the backend will create it
const estNouvelle = (libelle, liste) =>
  !liste.some((x) => memeTexte(x, libelle));

// ★ Today as "YYYY-MM-DD", in LOCAL time
// (toISOString() would use UTC → in Tunisia, between midnight and 1 a.m., it would give YESTERDAY)
function aujourdhui() {
  const d = new Date();
  const mois = String(d.getMonth() + 1).padStart(2, "0"); // getMonth() starts at 0 (January = 0)
  const jour = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mois}-${jour}`;
}

const FORM_VIDE = {
  titre: "",
  dateDebut: "",
  dateFin: "",
  objectifs: "", // textarea: one objective per line
  niveaux: [],
  competences: [], // [{ libelle, poids }]
  taches: [], // [{ id, libelle }]
  nombrePlaces: "1", // stored as TEXT (what an <input> gives), converted with Number() on save
  scoreMinimum: "50",
};

// API project (ProjetResponse) → form format
function projetVersForm(p) {
  return {
    titre: p.titre,
    dateDebut: p.dateDebut, // "2027-02-01" → directly usable by <input type="date">
    dateFin: p.dateFin,
    objectifs: p.objectifs.join("\n"), // array → one line per objective
    niveaux: p.niveaux,
    competences: p.competences, // already [{ libelle, poids }]
    taches: p.taches, // already [{ id, libelle }] (ids from MySQL)
    nombrePlaces: String(p.nombrePlaces), // 2 → "2" for the input
    scoreMinimum: String(p.scoreMinimum),
  };
}

export default function MentorProjets() {
  // ---------- 1) DATA FROM THE API ----------
  // chargerProjetsMentor needs no argument → it's stable → no useCallback needed
  const { donnees, chargement, erreur, recharger } =
    useChargement(chargerProjetsMentor);

  // ---------- 2) STATE ----------
  const [formOuvert, setFormOuvert] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(FORM_VIDE);
  const [errors, setErrors] = useState({});
  const [erreurServeur, setErreurServeur] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [message, setMessage] = useState(null);
  const [aSupprimer, setASupprimer] = useState(null);

  const [nouvelleComp, setNouvelleComp] = useState("");
  const [nouvelleTache, setNouvelleTache] = useState("");

  // ---------- 3) DERIVED DATA ----------
  const projets = donnees?.projets ?? [];
  const listeNiveaux = donnees?.niveaux ?? [];
  const listeCompetences = donnees?.competences ?? [];
  const listeTaches = donnees?.taches ?? []; // shared tasks (for the suggestions)

  const enModification = editingId !== null;

  // Suggestions = the shared items NOT already in this project
  const competencesSuggerees = listeCompetences.filter(
    (c) => !form.competences.some((fc) => memeTexte(fc.libelle, c)),
  );
  const tachesSuggerees = listeTaches.filter(
    (t) => !form.taches.some((ft) => memeTexte(ft.libelle, t)),
  );

  const datesValides =
    form.dateDebut && form.dateFin && form.dateFin > form.dateDebut;
  const duree = datesValides ? dureeEnMois(form.dateDebut, form.dateFin) : null;

  // The project as it is IN THE DATABASE (before the mentor's current changes)
  const projetEdite = projets.find((p) => p.id === editingId);

  // ★ Same rule as the backend: the start date is checked only if it's NEW or CHANGED
  //   (an existing project whose start date has passed can still be edited)
  const dateDebutModifiee =
    !projetEdite || form.dateDebut !== projetEdite.dateDebut;

  // ---------- 4) HANDLERS ----------
  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function ouvrirCreation() {
    setEditingId(null);
    setForm(FORM_VIDE);
    setErrors({});
    setErreurServeur("");
    setMessage(null);
    setFormOuvert(true);
  }

  function ouvrirModification(p) {
    setEditingId(p.id);
    setForm(projetVersForm(p));
    setErrors({});
    setErreurServeur("");
    setMessage(null);
    setFormOuvert(true);
  }

  function toggleNiveau(n) {
    const niveaux = form.niveaux.includes(n)
      ? form.niveaux.filter((x) => x !== n)
      : [...form.niveaux, n];
    setForm({ ...form, niveaux });
  }

  // Pick an existing skill OR create a new one
  function ajouterCompetence() {
    const saisie = nouvelleComp.trim();
    if (saisie === "") return;

    if (saisie.length > 80) {
      setErrors({
        ...errors,
        competences: "Une compétence fait 80 caractères maximum.",
      });
      return;
    }
    if (form.competences.some((c) => memeTexte(c.libelle, saisie))) {
      setErrors({
        ...errors,
        competences: `« ${saisie} » est déjà dans la liste.`,
      });
      return;
    }

    // If it already exists, keep the OFFICIAL spelling ("python" typed → "Python")
    const existante = listeCompetences.find((c) => memeTexte(c, saisie));
    setForm({
      ...form,
      competences: [
        ...form.competences,
        { libelle: existante ?? saisie, poids: 1 },
      ],
    });
    setNouvelleComp("");
    setErrors({ ...errors, competences: undefined }); // clear a previous error
  }

  function changerPoids(libelle, poids) {
    setForm({
      ...form,
      competences: form.competences.map((c) =>
        c.libelle === libelle ? { ...c, poids: Number(poids) } : c,
      ),
    });
  }

  function retirerCompetence(libelle) {
    setForm({
      ...form,
      competences: form.competences.filter((c) => c.libelle !== libelle),
    });
  }

  // Pick an existing task OR create a new one (same principle)
  function ajouterTache() {
    const saisie = nouvelleTache.trim();
    if (saisie === "") return;

    if (saisie.length > 200) {
      setErrors({
        ...errors,
        taches: "Une tâche fait 200 caractères maximum.",
      });
      return;
    }
    if (form.taches.some((t) => memeTexte(t.libelle, saisie))) {
      setErrors({ ...errors, taches: `« ${saisie} » est déjà dans la liste.` });
      return;
    }

    const existante = listeTaches.find((t) => memeTexte(t, saisie));
    setForm({
      ...form,
      taches: [
        ...form.taches,
        { id: `t${Date.now()}`, libelle: existante ?? saisie },
      ],
    });
    setNouvelleTache("");
    setErrors({ ...errors, taches: undefined });
  }

  function retirerTache(id) {
    setForm({ ...form, taches: form.taches.filter((t) => t.id !== id) });
  }

  // Comfort validation (the backend checks everything again)
  function validate() {
    const e = {};
    if (form.titre.trim() === "") e.titre = "Le titre est obligatoire.";

    if (form.dateDebut === "") {
      e.dateDebut = "La date de début est obligatoire.";
    } else if (dateDebutModifiee && form.dateDebut < aujourdhui()) {
      // ★ "YYYY-MM-DD" strings compare correctly as text
      e.dateDebut = "La date de début ne peut pas être dans le passé.";
    }

    if (form.dateFin === "") e.dateFin = "La date de fin est obligatoire.";
    else if (form.dateDebut && form.dateFin <= form.dateDebut) {
      e.dateFin = "La date de fin doit être après la date de début.";
    }
    if (form.objectifs.trim() === "")
      e.objectifs = "Ajoutez au moins un objectif.";
    if (form.niveaux.length === 0) e.niveaux = "Choisissez au moins un niveau.";
    if (form.competences.length === 0)
      e.competences = "Ajoutez au moins une compétence requise.";

    // Automatic selection settings (the backend checks them too: @Min / @Max)
    const places = Number(form.nombrePlaces);
    if (!Number.isInteger(places) || places < 1 || places > 50) {
      e.nombrePlaces = "Entre 1 et 50 places.";
    }
    const minimum = Number(form.scoreMinimum);
    // Number('') = 0 → an EMPTY field would look valid, so we check it explicitly
    if (
      form.scoreMinimum === "" ||
      !Number.isInteger(minimum) ||
      minimum < 0 ||
      minimum > 100
    ) {
      e.scoreMinimum = "Un nombre entier entre 0 et 100.";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  // async: create or modify through the API
  async function handleSubmit(event) {
    event.preventDefault();
    setErreurServeur("");
    if (!validate()) return;

    // Form format → API format (same shape as the backend's ProjetRequest)
    const corps = {
      titre: form.titre.trim(),
      dateDebut: form.dateDebut,
      dateFin: form.dateFin,
      objectifs: form.objectifs
        .split("\n")
        .map((l) => l.trim())
        .filter((l) => l !== ""),
      niveaux: form.niveaux,
      competences: form.competences,
      taches: form.taches.map((t) => t.libelle), // the backend only needs the texts
      nombrePlaces: Number(form.nombrePlaces), // "2" → 2
      scoreMinimum: Number(form.scoreMinimum),
    };

    setEnvoi(true);
    try {
      if (!enModification) {
        const nouveau = await creerProjet(corps);
        setEditingId(nouveau.id); // stay open, now in edit mode
        setForm(projetVersForm(nouveau)); // the tasks get their REAL ids from MySQL
        setMessage({ type: "success", texte: "Projet créé." });
      } else {
        const maj = await modifierProjet(editingId, corps);
        setForm(projetVersForm(maj));
        setMessage({ type: "success", texte: "Projet enregistré." });
      }
      recharger({ silencieux: true }); // refresh the list on the left
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.champs).length > 0) {
        setErrors(e.champs); // same field names as our form
      } else {
        setErreurServeur(e.message); // e.g. "La date de début ne peut pas être dans le passé."
      }
    } finally {
      setEnvoi(false);
    }
  }

  // async: delete through the API
  async function confirmerSuppression() {
    const projet = aSupprimer;
    setASupprimer(null);
    try {
      await supprimerProjet(projet.id);
      if (editingId === projet.id) {
        setFormOuvert(false);
        setEditingId(null);
      }
      setMessage({
        type: "success",
        texte: `Projet « ${projet.titre} » supprimé.`,
      });
      recharger({ silencieux: true });
    } catch (e) {
      // e.g. "Ce projet a déjà reçu des candidatures : il ne peut plus être supprimé."
      setMessage({ type: "error", texte: e.message });
    }
  }

  // ---------- 5) LOADING / ERROR ----------
  if (chargement) {
    return (
      <p className="page-state" role="status">
        Chargement de vos projets…
      </p>
    );
  }
  if (erreur) {
    return (
      <div className="page-state" role="alert">
        <p className="alert-error">{erreur}</p>
        <Button
          variant="secondary"
          icon={RefreshCw}
          onClick={() => recharger()}
        >
          Réessayer
        </Button>
      </div>
    );
  }

  // ---------- 6) DISPLAY ----------
  return (
    <>
      <PageHeader
        title="Mes projets de stage"
        subtitle="Définissez les objectifs, les compétences requises et les tâches de chaque projet."
        actions={
          <Button icon={Plus} onClick={ouvrirCreation}>
            Nouveau projet
          </Button>
        }
      />

      {message && (
        <div
          className={
            message.type === "success" ? "alert-success" : "alert-error"
          }
          role={message.type === "success" ? "status" : "alert"}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "var(--space-4)",
          }}
        >
          {message.texte}
          <button
            type="button"
            className="icon-btn"
            aria-label="Fermer le message"
            onClick={() => setMessage(null)}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="split">
        {/* ===== LEFT: his projects ===== */}
        <nav className="select-list split-side" aria-label="Mes projets">
          {projets.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`select-item ${p.id === editingId && formOuvert ? "is-selected" : ""}`}
              onClick={() => ouvrirModification(p)}
              aria-current={
                p.id === editingId && formOuvert ? "true" : undefined
              }
            >
              <strong>{p.titre}</strong>
              <span>
                {dureeEnMois(p.dateDebut, p.dateFin)} mois · {p.nombrePlaces}{" "}
                place(s) · min {p.scoreMinimum} %
              </span>
            </button>
          ))}
          {projets.length === 0 && (
            <p className="text-muted">Aucun projet pour le moment.</p>
          )}
        </nav>

        {/* ===== RIGHT: editor or empty state ===== */}
        {!formOuvert ? (
          <div className="card split-main empty-panel">
            <FolderKanban size={40} aria-hidden="true" />
            <p>Sélectionnez un projet à gauche ou créez-en un nouveau.</p>
            <Button icon={Plus} onClick={ouvrirCreation}>
              Nouveau projet
            </Button>
          </div>
        ) : (
          <form
            className="card panel split-main"
            onSubmit={handleSubmit}
            noValidate
          >
            <div className="panel-head">
              <h2>
                {enModification ? "Modifier le projet" : "Nouveau projet"}
              </h2>
              <button
                type="button"
                className="icon-btn"
                aria-label="Fermer l'éditeur"
                onClick={() => setFormOuvert(false)}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <Field label="Titre du projet" id="p-titre" error={errors.titre}>
              <input
                id="p-titre"
                name="titre"
                className="input"
                value={form.titre}
                onChange={handleChange}
                aria-invalid={errors.titre ? "true" : "false"}
              />
            </Field>

            <div className="form-grid">
              <Field
                label="Date de début"
                id="p-debut"
                error={errors.dateDebut}
                hint="Au plus tôt aujourd'hui."
              >
                <input
                  id="p-debut"
                  name="dateDebut"
                  type="date"
                  className="input"
                  // ★ min: the calendar greys out the past days
                  //   (only when the date is new/changed, so an older project still displays normally)
                  min={dateDebutModifiee ? aujourdhui() : undefined}
                  value={form.dateDebut}
                  onChange={handleChange}
                  aria-invalid={errors.dateDebut ? "true" : "false"}
                />
              </Field>
              <Field
                label="Date de fin"
                id="p-fin"
                error={errors.dateFin}
                hint={duree ? `Durée : ${duree} mois` : undefined}
              >
                <input
                  id="p-fin"
                  name="dateFin"
                  type="date"
                  className="input"
                  // ★ the end date can't be before the start date (or today if no start date yet)
                  min={form.dateDebut || aujourdhui()}
                  value={form.dateFin}
                  onChange={handleChange}
                  aria-invalid={errors.dateFin ? "true" : "false"}
                />
              </Field>
            </div>

            <Field
              label="Objectifs"
              id="p-obj"
              error={errors.objectifs}
              hint="Un objectif par ligne."
            >
              <textarea
                id="p-obj"
                name="objectifs"
                rows={4}
                className="input"
                value={form.objectifs}
                onChange={handleChange}
                aria-invalid={errors.objectifs ? "true" : "false"}
              />
            </Field>

            {/* Automatic selection settings */}
            <section className="form-section" aria-labelledby="titre-selection">
              <h3 id="titre-selection">Sélection automatique</h3>
              <p className="field-hint" style={{ margin: 0 }}>
                Après la date limite, le système retient les meilleurs scores
                atteignant le minimum, dans la limite des places. À score égal,
                la candidature la plus ancienne passe en premier.
              </p>
              <div className="form-grid">
                <Field
                  label="Nombre de places"
                  id="p-places"
                  error={errors.nombrePlaces}
                >
                  <input
                    id="p-places"
                    name="nombrePlaces"
                    type="number"
                    min="1"
                    max="50"
                    className="input"
                    value={form.nombrePlaces}
                    onChange={handleChange}
                    aria-invalid={errors.nombrePlaces ? "true" : "false"}
                  />
                </Field>
                <Field
                  label="Score minimum (%)"
                  id="p-min"
                  error={errors.scoreMinimum}
                  hint="Une place peut rester vide si personne ne l'atteint."
                >
                  <input
                    id="p-min"
                    name="scoreMinimum"
                    type="number"
                    min="0"
                    max="100"
                    className="input"
                    value={form.scoreMinimum}
                    onChange={handleChange}
                    aria-invalid={errors.scoreMinimum ? "true" : "false"}
                  />
                </Field>
              </div>
            </section>

            {/* Levels: the list comes from the API */}
            <fieldset className="group form-section">
              <legend>
                <h3>Niveaux d'études souhaités</h3>
              </legend>
              <div className="choices">
                {listeNiveaux.map((n) => (
                  <label key={n} className="choice">
                    <input
                      type="checkbox"
                      checked={form.niveaux.includes(n)}
                      onChange={() => toggleNiveau(n)}
                    />
                    {n}
                  </label>
                ))}
              </div>
              {errors.niveaux && (
                <span className="field-error" role="alert">
                  {errors.niveaux}
                </span>
              )}
            </fieldset>

            {/* Skills + weight */}
            <section className="form-section" aria-labelledby="titre-comp">
              <div className="form-section-head">
                <h3 id="titre-comp">Compétences requises</h3>
                <span className="field-hint">
                  Le poids (1 à 5) sert au calcul du score des candidatures.
                </span>
              </div>

              {form.competences.length > 0 && (
                <div className="table-card table-scroll">
                  <table className="table">
                    <thead>
                      <tr>
                        <th scope="col">Compétence</th>
                        <th scope="col">Poids</th>
                        <th scope="col">
                          <span className="sr-only">Actions</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {form.competences.map((c) => (
                        <tr key={c.libelle}>
                          <td>
                            {c.libelle}{" "}
                            {estNouvelle(c.libelle, listeCompetences) && (
                              <Badge tone="info">Nouvelle</Badge>
                            )}
                          </td>
                          <td>
                            <label
                              htmlFor={`poids-${c.libelle}`}
                              className="sr-only"
                            >
                              Poids de {c.libelle}
                            </label>
                            <select
                              id={`poids-${c.libelle}`}
                              className="input"
                              value={c.poids}
                              onChange={(e) =>
                                changerPoids(c.libelle, e.target.value)
                              }
                            >
                              {[1, 2, 3, 4, 5].map((v) => (
                                <option key={v} value={v}>
                                  {v}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <div className="cell-actions">
                              <Button
                                variant="danger"
                                size="sm"
                                icon={Trash2}
                                aria-label={`Retirer ${c.libelle}`}
                                onClick={() => retirerCompetence(c.libelle)}
                              >
                                Retirer
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Pick from the suggestions OR type a new skill */}
              <div className="inline-add">
                <label htmlFor="add-comp" className="sr-only">
                  Compétence à ajouter
                </label>
                <input
                  id="add-comp"
                  className="input"
                  list="suggestions-competences"
                  placeholder="Choisir ou saisir une compétence…"
                  value={nouvelleComp}
                  onChange={(e) => setNouvelleComp(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault(); // Enter adds the skill instead of submitting the form
                      ajouterCompetence();
                    }
                  }}
                />
                <datalist id="suggestions-competences">
                  {competencesSuggerees.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
                <Button
                  variant="secondary"
                  icon={Plus}
                  onClick={ajouterCompetence}
                  disabled={nouvelleComp.trim() === ""}
                >
                  Ajouter
                </Button>
              </div>
              <span className="field-hint">
                Une nouvelle compétence est ajoutée à la liste commune (les
                candidats pourront la cocher).
              </span>
              {errors.competences && (
                <span className="field-error" role="alert">
                  {errors.competences}
                </span>
              )}
            </section>

            {/* Tasks: SHARED list (no longer a composition) */}
            <section className="form-section" aria-labelledby="titre-taches">
              <h3 id="titre-taches">Tâches du projet ({form.taches.length})</h3>

              {/* The list: ONLY <li> inside the <ol> */}
              {form.taches.length > 0 && (
                <ol className="task-list">
                  {form.taches.map((t) => (
                    <li key={t.id}>
                      <span>
                        {t.libelle}{" "}
                        {estNouvelle(t.libelle, listeTaches) && (
                          <Badge tone="info">Nouvelle</Badge>
                        )}
                      </span>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={`Supprimer la tâche ${t.libelle}`}
                        onClick={() => retirerTache(t.id)}
                      >
                        <X size={18} aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ol>
              )}

              {/* The add row: OUTSIDE the list → always visible, even with 0 tasks */}
              <div className="inline-add">
                <label htmlFor="add-tache" className="sr-only">
                  Tâche à ajouter
                </label>
                <input
                  id="add-tache"
                  className="input"
                  list="suggestions-taches"
                  placeholder="Choisir ou saisir une tâche…"
                  value={nouvelleTache}
                  onChange={(e) => setNouvelleTache(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault(); // Enter adds the task instead of submitting the form
                      ajouterTache();
                    }
                  }}
                />
                <datalist id="suggestions-taches">
                  {tachesSuggerees.map((t) => (
                    <option key={t} value={t} />
                  ))}
                </datalist>
                <Button
                  variant="secondary"
                  icon={Plus}
                  onClick={ajouterTache}
                  disabled={nouvelleTache.trim() === ""}
                >
                  Ajouter
                </Button>
              </div>
              {errors.taches && (
                <span className="field-error" role="alert">
                  {errors.taches}
                </span>
              )}
            </section>

            {erreurServeur && (
              <div className="alert-error" role="alert">
                {erreurServeur}
              </div>
            )}

            <div
              className="form-section"
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                justifyContent: "space-between",
              }}
            >
              {enModification ? (
                <Button
                  variant="danger"
                  icon={Trash2}
                  onClick={() => setASupprimer(projetEdite)}
                >
                  Supprimer le projet
                </Button>
              ) : (
                <span />
              )}
              <Button type="submit" icon={Save} disabled={envoi}>
                {envoi
                  ? "Enregistrement…"
                  : enModification
                    ? "Enregistrer"
                    : "Créer le projet"}
              </Button>
            </div>
          </form>
        )}
      </div>

      <ConfirmDialog
        open={aSupprimer !== null}
        title="Supprimer ce projet ?"
        message={
          aSupprimer
            ? `Le projet « ${aSupprimer.titre} » sera supprimé définitivement. Ses tâches restent disponibles pour les autres projets.`
            : ""
        }
        onConfirm={confirmerSuppression}
        onCancel={() => setASupprimer(null)}
      />
    </>
  );
}
