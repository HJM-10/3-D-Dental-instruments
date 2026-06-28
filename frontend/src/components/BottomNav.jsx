import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Home, Grid, ShoppingCart, Clock } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';

const BottomNav = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = React.useContext(AuthContext);
  const isAdminRole = user?.role === 'admin' || user?.role === 'super_admin';

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: Home },
    { path: '/categories', label: 'Catalog', icon: Grid },
    ...(!isAdminRole ? [{ path: '/cart', label: 'Cart', icon: ShoppingCart }] : []),
    { path: '/orders', label: 'Orders', icon: Clock },
  ];

  return (
    <div className="bottom-nav">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = location.pathname.startsWith(item.path);
        
        return (
          <button 
            key={item.path}
            className={`bottom-nav-item ${isActive ? 'active' : ''}`}
            onClick={() => navigate(item.path)}
            style={{ border: 'none', background: 'transparent' }}
          >
            <Icon size={24} />
            <span>{item.label}</span>
          </button>
        );
      })}
    </div>
  );
};

export default BottomNav;
