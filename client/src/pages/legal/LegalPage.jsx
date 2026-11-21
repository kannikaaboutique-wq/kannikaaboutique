import './Legal.css';

export default function LegalPage({ title, updated, children }) {
  return (
    <div className="container legal">
      <div className="page-hero"><h1>{title}</h1>{updated && <p>Last Updated: {updated}</p>}</div>
      <article className="card legal-card">{children}</article>
    </div>
  );
}
