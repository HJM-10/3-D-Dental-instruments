import React, { useContext, useState, useEffect } from 'react';
import { AuthContext } from '../context/AuthContext';
import { CartContext } from '../context/CartContext';
import { LogOut, User, Moon, Sun, Menu } from 'lucide-react';

const Navbar = ({ toggleSidebar }) => {
  const { user, logout } = useContext(AuthContext);
  const { cart } = useContext(CartContext);
  const roleLabels = {
    super_admin: 'super admin',
    admin: 'admin',
    user: 'user',
  };
  
  // Initialize theme from local storage or default to dark
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'dark');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  if (!user) return null;

  return (
    <div className="topbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <button 
          className="mobile-menu-btn" 
          onClick={toggleSidebar} 
          style={{ background: 'none', border: 'none', color: 'var(--text-main)', cursor: 'pointer', padding: '0.25rem', outline: 'none' }}
        >
          <Menu size={24} />
        </button>
        <div>
          <h2 className="text-gradient">Welcome, {user.name}</h2>
          <p className="desktop-only" style={{ color: 'var(--text-muted)' }}>Here's what's happening today.</p>
        </div>
      </div>
      
      <div className="navbar-actions" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <button className="btn btn-secondary" onClick={toggleTheme} style={{ padding: '0.5rem', borderRadius: '50%' }}>
          {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
        </button>
      
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {user.profile_image ? (
            <img src={user.profile_image} alt="Profile" style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--primary-color)' }} />
          ) : (
            <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--bg-base)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <User size={16} />
            </div>
          )}
          <div className="desktop-only" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontWeight: 500, whiteSpace: 'nowrap' }}>{user.name}</span>
            <span className="badge" style={{ backgroundColor: user.role === 'admin' || user.role === 'super_admin' ? 'var(--secondary-color)' : 'var(--accent-color)' }}>
              {roleLabels[user.role] || user.role}
            </span>
          </div>
          
          <button className="btn btn-secondary" onClick={logout} title="Logout" style={{ padding: '0.5rem', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Navbar;
