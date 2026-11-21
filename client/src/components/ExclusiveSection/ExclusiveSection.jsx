import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getExclusiveSection } from '../../api/exclusiveApi';
import { imageUrl } from '../../utils/imageUrl';
import './ExclusiveSection.css';

// Everything (image, heading, text, button, link, on/off) comes from the admin panel via the API.
export default function ExclusiveSection() {
  const [data, setData] = useState(null);

  useEffect(() => {
    getExclusiveSection().then(setData).catch(() => setData(null));
  }, []);

  if (!data?.enabled || !data.image) return null; // hidden when disabled

  const internal = data.redirectUrl?.startsWith('/');
  const button = data.buttonLabel && data.redirectUrl ? (
    internal
      ? <Link to={data.redirectUrl} className="btn btn-primary">{data.buttonLabel}</Link>
      : <a href={data.redirectUrl} className="btn btn-primary" target="_blank" rel="noreferrer noopener">{data.buttonLabel}</a>
  ) : null;

  return (
    <section className="section exclusive">
      <div className="container">
        <div className="section-title"><h2>Exclusive Kannikaa</h2></div>
        <div className="ex-card">
          <div className="ex-img"><img src={imageUrl(data.image)} alt={data.heading || 'Exclusive Kannikaa'} loading="lazy" /></div>
          {(data.heading || data.description || button) && (
            <div className="ex-text">
              {data.heading && <h3>{data.heading}</h3>}
              {data.description && <p>{data.description}</p>}
              {button}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
