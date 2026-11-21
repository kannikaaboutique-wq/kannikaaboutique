import { useEffect, useRef, useState } from 'react';
import { uploadCarouselImage } from '../../api/carouselApi';
import { notifyError, notifySuccess } from '../../utils/toast';
import './ImageUpload.css';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_MB = 5;

// The form has ONE field only: the image file.
export default function ImageUpload({ onUploaded }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!file) { setPreview(''); return undefined; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const reset = () => { setFile(null); if (inputRef.current) inputRef.current.value = ''; };

  const onSelect = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!ALLOWED.includes(f.type)) { notifyError('Only JPG, PNG or WEBP images are allowed'); return reset(); }
    if (f.size > MAX_MB * 1024 * 1024) { notifyError(`Image must be smaller than ${MAX_MB} MB`); return reset(); }
    setFile(f);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!file) return notifyError('Please choose an image first');
    setBusy(true);
    try {
      const item = await uploadCarouselImage(file);
      notifySuccess('Carousel image added');
      reset();
      onUploaded(item);
    } catch (err) {
      notifyError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="upload-card" onSubmit={onSubmit}>
      <label className={`drop ${preview ? 'has-img' : ''}`} htmlFor="carousel-image">
        {preview ? (
          <img src={preview} alt="Preview" />
        ) : (
          <div className="drop-hint">
            <span className="drop-icon">⬆</span>
            <strong>Click to choose an image</strong>
            <small>JPG, PNG or WEBP · max {MAX_MB} MB</small>
          </div>
        )}
      </label>
      <input id="carousel-image" ref={inputRef} type="file" name="image" accept="image/jpeg,image/png,image/webp" onChange={onSelect} hidden />
      <div className="upload-actions">
        <button type="submit" className="btn btn-primary" disabled={!file || busy}>{busy ? 'Uploading…' : 'Upload Image'}</button>
        {file && <button type="button" className="btn btn-outline" onClick={reset} disabled={busy}>Clear</button>}
      </div>
    </form>
  );
}
