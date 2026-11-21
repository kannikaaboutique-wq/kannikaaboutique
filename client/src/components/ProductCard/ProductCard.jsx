import { Link } from 'react-router-dom';
import { imageUrl } from '../../utils/imageUrl';
import { formatPrice } from '../../utils/price';
import WishlistButton from '../WishlistButton/WishlistButton';
import './ProductCard.css';

export default function ProductCard({ product }) {
  const hasOffer = product.offerPrice != null && product.offerPrice < product.price;
  return (
    <Link to={`/product/${product._id}`} className="card p-card">
      <div className="p-img">
        <img src={imageUrl(product.images[0])} alt={product.name} loading="lazy" />
        <div className="p-badges">
          {hasOffer && <span className="badge badge-offer">{product.discountPercent}% OFF</span>}
          {product.featured && <span className="badge badge-feat">Featured</span>}
        </div>
        <WishlistButton productId={product._id} className="on-card" />
        {(product.isAvailable === false || !product.inStock) && <div className="p-sold">Out of stock</div>}
      </div>
      <div className="p-body">
        {product.category?.name && <span className="p-cat">{product.category.name}</span>}
        <h3>{product.name}</h3>
        <div className="price-row">
          <span className="price-now">{formatPrice(hasOffer ? product.offerPrice : product.price)}</span>
          {hasOffer && <span className="price-old">{formatPrice(product.price)}</span>}
        </div>
        {product.sizes?.length > 0 && <p className="p-sizes">Sizes: {product.sizes.join(' · ')}</p>}
      </div>
    </Link>
  );
}
