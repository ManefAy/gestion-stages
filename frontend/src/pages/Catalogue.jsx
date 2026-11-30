// Catalogue.jsx — use case "soumettre candidature" (actor: Candidat)
// ★ The data now comes from the Spring Boot API (MySQL)
import { useState, useRef } from "react";
import { Link } from "react-router-dom";
import { Code2, Search, Send, CheckCircle2, RefreshCw } from "lucide-react";
import ProjectCard from "../components/ProjectCard";
import Field from "../components/Field";
import Button from "../components/Button";
import { formatDate } from "../data/projets"; // ★ only the helper is still used
import { chargerCatalogue, soumettreCandidature } from "../api/catalogueApi"; // ★
import { ApiError } from "../api/client"; // ★
import { useChargement } from "../hooks/useChargement"; // ★
import "../components/ui.css";
import "./catalogue.css";

// ★ Backend field name → our form field name (to show server errors under the right field)
const CHAMPS_SERVEUR = {
  nomCandidate: "nom",
  email: "email",
  projetId: "projet",
  niveau: "niveau",
  competences: "competences",
};

export default function Catalogue() {
  // ---------- 1) DATA FROM THE API ★ ----------
  const { donnees, chargement, erreur, recharger } =
    useChargement(chargerCatalogue);

  // ---------- 2) STATE (same as before) ----------
  const [niveauFiltre, setNiveauFiltre] = useState("Tous");
  const [recherche, setRecherche] = useState("");
  const [selectedId, setSelectedId] = useState(null);

  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [niveau, setNiveau] = useState("");
  const [competences, setCompetences] = useState([]); // the skills the candidate CHECKED

  const [errors, setErrors] = useState({});
  const [envoye, setEnvoye] = useState(false);
  const [envoiEnCours, setEnvoiEnCours] = useState(false); // ★ while the POST is running
  const [erreurServeur, setErreurServeur] = useState(""); // ★ business error from the backend

  const formRef = useRef(null);

  // ---------- 3) DERIVED DATA ----------
  // ★ "?? []" : while loading, donnees is null → use empty lists
  const projets = donnees?.projets ?? [];
  const listeNiveaux = donnees?.niveaux ?? [];
  const listeCompetences = donnees?.competences ?? []; // ALL the skills (≠ "competences" = checked ones)
  const session = donnees?.session;

  const q = recherche.trim().toLowerCase();
  const projetsFiltres = projets.filter((p) => {
    const okNiveau =
      niveauFiltre === "Tous" || p.niveaux.includes(niveauFiltre);
    const okRecherche =
      q === "" ||
      p.titre.toLowerCase().includes(q) ||
      p.competences.some((c) => c.libelle.toLowerCase().includes(q));
    return okNiveau && okRecherche;
  });

  const projetChoisi = projets.find((p) => p.id === selectedId);

  // ---------- 4) HANDLERS ----------
  function choisirProjet(id) {
    setSelectedId(id);
    setEnvoye(false);
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    formRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  }

  function toggleCompetence(libelle) {
    setCompetences((prev) =>
      prev.includes(libelle)
        ? prev.filter((c) => c !== libelle)
        : [...prev, libelle],
    );
  }

  // Client validation = COMFORT (instant feedback). The backend checks everything again.
  function validate() {
    const e = {};
    if (!projetChoisi) e.projet = "Choisissez un projet dans le catalogue.";
    if (nom.trim() === "") e.nom = "Le nom est obligatoire.";
    if (!/^\S+@\S+\.\S+$/.test(email)) e.email = "Entrez un email valide.";
    if (niveau === "") {
      e.niveau = "Choisissez votre niveau d'études.";
    } else if (projetChoisi && !projetChoisi.niveaux.includes(niveau)) {
      e.niveau = `Ce projet est ouvert aux niveaux : ${projetChoisi.niveaux.join(", ")}.`;
    }
    if (competences.length === 0)
      e.competences = "Cochez au moins une compétence.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  // ★ async: we WAIT for the server's answer
  async function handleSubmit(event) {
    event.preventDefault();
    setErreurServeur("");
    if (!validate()) return;

    setEnvoiEnCours(true);
    try {
      // Same shape as the backend's CandidatureRequest
      await soumettreCandidature({
        nomCandidate: nom.trim(),
        email: email.trim(),
        projetId: projetChoisi.id,
        niveau,
        competences,
      });

      // Success: only if the server said OK (201)
      setEnvoye(true);
      setNom("");
      setEmail("");
      setNiveau("");
      setCompetences([]);
      setErrors({});
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.champs).length > 0) {
        // Validation errors (@Valid) → under each field
        const erreursChamps = {};
        for (const [champ, message] of Object.entries(e.champs)) {
          erreursChamps[CHAMPS_SERVEUR[champ] ?? champ] = message;
        }
        setErrors(erreursChamps);
      } else {
        // Business rule (RegleMetierException) or server unreachable → one message
        setErreurServeur(e.message);
      }
    } finally {
      setEnvoiEnCours(false); // in ALL cases, success or error
    }
  }

  // ---------- 5) LOADING / ERROR SCREENS ★ ----------
  // (after ALL the hooks above: rules of hooks)
  if (chargement) {
    return (
      <p className="page-state" role="status">
        Chargement du catalogue…
      </p>
    );
  }

  if (erreur) {
    return (
      <div className="page-state" role="alert">
        <p className="alert-error">{erreur}</p>
        <Button variant="secondary" icon={RefreshCw} onClick={recharger}>
          Réessayer
        </Button>
      </div>
    );
  }

  // ---------- 6) DISPLAY (same as before, with session/listeNiveaux/listeCompetences) ----------
  return (
    <div>
      <header className="public-header">
        <div className="public-header-inner">
          <div className="sidebar-brand">
            <span className="sidebar-logo">
              <Code2 size={20} aria-hidden="true" />
            </span>
            DevTec · Stages
          </div>
          <Link to="/login" className="btn btn-secondary">
            Espace employés
          </Link>
        </div>
      </header>

      <section className="catalogue-hero">
        <div className="catalogue-container">
          <div>
            <p className="login-eyebrow">
              Session {session.mois === 1 ? "janvier" : "juin"} {session.annee}
            </p>
            <h1>Catalogue des stages DevTec</h1>
            <p>
              Choisissez un projet adapté à votre niveau d'études et à vos
              compétences, puis déposez votre candidature avant la date limite.
            </p>
          </div>
          <div className="deadline-box">
            <span>Date limite de candidature</span>
            <strong>{formatDate(session.dateLimite)}</strong>
          </div>
        </div>
      </section>

      <main className="catalogue-container content">
        {/* ===== CATALOGUE ===== */}
        <section aria-labelledby="titre-projets">
          <div className="section-head">
            <h2 id="titre-projets">
              Projets proposés ({projetsFiltres.length})
            </h2>
            <div className="filters">
              <label htmlFor="filtre-niveau" className="sr-only">
                Filtrer par niveau
              </label>
              <select
                id="filtre-niveau"
                className="input"
                value={niveauFiltre}
                onChange={(e) => setNiveauFiltre(e.target.value)}
              >
                <option value="Tous">Tous les niveaux</option>
                {listeNiveaux.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
              <label htmlFor="filtre-recherche" className="sr-only">
                Rechercher
              </label>
              <input
                id="filtre-recherche"
                className="input"
                type="search"
                placeholder="Titre ou compétence…"
                value={recherche}
                onChange={(e) => setRecherche(e.target.value)}
              />
            </div>
          </div>

          {projetsFiltres.length > 0 ? (
            <div className="project-grid">
              {projetsFiltres.map((p) => (
                <ProjectCard
                  key={p.id}
                  projet={p}
                  selected={p.id === selectedId}
                  onSelect={() => choisirProjet(p.id)}
                />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <Search size={24} aria-hidden="true" />
              <p>Aucun projet ne correspond à votre recherche.</p>
            </div>
          )}
        </section>

        {/* ===== APPLICATION FORM ===== */}
        <section
          className="apply-zone"
          ref={formRef}
          aria-labelledby="titre-form"
        >
          {!session.ouverte ? ( // ★ estOuverte() computed by the backend
            <div className="card apply-form">
              <h2 id="titre-form">Candidatures closes</h2>
              <p>
                La date limite du {formatDate(session.dateLimite)} est dépassée.
              </p>
            </div>
          ) : envoye ? (
            <div className="success-box apply-form" role="status">
              <CheckCircle2 size={32} aria-hidden="true" />
              <h2 id="titre-form">Candidature envoyée</h2>
              <p>
                Vous recevrez un email après la date limite si votre candidature
                est retenue.
              </p>
              <Button variant="secondary" onClick={() => setEnvoye(false)}>
                Déposer une autre candidature
              </Button>
            </div>
          ) : (
            <form
              className="card apply-form"
              onSubmit={handleSubmit}
              noValidate
            >
              <div>
                <h2 id="titre-form">Soumettre ma candidature</h2>
                <p
                  style={{
                    margin: "4px 0 0",
                    color: "var(--color-text-muted)",
                  }}
                >
                  Projet choisi :{" "}
                  <strong style={{ color: "var(--color-foreground)" }}>
                    {projetChoisi ? projetChoisi.titre : "aucun"}
                  </strong>
                </p>
                {errors.projet && (
                  <p className="field-error" role="alert">
                    {errors.projet}
                  </p>
                )}
              </div>

              <div className="form-grid">
                <Field label="Nom et prénom" id="nom" error={errors.nom}>
                  <input
                    id="nom"
                    className="input"
                    type="text"
                    autoComplete="name"
                    value={nom}
                    onChange={(e) => setNom(e.target.value)}
                    aria-invalid={errors.nom ? "true" : "false"}
                  />
                </Field>
                <Field label="Email" id="email" error={errors.email}>
                  <input
                    id="email"
                    className="input"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    aria-invalid={errors.email ? "true" : "false"}
                  />
                </Field>
              </div>

              <fieldset className="group">
                <legend>Niveau d'études</legend>
                <div className="choices">
                  {listeNiveaux.map((n) => (
                    <label key={n} className="choice">
                      <input
                        type="radio"
                        name="niveau"
                        value={n}
                        checked={niveau === n}
                        onChange={() => setNiveau(n)}
                      />
                      {n}
                    </label>
                  ))}
                </div>
                {errors.niveau && (
                  <span className="field-error" role="alert">
                    {errors.niveau}
                  </span>
                )}
              </fieldset>

              <fieldset className="group">
                <legend>Mes compétences</legend>
                <span className="field-hint">
                  Elles servent au tri automatique des candidatures.
                </span>
                <div className="choices">
                  {listeCompetences.map((c) => (
                    <label key={c} className="choice">
                      <input
                        type="checkbox"
                        checked={competences.includes(c)}
                        onChange={() => toggleCompetence(c)}
                      />
                      {c}
                    </label>
                  ))}
                </div>
                {errors.competences && (
                  <span className="field-error" role="alert">
                    {errors.competences}
                  </span>
                )}
              </fieldset>

              {/* ★ Business error from the backend (e.g. deadline passed, level refused) */}
              {erreurServeur && (
                <div className="alert-error" role="alert">
                  {erreurServeur}
                </div>
              )}

              <div className="form-actions">
                <Button type="submit" icon={Send} disabled={envoiEnCours}>
                  {envoiEnCours ? "Envoi…" : "Envoyer ma candidature"}
                </Button>
              </div>
            </form>
          )}

          <aside className="card side-panel">
            <h3>Comment ça marche ?</h3>
            <ol>
              <li>
                Vous déposez votre candidature avant le{" "}
                {formatDate(session.dateLimite)}.
              </li>
              <li>
                Les candidatures sont triées selon le niveau d'études et les
                compétences requises.
              </li>
              <li>Les candidats retenus reçoivent un email d'acceptation.</li>
              <li>
                La convention de stage est signée le premier jour du stage.
              </li>
            </ol>
          </aside>
        </section>
      </main>
    </div>
  );
}
