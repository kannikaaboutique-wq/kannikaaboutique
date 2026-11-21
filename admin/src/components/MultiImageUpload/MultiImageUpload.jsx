import { useEffect, useMemo, useRef } from 'react';
import { imageUrl } from '../../utils/imageUrl';
import { notifyError } from '../../utils/toast';
import './MultiImageUpload.css';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_MB = 5;

// existing: saved image paths (edit mode) | files: newly chosen File objects | max: 10 total
export default function MultiImageUpload({ existing = [], files, onFilesChange, onRemoveExisting, max = 10 }) {
  const inputRef = useRef(null);
  const total = existing.length + files.length;
  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);

  const onSelect = (e) => {
    const picked = Array.from(e.target.files || []);
    if (inputRef.current) inputRef.current.value = '';
    const valid = [];
    for (const f of picked) {
      if (!ALLOWED.includes(f.type)) { notifyError(`${f.name}: only JPG, PNG or WEBP allowed`); continue; }
      if (f.size > MAX_MB * 1024 * 1024) { notifyError(`${f.name}: larger than ${MAX_MB} MB`); continue; }
      valid.push(f);
    }
    const room = max - total;
    if (valid.length > room) notifyError(`You can add only ${max} images per product`);
    onFilesChange([...files, ...valid.slice(0, Math.max(room, 0))]);
  };

  return (
    <div className="miu">
      <div className="miu-head">
        <strong>Product images</strong>
        <span className={total >= max ? 'full' : ''}>{total} / {max}</span>
      </div>
      <div className="miu-grid">
        {existing.map((src, i) => (
          <div className="miu-item" key={src}>
            <img src={imageUrl(src)} alt={`Saved ${i + 1}`} />
            {i === 0 && <em>Cover</em>}
            <button type="button" onClick={() => onRemoveExisting(src)} aria-label="Remove image">×</button>
          </div>
        ))}
        {previews.map((src, i) => (
          <div className="miu-item new" key={src}>
            <img src={src} alt={`New ${i + 1}`} />
            {existing.length === 0 && i === 0 && <em>Cover</em>}
            <button type="button" onClick={() => onFilesChange(files.filter((_, idx) => idx !== i))} aria-label="Remove image">×</button>
          </div>
        ))}
        {total < max && (
          <label className="miu-add" htmlFor="product-images">
            <span>＋</span><small>Add images</small>
          </label>
        )}
      </div>
      <input id="product-images" ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={onSelect} />
      <p className="miu-note">JPG, PNG or WEBP · max {MAX_MB} MB each · first image is the cover</p>
    </div>
  );
}
