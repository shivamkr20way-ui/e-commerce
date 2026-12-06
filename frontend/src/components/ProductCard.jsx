import { Link } from 'react-router-dom';
import { formatPrice } from '../data/formatters.js';

export default function ProductCard({ product, onAdd }) {
  return (
    <article className="product-card">
      <Link to={`/products/${product.id}`} className="product-image-link" aria-label={`View ${product.name}`}>
        <img className="product-image" src={product.imageUrl} alt={product.name} />
        <span className="product-category">{product.category}</span>
      </Link>
      <div className="product-card-body">
        <div className="product-rating"><span>★</span> {product.rating || '4.8'} <span className="rating-muted">(24)</span></div>
        <Link to={`/products/${product.id}`} className="product-name">{product.name}</Link>
        <div className="product-card-footer">
          <strong>{formatPrice(product.price)}</strong>
          <button
            className="button button-small button-outline"
            onClick={() => onAdd(product.id)}
            disabled={product.stock < 1}
          >
            {product.stock < 1 ? 'Sold out' : 'Add'}
          </button>
        </div>
      </div>
    </article>
  );
}
