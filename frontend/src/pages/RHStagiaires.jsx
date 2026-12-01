// RHStagiaires.jsx — use case "gérer stagiaires" (actor: Service RH)
// ★ NEW REQUIREMENT: the SYSTEM accepts or refuses the applications.
//   The RH launches the selection (after the deadline), sees the result, and sends the emails.
import { useState } from 'react';
import { Mail, X, Info, CheckCircle2, XCircle, RefreshCw, PlayCircle, Lock } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import Button from '../components/Button';
import Badge from '../components/Badge';
import ConfirmDialog from '../components/ConfirmDialog';
import { formatDate } from '../data/projets';
import { chargerStagiaires, lancerSelection, envoyerEmails } from '../api/rhApi';
import { useChargement } from '../hooks/useChargement';
import './rh.css';

// The 4 filter tabs: value → label
const ONGLETS = [
  { value: 'TOUS', label: 'Toutes' },
  { value: 'EN_ATTENTE', label: 'En attente' },
  { value: 'ACCEPTEE', label: 'Acceptées' },
  { value: 'REFUSEE', label: 'Refusées' },
];

// "2026-10-14T10:00:00" → "14 octobre 2026 à 10:00"
// (the TIME matters: it breaks ties between equal scores)
function formatDateHeure(iso) {
  return new Date(iso).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' });
}

// WHY was this candidate refused? Same order as the rule in SelectionService
function raisonRefus(candidature, projet) {
  if (!candidature.niveauOk) {
    return "Niveau d'études non accepté par le projet.";
  }
  if (projet && candidature.score < projet.scoreMinimum) {
    return `Score inférieur au minimum du projet (${candidature.score} % < ${projet.scoreMinimum} %).`;
  }
  return 'Toutes les places ont été attribuées à des candidatures mieux classées (score plus élevé, ou même score déposé plus tôt).';
}

