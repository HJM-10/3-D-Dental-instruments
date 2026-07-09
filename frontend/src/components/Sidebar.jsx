import React, { useContext } from 'react';
import { NavLink } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { LayoutDashboard, ShoppingBag, ShoppingCart, Settings, Users, Box, BarChart3, Edit3, X } from 'lucide-react';

const Sidebar = ({ isOpen, setIsOpen }) => {
  const { user } = useContext(AuthContext);
  const isAdminRole = user?.role === 'admin' || user?.role === 'super_admin';
  
  if (!user) return null;

  return (
    <div className={`sidebar glass ${isOpen ? 'open' : ''}`}>
      <div className="sidebar-logo" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
        <span className="text-gradient">DNF Trading</span>
        <button 
          className="mobile-menu-btn" 
          onClick={() => setIsOpen(false)} 
          style={{ background: 'none', border: 'none', color: 'var(--text-main)', cursor: 'pointer' }}
        >
          <X size={24} />
        </button>
      </div>
      
      <div className="sidebar-nav">
        <NavLink to="/dashboard" onClick={() => setIsOpen(false)} className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
          <LayoutDashboard size={20} /> Dashboard
        </NavLink>
        
        <NavLink to="/categories" onClick={() => setIsOpen(false)} className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
          <Box size={20} /> Categories
        </NavLink>
        
        {isAdminRole && (
          <>
            {user.role === 'super_admin' && (
              <NavLink to="/users" onClick={() => setIsOpen(false)} className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
                <Users size={20} /> Users
              </NavLink>
            )}
            <NavLink to="/analytics" onClick={() => setIsOpen(false)} className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
              <BarChart3 size={20} /> Analytics
            </NavLink>
          </>
        )}
        
        {!isAdminRole && (
          <NavLink to="/cart" onClick={() => setIsOpen(false)} className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
            <ShoppingCart size={20} /> Cart
          </NavLink>
        )}
        
        <NavLink to="/orders" onClick={() => setIsOpen(false)} className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
          <ShoppingBag size={20} /> Orders
        </NavLink>
        
        {isAdminRole && (
          <NavLink to="/customize" onClick={() => setIsOpen(false)} className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
            <Edit3 size={20} /> Customize
          </NavLink>
        )}
        
        <NavLink to="/settings" onClick={() => setIsOpen(false)} className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
          <Settings size={20} /> Settings
        </NavLink>
      </div>
    </div>
  );
};

export default Sidebar;
