// RHStagiaires.jsx — use case "gérer stagiaires" (actor: Service RH)
// ★ Applications + /score now come from the Spring Boot API
import { useState } from "react";
import {
  Mail,
  Check,
  X,
  Info,
  CheckCircle2,
  XCircle,
  RefreshCw,
} from "lucide-react";
import PageHeader from "../components/PageHeader";
import Button from "../components/Button";
import Badge from "../components/Badge";
import { formatDate } from "../data/projets";
import { chargerStagiaires, changerStatut, envoyerEmails } from "../api/rhApi"; // ★
import { useChargement } from "../hooks/useChargement"; // ★
import "./rh.css";

const ONGLETS = [
  { value: "TOUS", label: "Toutes" },
  { value: "EN_ATTENTE", label: "En attente" },
  { value: "ACCEPTEE", label: "Acceptées" },
  { value: "REFUSEE", label: "Refusées" },
];

export default function RHStagiaires() {
  // ---------- 1) DATA FROM THE API ★ ----------
  const { donnees, setDonnees, chargement, erreur, recharger } =
    useChargement(chargerStagiaires);

  // ---------- 2) STATE ----------
  const [statutFiltre, setStatutFiltre] = useState("TOUS");
  const [projetFiltre, setProjetFiltre] = useState("tous");
  const [selectedId, setSelectedId] = useState(null);
  const [message, setMessage] = useState(null); // ★ { type: 'success' | 'error', texte }
  const [actionEnCours, setActionEnCours] = useState(false); // ★ disables the buttons during a request

  // ---------- 3) DERIVED DATA ----------
  const candidatures = donnees?.candidatures ?? [];
  const projets = donnees?.projets ?? [];
  const session = donnees?.session;

  // ★ The backend ALREADY sorted by score (highest first) → filter keeps that order
  const lignes = candidatures
    .filter((c) => statutFiltre === "TOUS" || c.statut === statutFiltre)
    .filter(
      (c) => projetFiltre === "tous" || c.projetId === Number(projetFiltre),
    );

  function compter(statut) {
    return statut === "TOUS"
      ? candidatures.length
      : candidatures.filter((c) => c.statut === statut).length;
  }

  const emailsAEnvoyer = candidatures.filter(
    (c) => c.statut === "ACCEPTEE" && !c.emailEnvoye,
  ).length;

  const selection = candidatures.find((c) => c.id === selectedId);
  // The project of the selected application (to show its accepted levels)
  const projetSelection = selection
    ? projets.find((p) => p.id === selection.projetId)
    : null;

  // ---------- 4) HANDLERS ★ ----------

  async function modifierStatut(id, statut) {
    setActionEnCours(true);
    setMessage(null);
    try {
      // The backend checks the rules and returns the UPDATED application (with its score)
      const misAJour = await changerStatut(id, statut);

      // Replace ONLY this row in the list, with what the server returned.
      // Functional update: "prev" = the latest donnees (never a stale copy)
      setDonnees((prev) => ({
        ...prev,
        candidatures: prev.candidatures.map((c) =>
          c.id === id ? misAJour : c,
        ),
      }));
      setMessage({
        type: "success",
        texte: `${misAJour.nomCandidate} : candidature ${statut === "ACCEPTEE" ? "acceptée" : "refusée"}.`,
      });
    } catch (e) {
      // e.g. "Cette candidature a déjà une convention : annulez la convention avant de la refuser."
      setMessage({ type: "error", texte: e.message });
    } finally {
      setActionEnCours(false);
    }
  }

  async function envoyer() {
    setActionEnCours(true);
    setMessage(null);
    try {
      const resultat = await envoyerEmails(); // { envoyes: 2 }
      // Mark the accepted applications as "email sent" locally (same thing the backend just did)
      setDonnees((prev) => ({
        ...prev,
        candidatures: prev.candidatures.map((c) =>
          c.statut === "ACCEPTEE" ? { ...c, emailEnvoye: true } : c,
        ),
      }));
      setMessage({
        type: "success",
        texte: `${resultat.envoyes} email(s) d'acceptation envoyé(s).`,
      });
    } catch (e) {
      setMessage({ type: "error", texte: e.message });
    } finally {
      setActionEnCours(false);
    }
  }

  // ---------- 5) LOADING / ERROR ★ ----------
  if (chargement) {
    return (
      <p className="page-state" role="status">
        Chargement des candidatures…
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

  // ---------- 6) DISPLAY ----------
  return (
    <>
      <PageHeader
        title="Gérer les stagiaires"
        subtitle={`Session ${session.mois === 1 ? "janvier" : "juin"} ${session.annee} · date limite : ${formatDate(session.dateLimite)}`}
        actions={
          <Button
            icon={Mail}
            onClick={envoyer}
            disabled={emailsAEnvoyer === 0 || actionEnCours}
          >
            Envoyer les emails d'acceptation ({emailsAEnvoyer})
          </Button>
        }
      />

      <div className="note" role="note">
        <Info size={18} aria-hidden="true" />
        <span>
          Tri automatique : le score (calculé par le serveur) compare les
          compétences du candidat aux compétences pondérées du projet. Un niveau
          d'études non accepté donne 0.
          {session.ouverte &&
            " Les candidatures sont encore ouvertes : le classement peut changer."}
        </span>
      </div>

      {/* ★ Success OR error message */}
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
        {/* ===== TABLE ===== */}
        <section
          className="table-card split-main"
          aria-label="Candidatures classées par score"
        >
          <div className="toolbar">
            <div
              className="filter-tabs"
              role="group"
              aria-label="Filtrer par statut"
            >
              {ONGLETS.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  className="filter-tab"
                  aria-pressed={statutFiltre === o.value}
                  onClick={() => setStatutFiltre(o.value)}
                >
                  {o.label}
                  <span className="count">{compter(o.value)}</span>
                </button>
              ))}
            </div>

            <label htmlFor="filtre-projet" className="sr-only">
              Filtrer par projet
            </label>
            <select
              id="filtre-projet"
              className="input"
              value={projetFiltre}
              onChange={(e) => setProjetFiltre(e.target.value)}
            >
              <option value="tous">Tous les projets</option>
              {projets.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.titre}
                </option>
              ))}
            </select>
          </div>

          <div className="table-scroll">
            <table className="table" style={{ minWidth: 860 }}>
              <thead>
                <tr>
                  <th scope="col">Rang</th>
                  <th scope="col">Candidat</th>
                  <th scope="col">Projet</th>
                  <th scope="col">Niveau</th>
                  <th scope="col">Score</th>
                  <th scope="col">Statut</th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {lignes.map((l, index) => (
                  <tr
                    key={l.id}
                    className={l.id === selectedId ? "is-selected" : ""}
                  >
                    <td className="rank">#{index + 1}</td>
                    <td>
                      <button
                        type="button"
                        className="link-btn"
                        onClick={() => setSelectedId(l.id)}
                      >
                        {l.nomCandidate}
                      </button>
                      <div className="text-muted small">{l.email}</div>
                    </td>
                    <td>{l.projetTitre}</td>
                    {/* ★ flat field of the DTO */}
                    <td>
                      {l.niveau}
                      {!l.niveauOk && (
                        <div
                          className="small"
                          style={{ color: "var(--color-danger)" }}
                        >
                          Non accepté
                        </div>
                      )}
                    </td>
                    <td>
                      <div className="score">
                        <div className="score-bar" aria-hidden="true">
                          <div
                            className={`score-fill ${l.score < 50 ? "low" : ""}`}
                            style={{ width: `${l.score}%` }}
                          />
                        </div>
                        <strong>{l.score}%</strong>
                      </div>
                    </td>
                    <td>
                      <Badge status={l.statut} />
                      {l.statut === "ACCEPTEE" && (
                        <div className="text-muted small">
                          {l.emailEnvoye ? "Email envoyé" : "Email à envoyer"}
                        </div>
                      )}
                    </td>
                    <td>
                      <div className="cell-actions">
                        <Button
                          variant="secondary"
                          size="sm"
                          icon={Check}
                          aria-label={`Accepter ${l.nomCandidate}`}
                          disabled={l.statut === "ACCEPTEE" || actionEnCours}
                          onClick={() => modifierStatut(l.id, "ACCEPTEE")}
                        >
                          Accepter
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          icon={X}
                          aria-label={`Refuser ${l.nomCandidate}`}
                          disabled={l.statut === "REFUSEE" || actionEnCours}
                          onClick={() => modifierStatut(l.id, "REFUSEE")}
                        >
                          Refuser
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {lignes.length === 0 && (
                  <tr>
                    <td colSpan={7} className="table-empty">
                      Aucune candidature pour ces filtres.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* ===== DETAILS PANEL ===== */}
        {selection && (
          <aside
            className="card panel split-side"
            aria-label="Détails de la candidature"
          >
            <div className="panel-head">
              <h2>{selection.nomCandidate}</h2>
              <button
                type="button"
                className="icon-btn"
                aria-label="Fermer les détails"
                onClick={() => setSelectedId(null)}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <dl className="detail-list">
              <dt>Email</dt>
              <dd>{selection.email}</dd>
              <dt>Déposée le</dt>
              <dd>{formatDate(selection.dateCandidature)}</dd>
              <dt>Projet</dt>
              <dd>{selection.projetTitre}</dd>
              <dt>Niveau</dt>
              <dd>
                {selection.niveau}{" "}
                {selection.niveauOk
                  ? "(accepté)"
                  : `(projet : ${projetSelection?.niveaux.join(", ") ?? "?"})`}
              </dd>
              <dt>Statut</dt>
              <dd>
                <Badge status={selection.statut} />
              </dd>
            </dl>

            <div className="form-section">
              <h3>Calcul du score</h3>
              <ul className="check-list">
                {/* ★ "details" calculated by the backend's ScoreCalculator */}
                {selection.details.map((d) => (
                  <li key={d.libelle} className={d.possedee ? "ok" : "missing"}>
                    {d.possedee ? (
                      <CheckCircle2 size={18} aria-hidden="true" />
                    ) : (
                      <XCircle size={18} aria-hidden="true" />
                    )}
                    {d.libelle} — {d.possedee ? "possédée" : "manquante"}
                    <span className="poids">poids {d.poids}</span>
                  </li>
                ))}
              </ul>
              <p style={{ margin: 0 }}>
                {selection.niveauOk ? (
                  <>
                    {selection.obtenu} / {selection.total} points →{" "}
                    <strong>{selection.score}%</strong>
                  </>
                ) : (
                  <>
                    Niveau non accepté → <strong>0%</strong>
                  </>
                )}
              </p>
            </div>

            <div className="panel-actions">
              <Button
                variant="secondary"
                icon={Check}
                disabled={selection.statut === "ACCEPTEE" || actionEnCours}
                onClick={() => modifierStatut(selection.id, "ACCEPTEE")}
              >
                Accepter
              </Button>
              <Button
                variant="danger"
                icon={X}
                disabled={selection.statut === "REFUSEE" || actionEnCours}
                onClick={() => modifierStatut(selection.id, "REFUSEE")}
              >
                Refuser
              </Button>
            </div>
          </aside>
        )}
      </div>
    </>
  );
}
