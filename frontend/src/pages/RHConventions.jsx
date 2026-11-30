// RHConventions.jsx — use case "gérer conventions" (actor: Service RH)
// ★ Conventions, numbering and signatures now handled by the Spring Boot API
import { useState } from 'react';
import { FilePlus2, Printer, Trash2, X, Info, RefreshCw } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import Button from '../components/Button';
import Badge from '../components/Badge';
import ConfirmDialog from '../components/ConfirmDialog';
import ConventionDocument from '../components/ConventionDocument';
import { SIGNATAIRES, etatSignatures } from '../data/conventions';
import {
  chargerConventions, genererConventions, basculerSignature, annulerConvention,
} from '../api/rhApi';                                   // ★
import { useChargement } from '../hooks/useChargement';  // ★
import './rh.css';

export default function RHConventions() {
  // ---------- 1) DATA FROM THE API ★ ----------
  const { donnees, setDonnees, chargement, erreur, recharger } = useChargement(chargerConventions);

  // ---------- 2) STATE ----------
  const [selectedId, setSelectedId] = useState(null);
  const [message, setMessage] = useState(null);       // { type, texte }
  const [aSupprimer, setASupprimer] = useState(null);
  const [actionEnCours, setActionEnCours] = useState(false);

  // ---------- 3) DERIVED DATA ----------
  const conventions = donnees?.conventions ?? []; // already sorted by number by the backend
  const aGenerer = donnees?.aGenerer ?? 0;
  const session = donnees?.session;
  const selection = conventions.find((c) => c.id === selectedId);

  // ---------- 4) HANDLERS ★ ----------

  async function generer() {
    setActionEnCours(true);
    setMessage(null);
    try {
      // The BACKEND computes the numbers (02-1-2027, 03-1-2027...) — no more numbering in React
      const creees = await genererConventions();
      setDonnees((prev) => ({
        ...prev,
        conventions: [...prev.conventions, ...creees], // add the new ones at the end (highest numbers)
        aGenerer: 0,                                   // all the waiting applications now have one
      }));
      if (creees.length > 0) {
        setSelectedId(creees[creees.length - 1].id);   // show the last one created
      }
      setMessage({ type: 'success', texte: `${creees.length} convention(s) générée(s).` });
    } catch (e) {
      setMessage({ type: 'error', texte: e.message });
    } finally {
      setActionEnCours(false);
    }
  }

  async function toggleSignature(id, cle) {
    setActionEnCours(true);
    try {
      const maj = await basculerSignature(id, cle); // the updated convention (nbSignatures included)
      setDonnees((prev) => ({
        ...prev,
        conventions: prev.conventions.map((c) => (c.id === id ? maj : c)),
      }));
    } catch (e) {
      setMessage({ type: 'error', texte: e.message });
    } finally {
      setActionEnCours(false);
    }
  }

  async function confirmerSuppression() {
    const conv = aSupprimer;
    setASupprimer(null); // close the dialog right away
    setActionEnCours(true);
    try {
      await annulerConvention(conv.id); // 204 → returns null
      setDonnees((prev) => ({
        ...prev,
        conventions: prev.conventions.filter((c) => c.id !== conv.id),
        aGenerer: prev.aGenerer + 1, // its accepted application is waiting for a convention again
      }));
      setSelectedId(null);
      setMessage({ type: 'success', texte: `Convention ${conv.numero} annulée.` });
    } catch (e) {
      // e.g. "Convention entièrement signée : elle ne peut plus être annulée."
      setMessage({ type: 'error', texte: e.message });
    } finally {
      setActionEnCours(false);
    }
  }

  // ---------- 5) LOADING / ERROR ★ ----------
  if (chargement) {
    return <p className="page-state" role="status">Chargement des conventions…</p>;
  }
  if (erreur) {
    return (
      <div className="page-state" role="alert">
        <p className="alert-error">{erreur}</p>
        <Button variant="secondary" icon={RefreshCw} onClick={recharger}>Réessayer</Button>
      </div>
    );
  }

  // ---------- 6) DISPLAY ----------
  return (
    <>
      <PageHeader
        title="Gérer les conventions"
        subtitle={`Numérotation : numéro séquentiel – mois – année (session ${session.mois}-${session.annee}).`}
        actions={
          <Button icon={FilePlus2} onClick={generer} disabled={aGenerer === 0 || actionEnCours}>
            Générer les conventions ({aGenerer})
          </Button>
        }
      />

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

      <div className="split">
        {/* ===== TABLE ===== */}
        <section className="table-card split-main" aria-label="Liste des conventions">
          <div className="table-scroll">
            <table className="table" style={{ minWidth: 620 }}>
              <thead>
                <tr>
                  <th scope="col">N° convention</th>
                  <th scope="col">Stagiaire</th>
                  <th scope="col">Mentor</th>
                  <th scope="col">Signatures</th>
                </tr>
              </thead>
              <tbody>
                {conventions.map((c) => {
                  const etat = etatSignatures(c.nbSignatures); // ★ count computed by the backend
                  return (
                    <tr key={c.id} className={c.id === selectedId ? 'is-selected' : ''}>
                      <td>
                        <button type="button" className="link-btn" style={{ fontVariantNumeric: 'tabular-nums' }}
                          onClick={() => setSelectedId(c.id)}>
                          {c.numero}
                        </button>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{c.stagiaire}</div>
                        <div className="text-muted small">{c.projetTitre}</div>
                      </td>
                      <td>{c.mentor}</td>
                      <td><Badge tone={etat.tone}>{etat.texte}</Badge></td>
                    </tr>
                  );
                })}
                {conventions.length === 0 && (
                  <tr><td colSpan={4} className="table-empty">Aucune convention pour le moment.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* ===== PREVIEW + SIGNATURES ===== */}
        {selection ? (
          <aside className="card panel split-side" aria-label="Aperçu de la convention">
            <div className="panel-head">
              <h2>Convention {selection.numero}</h2>
              <button type="button" className="icon-btn" aria-label="Fermer l'aperçu" onClick={() => setSelectedId(null)}>
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <ConventionDocument convention={selection} />

            <fieldset className="group">
              <legend>Signatures (premier jour du stage)</legend>
              <div className="choices">
                {SIGNATAIRES.map((s) => (
                  <label key={s.cle} className="choice">
                    <input type="checkbox"
                      checked={selection[s.champ]}          // ★ e.g. selection.signeMentor
                      disabled={actionEnCours}
                      onChange={() => toggleSignature(selection.id, s.cle)} />
                    {s.label}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="note" style={{ margin: 0 }}>
              <Info size={18} aria-hidden="true" />
              <span>Imprimez la convention en deux exemplaires (nombre de copies : 2).</span>
            </div>

            <div className="panel-actions">
              {/* Comfort: disabled when fully signed. The BACKEND refuses it anyway. */}
              <Button variant="danger" icon={Trash2}
                disabled={selection.nbSignatures === 3 || actionEnCours}
                onClick={() => setASupprimer(selection)}>
                Annuler
              </Button>
              <Button variant="secondary" icon={Printer} onClick={() => window.print()}>
                Imprimer
              </Button>
            </div>
          </aside>
        ) : (
          <div className="card split-side empty-panel">
            <p>Sélectionnez une convention pour voir son aperçu.</p>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={aSupprimer !== null}
        title="Annuler cette convention ?"
        message={aSupprimer ? `La convention ${aSupprimer.numero} de ${aSupprimer.stagiaire} sera supprimée.` : ''}
        confirmLabel="Annuler la convention"
        onConfirm={confirmerSuppression}
        onCancel={() => setASupprimer(null)}
      />
    </>
  );
}