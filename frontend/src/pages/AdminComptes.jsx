// AdminComptes.jsx — use case "gérer comptes" (actor: Administrateur)
// ★ Accounts now come from the Spring Boot API (MySQL)
import { useState } from "react";
import { Plus, Pencil, Trash2, X, Save, RefreshCw } from "lucide-react";
import PageHeader from "../components/PageHeader";
import Button from "../components/Button";
import Badge from "../components/Badge";
import Field from "../components/Field";
import ConfirmDialog from "../components/ConfirmDialog";
import { ROLE_LABELS, initiales } from "../data/comptes";
import {
  chargerComptes,
  creerCompte,
  modifierCompte,
  supprimerCompte,
} from "../api/adminApi"; // ★
import { ApiError } from "../api/client"; // ★
import { useChargement } from "../hooks/useChargement"; // ★

// ★ The API uses "RH" / "MENTOR" (uppercase enum). ROLE_LABELS has lowercase keys → convert
const libelleRole = (role) => ROLE_LABELS[role.toLowerCase()];

// mentorExistantId: '' = create a NEW mentor, otherwise the id of an existing mentor (as text)
const FORM_VIDE = {
  role: "MENTOR",
  mentorExistantId: "",
  nom: "",
  specialite: "",
  login: "",
  mdp: "",
  actif: true,
};

