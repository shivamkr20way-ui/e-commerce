import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { formatPrice } from '../data/formatters.js';
import { getApiErrorMessage } from '../services/api.js';

const blankProduct = { name: '', category: '', price: '', stock: '', description: '', imageUrl: '' };

function StatCard({ label, value, note, icon }) {
  return (
    <article className="stat-card">
      <div className="stat-top"><span>{label}</span><span className="stat-icon">{icon}</span></div>
      <strong className="stat-value">{value}</strong>
      <span className="stat-note">{note}</span>
    </article>
  );
}

function orderCustomer(order) {
  return order.customerId?.name || 'Customer';
}

function orderProducts(order) {
  return (order.orderItems || []).map((item) => `${item.name} × ${item.quantity}`).join(', ');
}

function orderDate(order) {
  return order.createdAt ? new Date(order.createdAt).toLocaleDateString() : 'Recently placed';
}

export default function AdminPage({
  user,
  products,
  orders,
  productsLoading,
  productsError,
  ordersLoading,
  ordersError,
  onSaveProduct,
  onDeleteProduct,
  onReloadProducts,
  onReloadOrders,
  onImportProducts,
  onUpdateOrderStatus,
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [form, setForm] = useState(blankProduct);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importMessage, setImportMessage] = useState('');
  const [importError, setImportError] = useState('');
  const activeView = searchParams.get('view') === 'orders' ? 'orders' : 'dashboard';
  const pendingCount = orders.filter((order) => order.orderStatus === 'Pending').length;
  const revenue = orders.reduce((total, order) => total + (order.totalAmount || 0), 0);
  const lowStock = products.filter((product) => product.stock < 5);

  function openForm(product = null) {
    setEditingId(product?.id || null);
    setForm(product ? { ...product, price: String(product.price), stock: String(product.stock) } : blankProduct);
    setFormError('');
    setShowForm(true);
  }

  async function saveProduct(event) {
    event.preventDefault();
    const price = Number(form.price);
    const stock = Number(form.stock);
    if (!form.name.trim() || !form.category.trim() || !form.description.trim() || !form.imageUrl.trim()
      || !Number.isFinite(price) || price < 0 || !Number.isInteger(stock) || stock < 0) {
      setFormError('Enter all product details, a valid price, and a whole-number stock amount.');
      return;
    }

    setSaving(true);
    setFormError('');
    try {
      await onSaveProduct(editingId, {
        name: form.name.trim(),
        category: form.category.trim(),
        description: form.description.trim(),
        price,
        stock,
        imageUrl: form.imageUrl.trim(),
      });
      setShowForm(false);
      setForm(blankProduct);
      setEditingId(null);
    } catch (requestError) {
      setFormError(getApiErrorMessage(requestError, 'Could not save this product.'));
    } finally {
      setSaving(false);
    }
  }

  async function deleteProduct(productId) {
    if (!window.confirm('Delete this product from the catalog?')) return;
    try {
      await onDeleteProduct(productId);
    } catch (requestError) {
      window.alert(getApiErrorMessage(requestError, 'Could not delete this product.'));
    }
  }

  async function importProducts() {
    setImporting(true);
    setImportMessage('');
    setImportError('');
    try {
      const result = await onImportProducts();
      setImportMessage(`Imported ${result.imported} Fake Store products.`);
    } catch (requestError) {
      setImportError(getApiErrorMessage(requestError, 'Could not import Fake Store products.'));
    } finally {
      setImporting(false);
    }
  }

  async function changeStatus(orderId, orderStatus) {
    try {
      await onUpdateOrderStatus(orderId, orderStatus);
    } catch (requestError) {
      window.alert(getApiErrorMessage(requestError, 'Could not update this order.'));
      onReloadOrders();
    }
  }

  return (
    <div className="page-wrap admin-page">
      {/* Dashboard welcome panel and summary metrics follow the supplied theme. */}
      <section className="welcome-banner admin-welcome">
        <div><h1>👋 Good morning, {user.name}!</h1><p className="muted">Store overview</p></div>
        <button className="button button-primary" onClick={() => openForm()}>＋ Quick add product <span aria-hidden="true">→</span></button>
      </section>

      <section className="stats-grid">
        <StatCard label="TOTAL REVENUE" value={formatPrice(revenue)} note="From loaded orders" icon="＄" />
        <StatCard label="TOTAL ORDERS" value={orders.length} note="All customer orders" icon="▣" />
        <StatCard label="ACTIVE PRODUCTS" value={products.length} note="In the current catalog" icon="▤" />
        <StatCard label="PENDING ORDERS" value={pendingCount} note="Awaiting fulfillment" icon="◷" />
      </section>

      <section className="quick-actions">
        <p className="eyebrow">QUICK ACTIONS</p>
        <div className="action-buttons">
          <button className="button button-primary" onClick={() => openForm()}>＋ Add Product</button>
          <button className={`button button-outline${activeView === 'orders' ? ' selected' : ''}`} onClick={() => setSearchParams({ view: 'orders' })}>▤ Manage Orders</button>
          <button className="button button-outline" onClick={() => { onReloadProducts(); onReloadOrders(); }}>↻ Refresh Dashboard</button>
          <button className="button button-outline" onClick={importProducts} disabled={importing}>{importing ? 'Importing…' : '↓ Import Fake Store products'}</button>
        </div>
      </section>

      {importMessage && <p className="success-message" role="status">{importMessage}</p>}
      {importError && <div className="api-error" role="alert">{importError}</div>}

      {activeView === 'orders' ? (
        <section className="panel" id="recent-orders">
          <div className="panel-heading"><div><p className="eyebrow">COMMERCE</p><h2>Customer orders</h2></div><button className="panel-link" onClick={onReloadOrders}>Refresh</button></div>
          {ordersError && <div className="api-error" role="alert">{ordersError}</div>}
          {ordersLoading ? <p className="panel-message">Loading orders…</p> : (
            <div className="table-scroll"><table><thead><tr><th>ORDER</th><th>CUSTOMER</th><th>PRODUCT</th><th>AMOUNT</th><th>DATE</th><th>STATUS</th></tr></thead>
              <tbody>{orders.map((order) => <tr key={order._id}><td>#{order._id.slice(-6)}</td><td>{orderCustomer(order)}</td><td>{orderProducts(order)}</td><td>{formatPrice(order.totalAmount)}</td><td>{orderDate(order)}</td><td><select value={order.orderStatus} aria-label={`Order ${order._id.slice(-6)} status`} onChange={(event) => changeStatus(order._id, event.target.value)}><option>Pending</option><option>Processing</option><option>Shipped</option><option>Delivered</option><option>Cancelled</option></select></td></tr>)}</tbody>
            </table></div>
          )}
        </section>
      ) : (
        <div className="admin-panels">
          <section className="panel" id="recent-orders">
            <div className="panel-heading"><div><h2>Recent Orders</h2><p>Latest customer orders.</p></div><button className="panel-link" onClick={() => setSearchParams({ view: 'orders' })}>View all</button></div>
            {ordersError && <div className="api-error" role="alert">{ordersError}</div>}
            {ordersLoading ? <p className="panel-message">Loading orders…</p> : (
              <div className="table-scroll"><table><thead><tr><th>ORDER</th><th>CUSTOMER</th><th>PRODUCT</th><th>AMOUNT</th><th>STATUS</th></tr></thead>
                <tbody>{orders.slice(0, 4).map((order) => <tr key={order._id}><td>#{order._id.slice(-6)}</td><td>{orderCustomer(order)}</td><td>{orderProducts(order)}</td><td>{formatPrice(order.totalAmount)}</td><td><select value={order.orderStatus} aria-label={`Order ${order._id.slice(-6)} status`} onChange={(event) => changeStatus(order._id, event.target.value)}><option>Pending</option><option>Processing</option><option>Shipped</option><option>Delivered</option><option>Cancelled</option></select></td></tr>)}</tbody>
              </table></div>
            )}
          </section>
          <section className="panel" id="inventory">
            <div className="panel-heading"><div><h2>Inventory Alerts</h2><p>{lowStock.length ? `${lowStock.length} products need a look.` : 'Stock levels look healthy.'}</p></div><button className="panel-link" onClick={onReloadProducts}>Refresh</button></div>
            {productsError && <div className="api-error" role="alert">{productsError}</div>}
            {productsLoading ? <p className="panel-message">Loading inventory…</p> : (
              <div className="table-scroll"><table><thead><tr><th>PRODUCT</th><th>CATEGORY</th><th>STOCK</th><th>LEVEL</th></tr></thead>
                <tbody>{(lowStock.length ? lowStock : products.slice(0, 4)).map((product) => <tr key={product.id}><td>{product.name}</td><td>{product.category}</td><td>{product.stock} left</td><td><span className={`stock-badge ${product.stock < 5 ? 'stock-low' : 'stock-medium'}`}>{product.stock < 5 ? 'Low' : 'Healthy'}</span></td></tr>)}</tbody>
              </table></div>
            )}
          </section>
        </div>
      )}

      <section className="panel product-admin-panel" id="manage-products">
        <div className="panel-heading"><div><p className="eyebrow">CATALOG</p><h2>Manage products</h2></div><button className="button button-outline button-small" onClick={() => openForm()}>＋ Add product</button></div>
        <p className="muted">Use “Import Fake Store products” above to populate the catalog with purchasable sample inventory.</p>
        {productsError && <div className="api-error" role="alert">{productsError}</div>}
        {productsLoading ? <p className="panel-message">Loading products…</p> : (
          <div className="table-scroll"><table><thead><tr><th>PRODUCT</th><th>CATEGORY</th><th>PRICE</th><th>STOCK</th><th>ACTIONS</th></tr></thead>
            <tbody>{products.map((product) => <tr key={product.id}><td><div className="admin-product-cell"><img src={product.imageUrl} alt="" />{product.name}</div></td><td>{product.category}</td><td>{formatPrice(product.price)}</td><td>{product.stock}</td><td><div className="row-actions"><button onClick={() => openForm(product)}>Edit</button><button className="delete-action" onClick={() => deleteProduct(product.id)}>Delete</button></div></td></tr>)}</tbody>
          </table></div>
        )}
      </section>

      {/* The form sends the required product fields to the admin API. */}
      {showForm && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowForm(false); }}>
          <section className="product-modal" role="dialog" aria-modal="true" aria-labelledby="product-form-title">
            <div className="panel-heading"><div><p className="eyebrow">CATALOG</p><h2 id="product-form-title">{editingId ? 'Edit product' : 'Add a product'}</h2></div><button className="close-button" onClick={() => setShowForm(false)} aria-label="Close">×</button></div>
            <form className="product-form" onSubmit={saveProduct}>
              <label>Product name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></label>
              <div className="form-two-columns">
                <label>Category<input value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} placeholder="Electronics" required /></label>
                <label>Price (₹)<input type="number" min="0" step="0.01" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} required /></label>
              </div>
              <label>Stock quantity<input type="number" min="0" step="1" value={form.stock} onChange={(event) => setForm({ ...form, stock: event.target.value })} required /></label>
              <label>Image URL<input type="url" value={form.imageUrl} onChange={(event) => setForm({ ...form, imageUrl: event.target.value })} placeholder="https://example.com/image.jpg" required /></label>
              <label>Description<textarea rows="3" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} required /></label>
              {formError && <p className="form-error" role="alert">{formError}</p>}
              <div className="modal-actions"><button type="button" className="button button-outline" onClick={() => setShowForm(false)}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? 'Saving…' : editingId ? 'Save changes' : 'Add product'}</button></div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
