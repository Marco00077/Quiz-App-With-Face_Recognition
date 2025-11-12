import React, { useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Navbar.css';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Initialize Bootstrap dropdown
    if (typeof document !== 'undefined') {
      require('bootstrap/dist/js/bootstrap.bundle.min.js');
    }
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => {
    return location.pathname === path ? 'active' : '';
  };

  if (!user) {
    return null;
  }

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <Link className="navbar-brand" to="/home">
          <i className="fas fa-brain"></i>
          <span>Quiz App</span>
        </Link>

        <div className="nav-links">
          <Link className={`nav-link ${isActive('/home')}`} to="/home">
            <i className="fas fa-home"></i>
            <span>Home</span>
          </Link>
          <Link className={`nav-link ${isActive('/quiz')}`} to="/quiz">
            <i className="fas fa-play"></i>
            <span>Start Quiz</span>
          </Link>
          {user.role === 'admin' && (
            <Link className={`nav-link ${isActive('/admin')}`} to="/admin">
              <i className="fas fa-cog"></i>
              <span>Admin</span>
            </Link>
          )}
          
          <div className="user-menu">
            <button 
              className="user-menu-button" 
              type="button" 
              data-bs-toggle="dropdown" 
              aria-expanded="false"
            >
              <i className="fas fa-user-circle"></i>
              <span>{user.username}</span>
              <i className="fas fa-chevron-down"></i>
            </button>
            <ul className="dropdown-menu dropdown-menu-end">
              <li>
                <button 
                  className="dropdown-item" 
                  onClick={handleLogout}
                >
                  <i className="fas fa-sign-out-alt"></i>
                  Logout
                </button>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar; 