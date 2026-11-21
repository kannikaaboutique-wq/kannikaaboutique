import { useEffect, useState } from 'react';
import api from '../../api/api';

// Loads a protected image (needs the login token, so a plain <img src> would not work) and shows it.
export default function SecureImage({ endpoint, alt = '', className = '', onClick }) {
  const [src, setSrc] = useState('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    let url = '';
    setSrc(''); setFailed(false);
    api.get(endpoint, { responseType: 'blob', timeout: 30000 })
      .then((r) => { if (alive) { url = URL.createObjectURL(r.data); setSrc(url); } })
      .catch(() => alive && setFailed(true));
    return () => { alive = false; if (url) URL.revokeObjectURL(url); };
  }, [endpoint]);

  if (failed) return <div className={`secure-img-fallback ${className}`}>Image unavailable</div>;
  if (!src) return <div className={`secure-img-fallback ${className}`}>Loading…</div>;
  return <img src={src} alt={alt} className={className} onClick={onClick} />;
}
