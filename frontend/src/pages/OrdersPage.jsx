import StatusBadge from '../components/StatusBadge.jsx';
import { formatPrice } from '../data/formatters.js';

function orderDate(order) {
  return order.createdAt ? new Date(order.createdAt).toLocaleDateString() : 'Recently placed';
}

function orderItems(order) {
  return (order.orderItems || []).map((item) => `${item.name} × ${item.quantity}`).join(', ');
}

export default function OrdersPage({ orders, loading, error, onRetry }) {
  return (
    <div className="page-wrap">
      <section className="page-title"><div><p className="eyebrow">YOUR ACCOUNT</p><h1>My orders</h1></div><span className="muted">A little history of your good finds.</span></section>
      {error && <div className="api-error" role="alert">{error}</div>}
      {loading ? (
        <div className="empty-state"><p>Loading your orders…</p></div>
      ) : error && orders.length === 0 ? (
        <div className="empty-state"><h2>Could not load your orders</h2><button className="button button-outline" onClick={onRetry}>Try again</button></div>
      ) : orders.length === 0 ? (
        <div className="empty-state"><span className="empty-icon">▤</span><h2>No orders just yet</h2><p>Your placed orders will show up here.</p></div>
      ) : (
        <section className="orders-list">
          {orders.map((order) => (
            <article className="customer-order-card" key={order._id}>
              <div className="customer-order-top">
                <div><span className="eyebrow">ORDER #{order._id.slice(-6)}</span><p>{orderDate(order)}</p></div>
                <StatusBadge status={order.orderStatus} />
              </div>
              <div className="customer-order-bottom">
                <span>{orderItems(order)}</span>
                <strong>{formatPrice(order.totalAmount)}</strong>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
