import { Link } from 'react-router-dom';
import { formatPrice } from '../data/formatters.js';

export default function CartPage({ cart, loading, error, checkoutError, onChangeQuantity, onRemove, onCheckout, onRetry }) {
  const items = cart?.items || [];
  const total = cart?.totalPrice || 0;

  return (
    <div className="page-wrap">
      <section className="page-title"><div><p className="eyebrow">YOUR BAG</p><h1>Shopping cart</h1></div><span className="muted">{items.length} {items.length === 1 ? 'item' : 'items'}</span></section>
      {error && <div className="api-error" role="alert">{error}</div>}
      {checkoutError && <div className="api-error" role="alert">{checkoutError}</div>}
      {loading && items.length === 0 ? (
        <div className="empty-state"><p>Loading your cart…</p></div>
      ) : error && items.length === 0 ? (
        <div className="empty-state"><h2>Could not load your cart</h2><button className="button button-outline" onClick={onRetry}>Try again</button></div>
      ) : items.length === 0 ? (
        <div className="empty-state"><span className="empty-icon">▣</span><h2>Your cart is waiting</h2><p>Find something lovely to bring home.</p><Link className="button button-primary" to="/">Explore the shop</Link></div>
      ) : (
        <div className="cart-layout">
          <section className="cart-list">
            {items.map((item) => (
              <article className="cart-item" key={item.product.id}>
                <img src={item.product.imageUrl} alt={item.product.name} />
                <div className="cart-item-main">
                  <span className="eyebrow">{item.product.category}</span>
                  <Link to={`/products/${item.product.id}`} className="cart-product-name">{item.product.name}</Link>
                  <strong>{formatPrice(item.product.price)}</strong>
                  <span className="muted tiny-copy">Line total: {formatPrice(item.subtotal)}</span>
                  <button className="remove-button" onClick={() => onRemove(item.product.id)} disabled={loading}>Remove</button>
                </div>
                <div className="quantity-control" aria-label={`Quantity for ${item.product.name}`}>
                  <button onClick={() => onChangeQuantity(item.product.id, item.quantity - 1)} aria-label="Decrease quantity" disabled={loading}>−</button>
                  <span>{item.quantity}</span>
                  <button onClick={() => onChangeQuantity(item.product.id, item.quantity + 1)} aria-label="Increase quantity" disabled={loading || item.quantity >= item.product.stock}>+</button>
                </div>
              </article>
            ))}
          </section>
          <aside className="order-summary">
            <h2>Order summary</h2>
            <div className="summary-row"><span>Subtotal</span><strong>{formatPrice(total)}</strong></div>
            <div className="summary-row summary-total"><span>Total</span><strong>{formatPrice(total)}</strong></div>
            <button className="button button-primary button-wide" onClick={onCheckout} disabled={loading}>{loading ? 'Please wait…' : 'Place order'}</button>
            <p className="muted tiny-copy">The server verifies stock and calculates the order total.</p>
          </aside>
        </div>
      )}
    </div>
  );
}
