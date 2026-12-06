import { Link, Outlet } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import Topbar from './Topbar.jsx';

export default function AppShell({ user, cartCount, onLogout }) {
  return (
    <div className="app-shell">
      <Topbar user={user} cartCount={cartCount} onLogout={onLogout} />
      <div className="app-body">
        <Sidebar user={user} />
        <main className="main-content">
          <Outlet />
          <footer className="store-footer">
            <Link to="/" className="footer-brand">KartBazaar</Link>
            <span>India's Everyday Online Store</span>
            <small>© {new Date().getFullYear()} KartBazaar</small>
          </footer>
        </main>
      </div>
    </div>
  );
}
