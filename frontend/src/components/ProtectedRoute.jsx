import React, { useContext, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import BottomNav from './BottomNav';
import Footer from './Footer';

const ProtectedRoute = ({ adminOnly = false, superAdminOnly = false, publicRoute = false }) => {
  const { user, loading } = useContext(AuthContext);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const isAdminRole = user?.role === 'admin' || user?.role === 'super_admin';
  const location = useLocation();

  if (loading) return <div style={{ padding: '2rem', textAlign: 'center' }}>Loading...</div>;

  if (!user && !publicRoute) return <Navigate to="/login" replace state={{ returnTo: location.pathname }} />;

  if (adminOnly && !isAdminRole) return <Navigate to="/dashboard" replace />;
  if (superAdminOnly && user?.role !== 'super_admin') return <Navigate to="/dashboard" replace />;

  return (
    <div className="app-container">
      {/* Background blobs for AI floating vibe */}
      <div className="blob blob-1"></div>
      <div className="blob blob-2"></div>
      
      <div 
        className={`sidebar-backdrop ${isSidebarOpen ? 'open' : ''}`} 
        onClick={() => setIsSidebarOpen(false)}
      ></div>

      <Sidebar isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />
      
      <div className="main-content">
        <Navbar toggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)} />
        <div className="animate-fade-in" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          <Outlet />
        </div>
        <Footer />
      </div>
      
      <BottomNav />
    </div>
  );
};

export default ProtectedRoute;
