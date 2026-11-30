// RHMentors.jsx — use case "gérer mentors" (actor: Service RH)
// ★ Mentors (and their counters) now come from the Spring Boot API
import { useState } from "react";
import { Plus, Save, Trash2, X, Info, RefreshCw } from "lucide-react";
import PageHeader from "../components/PageHeader";
import Button from "../components/Button";
import Badge from "../components/Badge";
import Field from "../components/Field";
import ConfirmDialog from "../components/ConfirmDialog";
import { useFormulaire } from "../hooks/useFormulaire";
import { useChargement } from "../hooks/useChargement"; // ★
import {
  getMentors,
  creerMentor,
  modifierMentor,
  supprimerMentor,
} from "../api/rhApi"; // ★
import { ApiError } from "../api/client"; // ★
import { initiales } from "../data/comptes";
import "./rh.css";

const FORM_VIDE = {
  nom: "",
  specialite: "",
  email: "",
  telephone: "",
  adresse: "",
};

export default function RHMentors() {
  // ---------- 1) DATA FROM THE API ★ ----------
  // getMentors returns the ARRAY directly → we name it "liste"
  const {
    donnees: liste,
    chargement,
    erreur,
    recharger,
  } = useChargement(getMentors);

  // ---------- 2) STATE ----------
  const [recherche, setRecherche] = useState("");
  const [message, setMessage] = useState(null);
  const [erreurServeur, setErreurServeur] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [aSupprimer, setASupprimer] = useState(null);

  const f = useFormulaire(FORM_VIDE);

  // ---------- 3) DERIVED DATA ----------
  const mentors = liste ?? [];
  const q = recherche.trim().toLowerCase();
  const mentorsFiltres = mentors.filter(
    (m) =>
      m.nom.toLowerCase().includes(q) || m.specialite.toLowerCase().includes(q),
  );

  const mentorEdite = mentors.find((m) => m.id === f.editingId);
  // ★ m.projets = the titles of his projects, sent by the backend
  const nbProjetsEdite = mentorEdite ? mentorEdite.projets.length : 0;

  // ---------- 4) HANDLERS ----------
  function ouvrir(m) {
    setMessage(null);
    setErreurServeur("");
    f.ouvrirModification(m.id, {
      nom: m.nom,
      specialite: m.specialite,
      email: m.email ?? "",
      telephone: m.telephone ?? "",
      adresse: m.adresse ?? "",
    });
  }

  function validate() {
    const e = {};
    const { form } = f;
    if (form.nom.trim() === "") e.nom = "Le nom est obligatoire.";
    if (form.specialite.trim() === "")
      e.specialite = "La spécialité est obligatoire.";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = "Entrez un email valide.";
    if (!/^\+?[0-9 ]{8,15}$/.test(form.telephone))
      e.telephone = "Ex. +216 74 000 101";
    f.setErrors(e);
    return Object.keys(e).length === 0;
  }

  // ★ async: create or modify through the API
  async function handleSubmit(event) {
    event.preventDefault();
    setErreurServeur("");
    if (!validate()) return;

    // Same shape as the backend's MentorRequest
    const corps = {
      nom: f.form.nom.trim(),
      specialite: f.form.specialite.trim(),
      email: f.form.email.trim(),
      telephone: f.form.telephone.trim(),
      adresse: f.form.adresse.trim(),
    };

    setEnvoi(true);
    try {
      if (!f.enModification) {
        const nouveau = await creerMentor(corps);
        f.setEditingId(nouveau.id); // stay open, now editing the new mentor
        setMessage({
          type: "success",
          texte: `Mentor « ${nouveau.nom} » ajouté. Demandez à l'administrateur de créer son compte.`,
        });
      } else {
        await modifierMentor(f.editingId, corps);
        setMessage({ type: "success", texte: "Informations enregistrées." });
      }
      recharger({ silencieux: true }); // ★ refresh the cards
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.champs).length > 0) {
        f.setErrors(e.champs); // same field names: nom, specialite, email, telephone, adresse
      } else {
        setErreurServeur(e.message);
      }
    } finally {
      setEnvoi(false);
    }
  }

  // ★ async: delete through the API
  async function confirmerSuppression() {
    const mentor = aSupprimer;
    setASupprimer(null);
    try {
      await supprimerMentor(mentor.id);
      f.fermer();
      setMessage({
        type: "success",
        texte: `Mentor « ${mentor.nom} » supprimé.`,
      });
      recharger({ silencieux: true });
    } catch (e) {
      // e.g. "Ce mentor encadre 2 projet(s) : réaffectez-les avant de le supprimer."
      setMessage({ type: "error", texte: e.message });
    }
  }

  // ---------- 5) LOADING / ERROR ★ ----------
  if (chargement) {
    return (
      <p className="page-state" role="status">
        Chargement des mentors…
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
        title="Gérer les mentors"
        subtitle="Informations personnelles des mentors et projets qu'ils encadrent."
        actions={
          <Button
            icon={Plus}
            onClick={() => {
              setMessage(null);
              setErreurServeur("");
              f.ouvrirCreation();
            }}
          >
            Ajouter un mentor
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
        {/* ===== CARDS ===== */}
        <section
          className="table-card split-main"
          aria-label="Liste des mentors"
        >
          <div className="toolbar">
            <label htmlFor="recherche-mentor" className="sr-only">
              Rechercher un mentor
            </label>
            <input
              id="recherche-mentor"
              className="input"
              type="search"
              placeholder="Rechercher par nom ou spécialité…"
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
            />
            <span className="text-muted">
              {mentorsFiltres.length} mentor(s)
            </span>
          </div>

          <div className="mentor-grid">
            {mentorsFiltres.map((m) => {
              const selected = f.ouvert && m.id === f.editingId;
              return (
                <button
                  key={m.id}
                  type="button"
                  className={`select-item ${selected ? "is-selected" : ""}`}
                  aria-pressed={selected}
                  onClick={() => ouvrir(m)}
                >
                  <span className="mentor-card-top">
                    <span className="avatar" aria-hidden="true">
                      {initiales(m.nom)}
                    </span>
                    <span style={{ display: "flex", flexDirection: "column" }}>
                      <strong>{m.nom}</strong>
                      <span>{m.specialite}</span>
                    </span>
                  </span>
                  <span className="mentor-stats">
                    <span>
                      <b>{m.projets.length}</b> projet(s)
                    </span>
                    <span>
                      <b>{m.nbStagiaires}</b> stagiaire(s)
                    </span>
                  </span>
                  {m.login ? (
                    <Badge tone="success">Compte : {m.login}</Badge>
                  ) : (
                    <Badge tone="warning">Compte à créer</Badge>
                  )}
                </button>
              );
            })}
          </div>
          {mentorsFiltres.length === 0 && (
            <p className="table-empty">Aucun mentor trouvé.</p>
          )}
        </section>

        {/* ===== FORM ===== */}
        {f.ouvert && (
          <form
            className="card panel split-side"
            onSubmit={handleSubmit}
            noValidate
          >
            <div className="panel-head">
              <h2>{f.enModification ? "Fiche du mentor" : "Nouveau mentor"}</h2>
              <button
                type="button"
                className="icon-btn"
                aria-label="Fermer le formulaire"
                onClick={f.fermer}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <Field label="Nom et prénom" id="m-nom" error={f.errors.nom}>
              <input
                id="m-nom"
                name="nom"
                className="input"
                value={f.form.nom}
                onChange={f.handleChange}
                aria-invalid={f.errors.nom ? "true" : "false"}
              />
            </Field>
            <Field label="Spécialité" id="m-spe" error={f.errors.specialite}>
              <input
                id="m-spe"
                name="specialite"
                className="input"
                value={f.form.specialite}
                onChange={f.handleChange}
                aria-invalid={f.errors.specialite ? "true" : "false"}
              />
            </Field>
            <Field label="Email" id="m-email" error={f.errors.email}>
              <input
                id="m-email"
                name="email"
                type="email"
                className="input"
                value={f.form.email}
                onChange={f.handleChange}
                aria-invalid={f.errors.email ? "true" : "false"}
              />
            </Field>
            <Field label="Téléphone" id="m-tel" error={f.errors.telephone}>
              <input
                id="m-tel"
                name="telephone"
                type="tel"
                className="input"
                value={f.form.telephone}
                onChange={f.handleChange}
                aria-invalid={f.errors.telephone ? "true" : "false"}
              />
            </Field>
            <Field
              label="Adresse"
              id="m-adr"
              hint="Facultatif"
              error={f.errors.adresse}
            >
              <input
                id="m-adr"
                name="adresse"
                className="input"
                value={f.form.adresse}
                onChange={f.handleChange}
              />
            </Field>

            {mentorEdite && (
              <div className="form-section">
                <h3>Projets encadrés ({nbProjetsEdite})</h3>
                {nbProjetsEdite === 0 ? (
                  <p className="text-muted" style={{ margin: 0 }}>
                    Aucun projet.
                  </p>
                ) : (
                  <ul className="task-list">
                    {mentorEdite.projets.map((titre) => (
                      <li key={titre} style={{ padding: 12 }}>
                        {titre}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {f.enModification && nbProjetsEdite > 0 && (
              <div className="note" style={{ margin: 0 }}>
                <Info size={18} aria-hidden="true" />
                <span>
                  Ce mentor encadre {nbProjetsEdite} projet(s). Chaque projet
                  doit avoir un mentor : réaffectez-les avant de le supprimer.
                </span>
              </div>
            )}

            {erreurServeur && (
              <div className="alert-error" role="alert">
                {erreurServeur}
              </div>
            )}

            <div className="panel-actions">
              {f.enModification && (
                <Button
                  variant="danger"
                  icon={Trash2}
                  disabled={nbProjetsEdite > 0}
                  onClick={() => setASupprimer(mentorEdite)}
                >
                  Supprimer
                </Button>
              )}
              <Button type="submit" icon={Save} disabled={envoi}>
                {envoi
                  ? "Enregistrement…"
                  : f.enModification
                    ? "Enregistrer"
                    : "Ajouter"}
              </Button>
            </div>
          </form>
        )}
      </div>

      <ConfirmDialog
        open={aSupprimer !== null}
        title="Supprimer ce mentor ?"
        message={
          aSupprimer
            ? `« ${aSupprimer.nom} » sera supprimé définitivement.`
            : ""
        }
        onConfirm={confirmerSuppression}
        onCancel={() => setASupprimer(null)}
      />
    </>
  );
}
