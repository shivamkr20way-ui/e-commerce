import { useState } from 'react';
import ProductCard from '../components/ProductCard.jsx';

export default function ProductsPage({ products, loading, error, onSearch, onAdd }) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const visibleProducts = products;
  const categories = ['All', ...new Set(products.map((product) => product.category))];

  function applyFilters(event) {
    event.preventDefault();
    const filters = {
      search,
      category: category === 'All' ? '' : category,
      minPrice,
      maxPrice,
    };
    onSearch(filters);
  }

  return (
    <div className="page-wrap">
      <section className="welcome-banner shop-banner">
        <div>
          <p className="eyebrow">INDIA'S EVERYDAY ONLINE STORE</p>
          <h1>Everything you need, all in one place.</h1>
          <p className="muted">Discover everyday favourites across electronics, fashion, home and more.</p>
        </div>
        <span className="banner-art" aria-hidden="true">✦</span>
      </section>

      <section className="section-heading">
        <div><p className="eyebrow">SHOP BY CATEGORY</p><h2>Popular picks for you</h2></div>
        <span className="muted">{visibleProducts.length} products</span>
      </section>

      {/* Apply the same filters to the server-backed catalog. */}
      <form className="filter-bar" aria-label="Product filters" onSubmit={applyFilters}>
        <label className="search-field">
          <span aria-hidden="true">⌕</span>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search products..." />
        </label>
        <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter by category">
          {categories.map((item) => <option key={item}>{item}</option>)}
        </select>
        <label className="price-input"><span>₹</span><input type="number" min="0" placeholder="Min price" value={minPrice} onChange={(event) => setMinPrice(event.target.value)} /></label>
        <label className="price-input"><span>₹</span><input type="number" min="0" placeholder="Max price" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} /></label>
        <button className="button button-primary button-small" disabled={loading}>{loading ? 'Loading…' : 'Apply'}</button>
      </form>

      {error && <div className="api-error" role="alert"><span>{error}</span><button className="panel-link" type="button" onClick={(event) => applyFilters(event)}>Try again</button></div>}
      {loading && <p className="catalog-status" role="status">Loading live products…</p>}
      {visibleProducts.length > 0 ? (
        <section className="product-grid">
          {visibleProducts.map((product) => <ProductCard key={product.id} product={product} onAdd={onAdd} />)}
        </section>
      ) : (
        <div className="empty-state"><span className="empty-icon">⌕</span><h3>No products found</h3><p>Try changing your search or filters.</p></div>
      )}
    </div>
  );
}
