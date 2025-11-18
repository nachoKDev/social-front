import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../state/auth';

export const Navbar: React.FC = () => {
  const { session, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initials = `${session?.user.first_name?.charAt(0) ?? ''}${session?.user.last_name?.charAt(0) ?? ''}`.toUpperCase();

  return (
    <header className="navbar">
      <div className="navbar-content">
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
          <span className="badge">Beta</span>
          <span>Social</span>
        </Link>
        <nav className="nav-links">
          <Link to="/main" className="text-muted">Inicio</Link>
          <Link to="/chat" className="text-muted">Chat</Link>
          {isAuthenticated ? (
            <>
              <div className="avatar" title={session?.user.email}>{initials || 'U'}</div>
              <button className="btn btn-ghost" onClick={handleLogout}>Salir</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost">Login</Link>
              <Link to="/register" className="btn btn-primary">Registro</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
};
