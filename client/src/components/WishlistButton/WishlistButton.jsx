import { useWishlist } from '../../context/WishlistContext';

export default function WishlistButton({ productId, className = '', withLabel = false }) {
  const { has, toggle } = useWishlist();
  const on = has(productId);
  const click = (e) => { e.preventDefault(); e.stopPropagation(); toggle(productId); }; // card is a link - don't navigate
  return (
    <button type="button" className={`wish-btn ${on ? 'on' : ''} ${className}`} onClick={click}
      aria-pressed={on} aria-label={on ? 'Remove from wishlist' : 'Add to wishlist'}>
      <span aria-hidden="true">{on ? '♥' : '♡'}</span>{withLabel && <span>{on ? 'In wishlist' : 'Add to wishlist'}</span>}
    </button>
  );
}
