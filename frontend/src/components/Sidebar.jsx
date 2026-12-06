import { NavLink } from 'react-router-dom';

const customerLinks = [
  { to: '/', label: 'Shop', icon: '⌂' },
  { to: '/orders', label: 'My orders', icon: '▤' },
];

const adminLinks = [
  { to: '/admin', label: 'Dashboard', icon: '▦' },
];

export default function Sidebar({ user }) {
  const links = user?.role === 'admin' ? adminLinks : customerLinks;

  return (
    <aside className="sidebar">
      {/* Keep navigation short and grouped like the reference dashboard. */}
      <div className="side-profile">
        <div className="avatar">{user?.name?.charAt(0) || '?'}</div>
        <div>
          <strong>{user?.name || 'Welcome'}</strong>
          <span>{user?.role?.toUpperCase() || 'GUEST'}</span>
        </div>
      </div>

      <p className="side-label">{user?.role === 'admin' ? 'OVERVIEW' : 'STORE'}</p>
      <nav className="side-nav" aria-label="Main navigation">
        {links.map((link, index) => (
          <NavLink
            key={`${link.label}-${index}`}
            to={link.to}
            end={link.to === '/'}
            className={({ isActive }) => `side-link${isActive ? ' active' : ''}`}
          >
            <span className="side-icon" aria-hidden="true">{link.icon}</span>
            {link.label}
          </NavLink>
        ))}
        {user?.role !== 'admin' && (
          <NavLink to="/cart" className={({ isActive }) => `side-link${isActive ? ' active' : ''}`}>
            <span className="side-icon" aria-hidden="true">▣</span>
            Shopping cart
          </NavLink>
        )}
      </nav>

      {user?.role === 'admin' && (
        <>
          <p className="side-label">CATALOG</p>
          <nav className="side-nav" aria-label="Catalog navigation">
            <a className="side-link" href="#inventory"><span className="side-icon">▱</span>Inventory</a>
            <a className="side-link" href="#manage-products"><span className="side-icon">◈</span>Products</a>
          </nav>
          <p className="side-label">COMMERCE</p>
          <nav className="side-nav" aria-label="Commerce navigation">
            <a className="side-link" href="/admin?view=orders"><span className="side-icon">▤</span>Orders</a>
            <a className="side-link" href="#recent-orders"><span className="side-icon">♙</span>Customers</a>
          </nav>
        </>
      )}

      <div className="side-bottom">
        <span className="side-link"><span className="side-icon">ⓘ</span>Help &amp; Docs</span>
        <span className="side-note">KartBazaar</span>
      </div>
    </aside>
  );
}
