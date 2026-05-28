import React from 'react';

const Footer = () => {
  return (
    <div style={{ textAlign: 'center', padding: '0.0rem', fontSize: '1.00rem', color: 'var(--text-muted)', marginTop: 'auto', borderTop: '1px solid var(--border-color)', background: 'var(--bg-main)' }}>
      Managed and developed by <a href="https://atarionsolutions.com" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary-color)', textDecoration: 'none', fontWeight: 700 }}>Atarion Solutions</a>
    </div>
  );
};

export default Footer;