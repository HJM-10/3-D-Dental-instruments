import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';
import { BarChart3, Users, ShoppingBag, DollarSign, ArrowUpRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Analytics = () => {
  const { user } = useContext(AuthContext);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    if (user?.role !== 'admin') {
      navigate('/dashboard');
      return;
    }
    fetchMetrics();
  }, [user, navigate]);

  const fetchMetrics = async () => {
    try {
      const res = await api.get('/analytics/dashboard');
      setMetrics(res.data);
    } catch (e) {
      console.error("Failed to fetch analytics", e);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !metrics) {
    return <div className="animate-fade-in" style={{ padding: '2rem' }}>Loading analytics...</div>;
  }

  return (
    <div className="animate-fade-in" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h2 className="text-gradient" style={{ fontSize: '2.5rem' }}>Platform Analytics</h2>
        <p style={{ color: 'var(--text-muted)' }}>Real-time overview of DNF Trading performance.</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <div style={{ width: '4rem', height: '4rem', borderRadius: '1rem', background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <DollarSign size={32} />
          </div>
          <div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Revenue</p>
            <h3 style={{ fontSize: '2rem', fontWeight: 800 }}>${metrics.total_revenue.toFixed(2)}</h3>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <div style={{ width: '4rem', height: '4rem', borderRadius: '1rem', background: 'rgba(0, 83, 219, 0.1)', color: 'var(--primary-color)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ShoppingBag size={32} />
          </div>
          <div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Orders</p>
            <h3 style={{ fontSize: '2rem', fontWeight: 800 }}>{metrics.total_orders}</h3>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <div style={{ width: '4rem', height: '4rem', borderRadius: '1rem', background: 'rgba(139, 92, 246, 0.1)', color: '#8b5cf6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Users size={32} />
          </div>
          <div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Active Users</p>
            <h3 style={{ fontSize: '2rem', fontWeight: 800 }}>{metrics.total_users}</h3>
          </div>
        </div>
      </div>

      <div className="flex-mobile-col" style={{ display: 'flex', gap: '2rem', flex: 1, alignItems: 'flex-start' }}>
        
        {/* Recent Orders Table */}
        <div className="card" style={{ flex: 2, padding: 0, overflow: 'hidden', width: '100%' }}>
          <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Recent Transactions</h3>
            <button className="btn btn-secondary" onClick={() => navigate('/orders')} style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}>
              View All <ArrowUpRight size={16} />
            </button>
          </div>
          <div className="table-wrapper">
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '400px' }}>
              <thead>
                <tr style={{ background: 'var(--bg-base)' }}>
                  <th style={{ padding: '1rem 1.5rem', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>Order ID</th>
                  <th style={{ padding: '1rem 1.5rem', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>Amount</th>
                  <th style={{ padding: '1rem 1.5rem', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {metrics.recent_orders.length === 0 ? (
                  <tr><td colSpan="3" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>No recent orders.</td></tr>
                ) : (
                  metrics.recent_orders.map((o) => (
                    <tr key={o.id} style={{ borderTop: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '1.25rem 1.5rem', fontWeight: 600 }}>ORD-{o.id.toString().padStart(4, '0')}</td>
                      <td style={{ padding: '1.25rem 1.5rem', fontWeight: 600, color: 'var(--primary-color)' }}>${o.total.toFixed(2)}</td>
                      <td style={{ padding: '1.25rem 1.5rem' }}>
                        <span style={{ 
                          padding: '0.25rem 0.5rem', 
                          borderRadius: '0.25rem', 
                          fontSize: '0.75rem', 
                          fontWeight: 700, 
                          background: 'var(--bg-base)',
                          color: 'var(--text-main)',
                          textTransform: 'uppercase'
                        }}>
                          {o.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Visual Chart Placeholder */}
        <div className="card" style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: '300px', width: '100%' }}>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.5rem' }}>Growth Overview</h3>
          <div style={{ flex: 1, background: 'var(--bg-base)', borderRadius: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px dashed var(--border-color)' }}>
            <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
              <BarChart3 size={48} style={{ margin: '0 auto 1rem', opacity: 0.5 }} />
              <p style={{ fontSize: '0.875rem' }}>Live chart component<br/>will render here.</p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Analytics;
