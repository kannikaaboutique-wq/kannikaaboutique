import { Link } from 'react-router-dom';
import { imageUrl } from '../../utils/imageUrl';
import './CategoryCard.css';

export default function CategoryCard({ category, index = 0 }) {
  return (
    <Link to={`/shop?category=${category.slug}`} className="card cat-card">
      <div className={`cat-img tone-${index % 5}`}>
        {category.image ? (
          <img 
            src={imageUrl(category.image)} 
            alt={category.name} 
            loading="lazy" 
          />
        ) : (
          <span>{category.name.charAt(0)}</span>
        )}
      </div>
      <div className="cat-body">
        <h3>{category.name}</h3>
        <p>
          {category.productCount != null 
            ? `${category.productCount} product${category.productCount === 1 ? '' : 's'}` 
            : category.description}
        </p>
      </div>
    </Link>
  );
}