export default function RHStagiaires() {
  // ---------- 1) DATA FROM THE API ----------
  const { donnees, chargement, erreur, recharger } = useChargement(chargerStagiaires);

  // ---------- 2) STATE ----------
  const [statutFiltre, setStatutFiltre] = useState('TOUS');
  const [projetFiltre, setProjetFiltre] = useState('tous');
  const [selectedId, setSelectedId] = useState(null);
  const [message, setMessage] = useState(null);                 // { type: 'success' | 'error', texte }
  const [actionEnCours, setActionEnCours] = useState(false);    // disables the buttons during a request
  const [confirmation, setConfirmation] = useState(false);      // ★ confirmation dialog of the selection
  const [resultatSelection, setResultatSelection] = useState(null); // ★ the summary per project

  // ---------- 3) DERIVED DATA ----------
  const candidatures = donnees?.candidatures ?? [];
  const projets = donnees?.projets ?? [];
  const session = donnees?.session;

  // The backend ALREADY ranked them → filtering keeps the official order
  const lignes = candidatures
    .filter((c) => statutFiltre === 'TOUS' || c.statut === statutFiltre)
    .filter((c) => projetFiltre === 'tous' || c.projetId === Number(projetFiltre));

  function compter(statut) {
    return statut === 'TOUS'
      ? candidatures.length
      : candidatures.filter((c) => c.statut === statut).length;
  }

  const nbEnAttente = compter('EN_ATTENTE');
  // ★ Done = there are applications, and none is still waiting
  const selectionEffectuee = candidatures.length > 0 && nbEnAttente === 0;
  // ★ The button is enabled only AFTER the deadline, and only if something is still waiting
  const peutLancer = session ? !session.ouverte && nbEnAttente > 0 : false;

  const emailsAEnvoyer = candidatures.filter((c) => c.statut === 'ACCEPTEE' && !c.emailEnvoye).length;

  const selection = candidatures.find((c) => c.id === selectedId);
  const projetSelection = selection ? projets.find((p) => p.id === selection.projetId) : null;

  // ★ Rank of the selected candidate IN HIS PROJECT (position in the backend's ranking)
  const rangDansProjet = selection
    ? candidatures
        .filter((c) => c.projetId === selection.projetId)
        .findIndex((c) => c.id === selection.id) + 1
    : null;

  // ---------- 4) HANDLERS ----------

  // ★ Launch the automatic selection (after the RH confirmed it)
  async function executerSelection() {
    setConfirmation(false);
    setActionEnCours(true);
    setMessage(null);
    try {
      const resultat = await lancerSelection(); // the SYSTEM decides, on the server
      setResultatSelection(resultat);

      // Totals for the message: reduce = add up a value over the whole array
      const nbAcceptes = resultat.reduce((somme, r) => somme + r.acceptes.length, 0);
      const nbRefuses = resultat.reduce((somme, r) => somme + r.nbRefuses, 0);
      setMessage({
        type: 'success',
        texte: `Sélection effectuée : ${nbAcceptes} candidature(s) acceptée(s), ${nbRefuses} refusée(s).`,
      });

      // Many statuses changed on the server → fetch the truth (no loading flash)
      recharger({ silencieux: true });
    } catch (e) {
      // e.g. "La sélection ne peut être lancée qu'après la date limite..."
      setMessage({ type: 'error', texte: e.message });
    } finally {
      setActionEnCours(false);
    }
  }

  // ★ Real emails through Gmail
  async function envoyer() {
    setActionEnCours(true);
    setMessage(null);
    try {
      const resultat = await envoyerEmails(); // { envoyes, echecs }

      if (resultat.echecs.length === 0) {
        setMessage({ type: 'success', texte: `${resultat.envoyes} email(s) d'acceptation envoyé(s).` });
      } else {
        setMessage({
          type: 'error',
          texte: `${resultat.envoyes} email(s) envoyé(s). Échec pour : ${resultat.echecs.join(', ')}. Réessayez plus tard.`,
        });
      }

      // The server set emailEnvoye = true ONLY for the successful sends → fetch them
      recharger({ silencieux: true });
    } catch (e) {
      setMessage({ type: 'error', texte: e.message });
    } finally {
      setActionEnCours(false);
    }
  }

  // ---------- 5) LOADING / ERROR ----------
  if (chargement) {
    return <p className="page-state" role="status">Chargement des candidatures…</p>;
  }
  if (erreur) {
    return (
      <div className="page-state" role="alert">
        <p className="alert-error">{erreur}</p>
        <Button variant="secondary" icon={RefreshCw} onClick={() => recharger()}>Réessayer</Button>
      </div>
    );
  }

  // ---------- 6) DISPLAY ----------
  return (
    <>
      <PageHeader
        title="Gérer les stagiaires"
        subtitle={`Session ${session.mois === 1 ? 'janvier' : 'juin'} ${session.annee} · date limite : ${formatDate(session.dateLimite)}`}
        actions={
          <>
            <Button icon={PlayCircle} onClick={() => setConfirmation(true)}
              disabled={!peutLancer || actionEnCours}>
              Lancer la sélection
            </Button>
            <Button variant="secondary" icon={Mail} onClick={envoyer}
              disabled={emailsAEnvoyer === 0 || actionEnCours}>
              Envoyer les emails d'acceptation ({emailsAEnvoyer})
            </Button>
          </>
        }
      />

      {/* ★ Where are we in the process? One note, depending on the situation */}
      {session.ouverte ? (
        <div className="note" role="note">
          <Lock size={18} aria-hidden="true" />
          <span>
            Les candidatures sont ouvertes jusqu'au {formatDate(session.dateLimite)}.
            La sélection automatique sera disponible après cette date.
          </span>
        </div>
      ) : selectionEffectuee ? (
        <div className="note" role="note">
          <CheckCircle2 size={18} aria-hidden="true" />
          <span>
            Sélection effectuée : les résultats sont définitifs. Envoyez les emails d'acceptation,
            puis générez les conventions.
          </span>
        </div>
      ) : (
        <div className="note" role="note">
          <Info size={18} aria-hidden="true" />
          <span>
            La date limite est passée. Lancez la sélection : pour chaque projet, le système retient
            les meilleurs scores atteignant le score minimum, dans la limite des places.
            À score égal, la candidature la plus ancienne passe en premier.
          </span>
        </div>
      )}

      {message && (
        <div className={message.type === 'success' ? 'alert-success' : 'alert-error'}
          role={message.type === 'success' ? 'status' : 'alert'}
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-4)' }}>
          {message.texte}
          <button type="button" className="icon-btn" aria-label="Fermer le message" onClick={() => setMessage(null)}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      )}

      {/* ★ Result of the selection, per project (shown right after launching it) */}
      {resultatSelection && (
        <section className="table-card" aria-labelledby="titre-resultat" style={{ marginBottom: 'var(--space-6)' }}>
          <div className="toolbar" style={{ justifyContent: 'space-between' }}>
            <h2 id="titre-resultat" style={{ fontSize: 18 }}>Résultat de la sélection</h2>
            <button type="button" className="icon-btn" aria-label="Fermer le résultat"
              onClick={() => setResultatSelection(null)}>
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <div className="table-scroll">
            <table className="table" style={{ minWidth: 720 }}>
              <thead>
                <tr>
                  <th scope="col">Projet</th>
                  <th scope="col">Places</th>
                  <th scope="col">Score min.</th>
                  <th scope="col">Acceptés</th>
                  <th scope="col">Refusés</th>
                </tr>
              </thead>
              <tbody>
                {resultatSelection.map((r) => (
                  <tr key={r.projetId}>
                    <td style={{ fontWeight: 600 }}>{r.titre}</td>
                    {/* "1 / 2" → a place can stay empty if nobody reaches the minimum */}
                    <td>{r.acceptes.length} / {r.nombrePlaces}</td>
                    <td>{r.scoreMinimum} %</td>
                    <td>{r.acceptes.length > 0 ? r.acceptes.join(', ') : <span className="text-muted">Aucun</span>}</td>
                    <td>{r.nbRefuses}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <div className="split">
        {/* ===== TABLE (no more Accept / Refuse buttons) ===== */}
        <section className="table-card split-main" aria-label="Candidatures classées">
          <div className="toolbar">
            <div className="filter-tabs" role="group" aria-label="Filtrer par statut">
              {ONGLETS.map((o) => (
                <button key={o.value} type="button" className="filter-tab"
                  aria-pressed={statutFiltre === o.value}
                  onClick={() => setStatutFiltre(o.value)}>
                  {o.label}
                  <span className="count">{compter(o.value)}</span>
                </button>
              ))}
            </div>

            <label htmlFor="filtre-projet" className="sr-only">Filtrer par projet</label>
            <select id="filtre-projet" className="input" value={projetFiltre}
              onChange={(e) => setProjetFiltre(e.target.value)}>
              <option value="tous">Tous les projets</option>
              {projets.map((p) => <option key={p.id} value={p.id}>{p.titre}</option>)}
            </select>
          </div>

          <div className="table-scroll">
            <table className="table" style={{ minWidth: 760 }}>
              <thead>
                <tr>
                  <th scope="col">Rang</th>
                  <th scope="col">Candidat</th>
                  <th scope="col">Projet</th>
                  <th scope="col">Niveau</th>
                  <th scope="col">Score</th>
                  <th scope="col">Statut</th>
                </tr>
              </thead>
              <tbody>
                {lignes.map((l, index) => (
                  <tr key={l.id} className={l.id === selectedId ? 'is-selected' : ''}>
                    <td className="rank">#{index + 1}</td>
                    <td>
                      <button type="button" className="link-btn" onClick={() => setSelectedId(l.id)}>
                        {l.nomCandidate}
                      </button>
                      <div className="text-muted small">{l.email}</div>
                    </td>
                    <td>{l.projetTitre}</td>
                    <td>
                      {l.niveau}
                      {!l.niveauOk && <div className="small" style={{ color: 'var(--color-danger)' }}>Non accepté</div>}
                    </td>
                    <td>
                      <div className="score">
                        <div className="score-bar" aria-hidden="true">
                          <div className={`score-fill ${l.score < 50 ? 'low' : ''}`} style={{ width: `${l.score}%` }} />
                        </div>
                        <strong>{l.score}%</strong>
                      </div>
                    </td>
                    <td>
                      <Badge status={l.statut} />
                      {l.statut === 'ACCEPTEE' && (
                        <div className="text-muted small">{l.emailEnvoye ? 'Email envoyé' : 'Email à envoyer'}</div>
                      )}
                    </td>
                  </tr>
                ))}
                {lignes.length === 0 && (
                  <tr><td colSpan={6} className="table-empty">Aucune candidature pour ces filtres.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* ===== DETAILS PANEL: the score + WHY the system decided ===== */}
        {selection && (
          <aside className="card panel split-side" aria-label="Détails de la candidature">
            <div className="panel-head">
              <h2>{selection.nomCandidate}</h2>
              <button type="button" className="icon-btn" aria-label="Fermer les détails" onClick={() => setSelectedId(null)}>
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <dl className="detail-list">
              <dt>Email</dt><dd>{selection.email}</dd>
              {/* ★ date AND time: decides ties between equal scores */}
              <dt>Déposée le</dt><dd>{formatDateHeure(selection.dateCandidature)}</dd>
              <dt>Projet</dt><dd>{selection.projetTitre}</dd>
              <dt>Niveau</dt>
              <dd>
                {selection.niveau}{' '}
                {selection.niveauOk ? '(accepté)' : `(projet : ${projetSelection?.niveaux.join(', ') ?? '?'})`}
              </dd>
              {/* ★ The project's selection rule */}
              {projetSelection && (
                <>
                  <dt>Règle du projet</dt>
                  <dd>{projetSelection.nombrePlaces} place(s) · score minimum {projetSelection.scoreMinimum} %</dd>
                </>
              )}
              {/* ★ Position in the official ranking of his project */}
              <dt>Rang dans le projet</dt><dd>#{rangDansProjet}</dd>
              <dt>Statut</dt><dd><Badge status={selection.statut} /></dd>
            </dl>

            <div className="form-section">
              <h3>Calcul du score</h3>
              <ul className="check-list">
                {selection.details.map((d) => (
                  <li key={d.libelle} className={d.possedee ? 'ok' : 'missing'}>
                    {d.possedee ? <CheckCircle2 size={18} aria-hidden="true" /> : <XCircle size={18} aria-hidden="true" />}
                    {d.libelle} — {d.possedee ? 'possédée' : 'manquante'}
                    <span className="poids">poids {d.poids}</span>
                  </li>
                ))}
              </ul>
              <p style={{ margin: 0 }}>
                {selection.niveauOk
                  ? <>{selection.obtenu} / {selection.total} points → <strong>{selection.score}%</strong></>
                  : <>Niveau non accepté → <strong>0%</strong></>}
              </p>
            </div>

            {/* ★ The system's decision, explained */}
            {selection.statut !== 'EN_ATTENTE' && (
              <div className="form-section">
                <h3>Décision du système</h3>
                {selection.statut === 'ACCEPTEE' ? (
                  <p className="alert-success" style={{ margin: 0 }}>
                    Retenu(e) : classé(e) #{rangDansProjet} pour {projetSelection?.nombrePlaces ?? '?'} place(s),
                    score au-dessus du minimum.
                  </p>
                ) : (
                  <p className="alert-error" style={{ margin: 0 }}>
                    Refusé(e) : {raisonRefus(selection, projetSelection)}
                  </p>
                )}
              </div>
            )}
          </aside>
        )}
      </div>

      {/* ★ The selection is FINAL → the RH must confirm it */}
      <ConfirmDialog
        open={confirmation}
        title="Lancer la sélection automatique ?"
        message={`Le système va accepter ou refuser les ${nbEnAttente} candidature(s) en attente, selon les places et le score minimum de chaque projet. Ce résultat est définitif.`}
        confirmLabel="Lancer la sélection"
        variant="primary"
        icon={PlayCircle}
        onConfirm={executerSelection}
        onCancel={() => setConfirmation(false)}
      />
    </>
  );
}