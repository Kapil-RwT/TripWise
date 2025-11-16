import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiLogOut, FiUser, FiHome, FiDollarSign } from 'react-icons/fi';
import './Navbar.css';

function Navbar({ user, onLogout }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    onLogout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="container">
        <div className="nav-content">
          <div className="nav-brand">
            <Link to="/" className="nav-logo">
              💰 TripWise
            </Link>
          </div>

          <div className="nav-links">
            <Link to="/" className="nav-link">
              <FiHome /> Groups
            </Link>
            <Link to="/personal-tracker" className="nav-link">
              <FiDollarSign /> Personal Tracker
            </Link>
            <Link to="/profile" className="nav-link">
              <FiUser /> {user?.name}
            </Link>
            <button className="nav-link logout-btn" onClick={handleLogout}>
              <FiLogOut /> Logout
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;