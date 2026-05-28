import React, { useState, useEffect } from 'react';
import { XCircle, X } from 'lucide-react';

const GlobalToast = () => {
  const [error, setError] = useState(null);

  useEffect(() => {
    const handleError = (e) => {
      setError(e.detail);
      setTimeout(() => setError(null), 5000); // Auto-hide after 5s
    };
    
    window.addEventListener('api_error', handleError);
    return () => window.removeEventListener('api_error', handleError);
  }, []);

  if (!error) return null;

  return (
    <div style={{
      position: 'fixed', 
      top: '20px', 
      right: '20px', 
      zIndex: 9999,
      background: 'var(--card-bg)', 
      backdropFilter: 'blur(12px)',
      border: '1px solid #ef4444', 
      borderRadius: '0.75rem',
      padding: '1rem', 
      display: 'flex', 
      alignItems: 'center', 
      gap: '0.75rem',
      boxShadow: '0 10px 25px -5px rgba(239, 68, 68, 0.2)',
      maxWidth: '400px',
      animation: 'fadeIn 0.3s cubic-bezier(0.4, 0, 0.2, 1) forwards'
    }}>
      <XCircle size={24} style={{ color: '#ef4444', flexShrink: 0 }} />
      <div style={{ flex: 1 }}>
        <h4 style={{ margin: 0, fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-main)' }}>Action Failed</h4>
        <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)' }}>{error}</p>
      </div>
      <button 
        onClick={() => setError(null)} 
        style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
      >
        <X size={16} />
      </button>
    </div>
  );
};

export default GlobalToast;
