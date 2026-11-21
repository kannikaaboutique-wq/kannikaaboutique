import { useEffect, useState, useCallback, useRef } from 'react';
import { getCarouselImages } from '../../api/carouselApi';
import { imageUrl } from '../../utils/imageUrl';
import Loader from '../Loader/Loader';
import './Carousel.css';

const INTERVAL = 3000; 
const SWIPE_THRESHOLD = 50;

export default function Carousel() {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef(null);

  // Fetch images
  useEffect(() => {
    let active = true;
    getCarouselImages()
      .then((data) => active && setImages(data))
      .catch((e) => active && setError(e.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const count = images.length;

  const next = useCallback(() => setIndex((i) => (i + 1) % count), [count]);
  const prev = useCallback(() => setIndex((i) => (i - 1 + count) % count), [count]);

  // Autoplay
  useEffect(() => {
    if (count < 2 || paused) return undefined;
    const t = setInterval(next, INTERVAL);
    return () => clearInterval(t);
  }, [count, paused, next]);

  // Keyboard navigation
  useEffect(() => {
    if (count < 2) return undefined;
    const onKey = (e) => {
      if (e.key === 'ArrowLeft') prev();
      else if (e.key === 'ArrowRight') next();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [count, next, prev]);

  if (loading) return <Loader label="Loading gallery…" />;
  if (error) return <p className="carousel-state">Unable to load the gallery right now.</p>;
  if (!count) return <p className="carousel-state">New collection images coming soon ✨</p>;

  const onTouchStart = (e) => { touchX.current = e.touches[0].clientX; };
  const onTouchEnd = (e) => {
    if (touchX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    if (Math.abs(dx) > SWIPE_THRESHOLD) (dx < 0 ? next : prev)();
    touchX.current = null;
  };

  return (
    <div
      className="carousel-wrapper"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <div className="carousel-track" style={{ transform: `translateX(-${index * 100}%)` }}>
        {images.map((img, i) => (
          <div className="carousel-slide" key={img._id} aria-hidden={i !== index}>
            <img
              src={imageUrl(img.image)}
              alt={`Boutique showcase ${i + 1}`}
              loading={i === 0 ? 'eager' : 'lazy'}
              draggable="false"
            />
          </div>
        ))}
      </div>

      {/* Elegant Center CTA Button (Uncommented & Active) */}
      {/* <div className="carousel-content">
        <button className="browse-btn" onClick={() => window.location.href = '/collections'}>
          Browse Collection
        </button>
      </div> */}

      {count > 1 && (
        <>
          <button className="c-btn c-prev" onClick={prev} aria-label="Previous image">‹</button>
          <button className="c-btn c-next" onClick={next} aria-label="Next image">›</button>
          
          <div className="c-dots">
            {images.map((img, i) => (
              <button
                key={img._id}
                className={i === index ? 'on' : ''}
                onClick={() => setIndex(i)}
                aria-label={`Go to image ${i + 1}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}