import './Loader.css';

export default function Loader({ fullPage = false, label = 'Loading…' }) {
  return (
    <div className={`loader-wrap ${fullPage ? 'full' : ''}`} role="status" aria-live="polite">
      <span className="loader-ring" />
      <span className="loader-label">{label}</span>
    </div>
  );
}