export default function AdminComptes() {
  // ---------- 1) DATA FROM THE API ★ ----------
  const { donnees, chargement, erreur, recharger } =
    useChargement(chargerComptes);

  // ---------- 2) STATE ----------
  const [recherche, setRecherche] = useState("");
  const [roleFiltre, setRoleFiltre] = useState("tous");
  const [formOuvert, setFormOuvert] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(FORM_VIDE);
  const [errors, setErrors] = useState({});
  const [erreurServeur, setErreurServeur] = useState(""); // ★ business error inside the form
  const [envoi, setEnvoi] = useState(false); // ★ request in progress
  const [message, setMessage] = useState(null); // ★ { type, texte }
  const [aSupprimer, setASupprimer] = useState(null);

  // ---------- 3) DERIVED DATA ----------
  const comptes = donnees?.comptes ?? [];
  const mentorsSansCompte = donnees?.mentorsSansCompte ?? [];

  const q = recherche.trim().toLowerCase();
  const comptesFiltres = comptes.filter((c) => {
    const okRole = roleFiltre === "tous" || c.role === roleFiltre;
    const okTexte = c.nom.toLowerCase().includes(q) || c.login.includes(q);
    return okRole && okTexte;
  });

  const enModification = editingId !== null;
  // ★ Are we linking the new account to an EXISTING mentor?
  const lierMentorExistant =
    form.role === "MENTOR" && !enModification && form.mentorExistantId !== "";

  // ---------- 4) HANDLERS ----------
  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
  }

  // ★ Choosing an existing mentor fills his name and specialty automatically
  function choisirMentorExistant(e) {
    const id = e.target.value; // a string ('' or "4")
    const m = mentorsSansCompte.find((x) => String(x.id) === id);
    setForm({
      ...form,
      mentorExistantId: id,
      nom: m ? m.nom : "",
      specialite: m ? m.specialite : "",
    });
  }

  function ouvrirCreation() {
    setEditingId(null);
    setForm(FORM_VIDE);
    setErrors({});
    setErreurServeur("");
    setMessage(null);
    setFormOuvert(true);
  }

  function ouvrirModification(compte) {
    setEditingId(compte.id);
    setForm({
      role: compte.role,
      mentorExistantId: "",
      nom: compte.nom,
      specialite: compte.specialite ?? "",
      login: compte.login,
      mdp: "", // never shown: empty = keep the current one
      actif: compte.actif,
    });
    setErrors({});
    setErreurServeur("");
    setMessage(null);
    setFormOuvert(true);
  }

  // Comfort validation (the backend checks everything again)
  function validate() {
    const e = {};
    if (form.nom.trim() === "") e.nom = "Le nom est obligatoire.";
    if (form.role === "MENTOR" && form.specialite.trim() === "") {
      e.specialite = "La spécialité est obligatoire pour un mentor.";
    }
    if (!/^[a-z0-9.-]{3,}$/.test(form.login)) {
      e.login = "Au moins 3 caractères : minuscules, chiffres, point ou tiret.";
    }
    if (!enModification && form.mdp.length < 6) {
      e.mdp = "Au moins 6 caractères.";
    } else if (enModification && form.mdp !== "" && form.mdp.length < 6) {
      e.mdp = "Au moins 6 caractères (ou laissez vide pour ne pas changer).";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  // ★ async: create or modify through the API
  async function handleSubmit(event) {
    event.preventDefault();
    setErreurServeur("");
    if (!validate()) return;

    // Same shape as the backend's CompteRequest
    const corps = {
      role: form.role,
      nom: form.nom.trim(),
      specialite: form.role === "MENTOR" ? form.specialite.trim() : null,
      login: form.login,
      mdp: form.mdp,
      actif: form.actif,
      mentorExistantId: lierMentorExistant
        ? Number(form.mentorExistantId)
        : null, // "4" → 4
    };

    setEnvoi(true);
    try {
      const resultat = enModification
        ? await modifierCompte(editingId, corps)
        : await creerCompte(corps);

      setMessage({
        type: "success",
        texte: `Compte « ${resultat.login} » ${enModification ? "modifié" : "créé"}.`,
      });
      setFormOuvert(false);
      setEditingId(null);
      recharger({ silencieux: true }); // ★ refresh the list (and the "sans compte" mentors)
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.champs).length > 0) {
        setErrors(e.champs); // same field names as our form (nom, login, mdp...)
      } else {
        setErreurServeur(e.message); // e.g. "Ce login est déjà utilisé."
      }
    } finally {
      setEnvoi(false);
    }
  }

  // ★ async: delete through the API
  async function confirmerSuppression() {
    const compte = aSupprimer;
    setASupprimer(null);
    try {
      await supprimerCompte(compte.id);
      if (editingId === compte.id) setFormOuvert(false);
      setMessage({
        type: "success",
        texte: `Compte « ${compte.login} » supprimé.`,
      });
      recharger({ silencieux: true }); // a deleted mentor account → he's back in "sans compte"
    } catch (e) {
      setMessage({ type: "error", texte: e.message });
    }
  }

  // ---------- 5) LOADING / ERROR ★ ----------
  if (chargement) {
    return (
      <p className="page-state" role="status">
        Chargement des comptes…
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
        title="Gérer les comptes"
        subtitle="Chaque compte appartient à un seul titulaire : un agent RH ou un mentor."
        actions={
          <Button icon={Plus} onClick={ouvrirCreation}>
            Créer un compte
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
        {/* ===== LIST ===== */}
        <section
          className="table-card split-main"
          aria-label="Liste des comptes"
        >
          <div className="toolbar">
            <label htmlFor="recherche" className="sr-only">
              Rechercher un compte
            </label>
            <input
              id="recherche"
              className="input"
              type="search"
              placeholder="Rechercher par nom ou login…"
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
            />
            <label htmlFor="filtre-role" className="sr-only">
              Filtrer par rôle
            </label>
            <select
              id="filtre-role"
              className="input"
              value={roleFiltre}
              onChange={(e) => setRoleFiltre(e.target.value)}
            >
              <option value="tous">Tous les rôles</option>
              <option value="RH">Agent RH</option>
              <option value="MENTOR">Mentor</option>
            </select>
            <span className="text-muted">
              {comptesFiltres.length} compte(s)
            </span>
          </div>

          <div className="table-scroll">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Titulaire</th>
                  <th scope="col">Login</th>
                  <th scope="col">Rôle</th>
                  <th scope="col">État</th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {comptesFiltres.map((c) => (
                  <tr
                    key={c.id}
                    className={
                      c.id === editingId && formOuvert ? "is-selected" : ""
                    }
                  >
                    <td>
                      <div className="person">
                        <span className="avatar" aria-hidden="true">
                          {initiales(c.nom)}
                        </span>
                        <div>
                          {c.nom}
                          {c.specialite && (
                            <div
                              className="text-muted"
                              style={{ fontSize: 13, fontWeight: 400 }}
                            >
                              {c.specialite}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="text-muted">{c.login}</td>
                    <td>
                      <Badge tone={c.role === "MENTOR" ? "info" : "neutral"}>
                        {libelleRole(c.role)}
                      </Badge>
                    </td>
                    <td>
                      <Badge tone={c.actif ? "success" : "danger"}>
                        {c.actif ? "Actif" : "Désactivé"}
                      </Badge>
                    </td>
                    <td>
                      <div className="cell-actions">
                        <Button
                          variant="secondary"
                          size="sm"
                          icon={Pencil}
                          aria-label={`Modifier ${c.nom}`}
                          onClick={() => ouvrirModification(c)}
                        >
                          Modifier
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          icon={Trash2}
                          aria-label={`Supprimer ${c.nom}`}
                          onClick={() => setASupprimer(c)}
                        >
                          Supprimer
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {comptesFiltres.length === 0 && (
                  <tr>
                    <td colSpan={5} className="table-empty">
                      Aucun compte trouvé.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* ===== FORM ===== */}
        {formOuvert && (
          <form
            className="card panel split-side"
            onSubmit={handleSubmit}
            noValidate
          >
            <div className="panel-head">
              <h2>
                {enModification ? "Modifier le compte" : "Nouveau compte"}
              </h2>
              <button
                type="button"
                className="icon-btn"
                aria-label="Fermer le formulaire"
                onClick={() => setFormOuvert(false)}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            {/* {XOR}: exactly ONE holder type */}
            <fieldset className="group">
              <legend>Titulaire du compte</legend>
              <div className="choices">
                <label className="choice">
                  <input
                    type="radio"
                    name="role"
                    value="RH"
                    checked={form.role === "RH"}
                    onChange={handleChange}
                    disabled={enModification}
                  />
                  Agent RH
                </label>
                <label className="choice">
                  <input
                    type="radio"
                    name="role"
                    value="MENTOR"
                    checked={form.role === "MENTOR"}
                    onChange={handleChange}
                    disabled={enModification}
                  />
                  Mentor
                </label>
              </div>
              {enModification && (
                <span className="field-hint">
                  Le titulaire d'un compte ne peut pas changer.
                </span>
              )}
            </fieldset>

            {/* ★ "Compte à créer": link an existing mentor (only when creating a mentor account) */}
            {form.role === "MENTOR" &&
              !enModification &&
              mentorsSansCompte.length > 0 && (
                <Field
                  label="Mentor"
                  id="f-mentor"
                  hint="Choisissez un mentor ajouté par le service RH, ou créez-en un nouveau."
                >
                  <select
                    id="f-mentor"
                    className="input"
                    value={form.mentorExistantId}
                    onChange={choisirMentorExistant}
                  >
                    <option value="">Nouveau mentor</option>
                    {mentorsSansCompte.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.nom} — {m.specialite}
                      </option>
                    ))}
                  </select>
                </Field>
              )}

            <Field label="Nom et prénom" id="f-nom" error={errors.nom}>
              <input
                id="f-nom"
                name="nom"
                className="input"
                value={form.nom}
                onChange={handleChange}
                readOnly={lierMentorExistant} // filled from the chosen mentor
                aria-invalid={errors.nom ? "true" : "false"}
              />
            </Field>

            {form.role === "MENTOR" && (
              <Field
                label="Spécialité"
                id="f-spe"
                error={errors.specialite}
                hint="Ex. Développement mobile"
              >
                <input
                  id="f-spe"
                  name="specialite"
                  className="input"
                  value={form.specialite}
                  onChange={handleChange}
                  readOnly={lierMentorExistant}
                  aria-invalid={errors.specialite ? "true" : "false"}
                />
              </Field>
            )}

            <Field
              label="Login"
              id="f-login"
              error={errors.login}
              hint="Ex. s.ben-salah"
            >
              <input
                id="f-login"
                name="login"
                className="input"
                autoComplete="off"
                value={form.login}
                onChange={handleChange}
                aria-invalid={errors.login ? "true" : "false"}
              />
            </Field>

            <Field
              label={
                enModification
                  ? "Nouveau mot de passe"
                  : "Mot de passe provisoire"
              }
              id="f-mdp"
              error={errors.mdp}
              hint={
                enModification
                  ? "Laissez vide pour garder le mot de passe actuel."
                  : "Au moins 6 caractères."
              }
            >
              <input
                id="f-mdp"
                name="mdp"
                type="password"
                className="input"
                autoComplete="new-password"
                value={form.mdp}
                onChange={handleChange}
                aria-invalid={errors.mdp ? "true" : "false"}
              />
            </Field>

            <label className="choice">
              <input
                type="checkbox"
                name="actif"
                checked={form.actif}
                onChange={handleChange}
              />
              Compte actif
            </label>

            {erreurServeur && (
              <div className="alert-error" role="alert">
                {erreurServeur}
              </div>
            )}

            <Button type="submit" icon={Save} disabled={envoi}>
              {envoi
                ? "Enregistrement…"
                : enModification
                  ? "Enregistrer"
                  : "Créer le compte"}
            </Button>
          </form>
        )}
      </div>

      <ConfirmDialog
        open={aSupprimer !== null}
        title="Supprimer ce compte ?"
        message={
          aSupprimer
            ? `Le compte « ${aSupprimer.login} » (${aSupprimer.nom}) sera supprimé définitivement.`
            : ""
        }
        onConfirm={confirmerSuppression}
        onCancel={() => setASupprimer(null)}
      />
    </>
  );
}
