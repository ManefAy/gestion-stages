// ConventionDocument.jsx — the printable convention (Annexe 2)
// Receives one ConventionResponse from the API (flat: stagiaire, projetTitre, mentor...)
import { ENTREPRISE, CONDITIONS, SIGNATAIRES } from '../data/conventions';
import { formatDate } from '../data/projets';

export default function ConventionDocument({ convention: c }) {  // "c" = shorter name
  return (
    <article className="convention-doc" aria-label={`Convention ${c.numero}`}>
      <header className="convention-title">
        <h2>Convention de stage</h2>
        <p>N° {c.numero} · établie le {formatDate(c.dateCreation)}</p>
      </header>

      <section>
        <h3>1. Informations générales</h3>
        <p>Entreprise : {ENTREPRISE.nom}, {ENTREPRISE.adresse}</p>
        <p>Stagiaire : {c.stagiaire} ({c.niveau}) — {c.email}</p>
      </section>

      <section>
        <h3>2. Description du stage</h3>
        <p>Projet : {c.projetTitre}</p>
        <p>Du {formatDate(c.dateDebut)} au {formatDate(c.dateFin)}</p>
      </section>

      <section>
        <h3>3. Encadrement</h3>
        <p>Mentor : {c.mentor}</p>
      </section>

      <section>
        <h3>4. Conditions de travail</h3>
        <p>{CONDITIONS.horaires} · {CONDITIONS.lieu}</p>
      </section>

      <section>
        <h3>5. Signatures</h3>
        <div className="signatures">
          {SIGNATAIRES.map((s) => {
            // Bracket notation: c[s.champ] = c["signeMentor"] = c.signeMentor
            const signe = c[s.champ];
            return (
              <div key={s.cle} className={`signature ${signe ? 'signed' : ''}`}>
                <span>{s.label}</span>
                <strong>{signe ? 'Signé' : 'En attente'}</strong>
              </div>
            );
          })}
        </div>
      </section>
    </article>
  );
}