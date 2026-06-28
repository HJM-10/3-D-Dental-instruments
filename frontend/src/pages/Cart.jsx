import React, { useContext, useState, useEffect } from 'react';
import { CartContext } from '../context/CartContext';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';
import { useNavigate } from 'react-router-dom';
import { Trash2, ShoppingCart, CreditCard, CheckCircle, Copy, Mail } from 'lucide-react';

const Cart = () => {
  const { cart, fetchCart, removeFromCart } = useContext(CartContext);
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [checkingOut, setCheckingOut] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const isAdminRole = user?.role === 'admin' || user?.role === 'super_admin';
  
  // Admin state
  const [adminCarts, setAdminCarts] = useState([]);

  useEffect(() => {
    if (isAdminRole) {
      fetchAdminCarts();
    }
  }, [isAdminRole]);

  const fetchAdminCarts = async () => {
    try {
      const res = await api.get('/cart/all');
      setAdminCarts(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleCopyEmail = (email) => {
    navigator.clipboard.writeText(email);
    // Simple visual feedback could be added here
  };

  if (isAdminRole) {
    return (
      <div className="animate-fade-in" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
        <div style={{ marginBottom: '2rem' }}>
          <h2 className="text-gradient" style={{ fontSize: '2.5rem' }}>Active Customer Carts</h2>
          <p style={{ color: 'var(--text-muted)' }}>Global view of items currently sitting in customers' carts.</p>
        </div>

        {adminCarts.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '4rem 0' }}>
            <ShoppingCart size={48} style={{ color: 'var(--text-muted)', opacity: 0.5, marginBottom: '1rem' }} />
            <p style={{ color: 'var(--text-muted)' }}>No active customer carts right now.</p>
          </div>
        ) : (
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: 'var(--bg-base)' }}>
                  <th style={{ padding: '1rem 1.5rem', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>Customer Email</th>
                  <th style={{ padding: '1rem 1.5rem', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>Product ID & Name</th>
                  <th style={{ padding: '1rem 1.5rem', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>Qty</th>
                  <th style={{ padding: '1rem 1.5rem', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>Contact</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {adminCarts.map(customerCart => (
                  customerCart.items.map((item, index) => (
                    <tr key={`${customerCart.id}-${item.id}`} style={{ borderTop: index === 0 ? '2px solid var(--primary-glow)' : '1px solid var(--border-color)' }}>
                      <td style={{ padding: '1.5rem', fontWeight: index === 0 ? 600 : 400, color: index === 0 ? 'var(--text-main)' : 'var(--text-muted)' }}>
                        {index === 0 ? customerCart.user?.email : ''}
                      </td>
                      <td style={{ padding: '1.5rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ fontSize: '0.75rem', padding: '0.1rem 0.4rem', background: 'var(--bg-base)', borderRadius: '0.25rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                            #{item.product.id}
                          </span>
                          <span>{item.product.name}</span>
                        </div>
                      </td>
                      <td style={{ padding: '1.5rem', fontWeight: 600 }}>{item.quantity}</td>
                      <td style={{ padding: '1.5rem' }}>
                        {index === 0 && (
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button className="btn btn-secondary" onClick={() => handleCopyEmail(customerCart.user?.email)} title="Copy Email" style={{ padding: '0.5rem' }}>
                              <Copy size={16} />
                            </button>
                            <a href={`mailto:${customerCart.user?.email}`} className="btn btn-primary" title="Email Customer" style={{ padding: '0.5rem', display: 'flex', alignItems: 'center' }}>
                              <Mail size={16} />
                            </a>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  // --- USER VIEW ---

  if (!cart || !cart.items || cart.items.length === 0) {
    return (
      <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
        <div style={{ background: 'var(--bg-base)', padding: '2rem', borderRadius: '50%', marginBottom: '2rem' }}>
          <ShoppingCart size={64} style={{ color: 'var(--text-muted)', opacity: 0.5 }} />
        </div>
        <h2 style={{ fontSize: '2rem', marginBottom: '1rem' }}>Your cart is empty</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>Looks like you haven't added any instruments yet.</p>
        <button className="btn btn-primary" onClick={() => navigate('/categories')}>
          Browse Categories
        </button>
      </div>
    );
  }

  const calculateTotal = () => {
    return cart.items.reduce((total, item) => total + (item.product.base_price * item.quantity), 0);
  };

  const handleCheckout = async () => {
    setCheckingOut(true);
    try {
      await api.post('/orders/create');
      await fetchCart();
      setSuccessMessage('Order placed successfully!');
      setTimeout(() => {
        navigate('/orders');
      }, 2000);
    } catch (error) {
      alert("Error placing order.");
    } finally {
      setCheckingOut(false);
    }
  };

  if (successMessage) {
    return (
      <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
        <CheckCircle size={80} style={{ color: 'var(--accent-color)', marginBottom: '2rem' }} />
        <h2 style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>Success!</h2>
        <p style={{ color: 'var(--text-muted)' }}>{successMessage}</p>
      </div>
    );
  }

  return (
    <div className="animate-fade-in" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h2 className="text-gradient" style={{ fontSize: '2.5rem' }}>Your Cart</h2>
        <p style={{ color: 'var(--text-muted)' }}>Review your items before checkout.</p>
      </div>

      <div className="flex-mobile-col" style={{ display: 'flex', gap: '2rem', flex: 1, alignItems: 'flex-start' }}>
        {/* Cart Items List */}
        <div className="card" style={{ flex: 2, padding: 0, overflow: 'hidden', width: '100%' }}>
          <div className="table-wrapper">
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '500px' }}>
              <thead>
                <tr style={{ background: 'var(--bg-base)' }}>
                  <th style={{ padding: '1rem 1.5rem', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>Product</th>
                  <th style={{ padding: '1rem 1.5rem', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>Price</th>
                  <th style={{ padding: '1rem 1.5rem', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>Qty</th>
                  <th style={{ padding: '1rem 1.5rem', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>Total</th>
                  <th style={{ padding: '1rem 1.5rem', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase', textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {cart.items.map(item => (
                  <tr key={item.id} style={{ borderTop: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '1.5rem' }}>
                      <div style={{ fontWeight: 600 }}>{item.product.name}</div>
                      {item.configuration && (
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {JSON.stringify(item.configuration)}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '1.5rem', color: 'var(--text-muted)' }}>${item.product.base_price.toFixed(2)}</td>
                    <td style={{ padding: '1.5rem', fontWeight: 600 }}>{item.quantity}</td>
                    <td style={{ padding: '1.5rem', fontWeight: 600, color: 'var(--primary-color)' }}>${(item.product.base_price * item.quantity).toFixed(2)}</td>
                    <td style={{ padding: '1.5rem', textAlign: 'right' }}>
                      <button onClick={() => removeFromCart(item.id)} style={{ background: 'none', border: 'none', color: '#ef4444', padding: '0.5rem', borderRadius: '0.5rem', cursor: 'pointer' }}>
                        <Trash2 size={20} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Order Summary Sidebar */}
        <div className="card" style={{ flex: 1, width: '100%' }}>
          <h3 style={{ marginBottom: '1.5rem', fontSize: '1.25rem' }}>Order Summary</h3>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', color: 'var(--text-muted)' }}>
            <span>Subtotal</span>
            <span>${calculateTotal().toFixed(2)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem', color: 'var(--text-muted)' }}>
            <span>Taxes & Shipping</span>
            <span>Calculated at checkout</span>
          </div>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)', fontWeight: 700, fontSize: '1.5rem' }}>
            <span>Total</span>
            <span style={{ color: 'var(--primary-color)' }}>${calculateTotal().toFixed(2)}</span>
          </div>

          <button 
            className="btn btn-primary" 
            style={{ width: '100%', padding: '1rem', fontSize: '1.1rem' }}
            onClick={handleCheckout}
            disabled={checkingOut}
          >
            {checkingOut ? 'Processing...' : <><CreditCard size={20} /> Secure Checkout</>}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Cart;
