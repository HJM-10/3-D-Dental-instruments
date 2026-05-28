import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { CartContext } from '../context/CartContext';
import api from '../services/api';
import { ArrowLeft, ShoppingCart, Package, Edit3, CheckCircle, XCircle } from 'lucide-react';

const ProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useContext(CartContext);
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => {
    fetchProduct();
  }, [id]);

  const fetchProduct = async () => {
    try {
      const res = await api.get(`/products/${id}`);
      setProduct(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div style={{ padding: '2rem', textAlign: 'center' }}>Loading product details...</div>;
  if (!product) return <div style={{ padding: '2rem', textAlign: 'center' }}>Product not found.</div>;

  return (
    <div className="animate-fade-in" style={{ paddingBottom: '4rem' }}>
      
      <button className="btn btn-secondary" onClick={() => navigate(-1)} style={{ marginBottom: '2rem', padding: '0.5rem 1rem' }}>
        <ArrowLeft size={16} /> Back
      </button>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '3rem', md: { gridTemplateColumns: '1fr 1fr' } }} className="md:grid-cols-2">
        
        {/* Left Side: Image Gallery */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ 
            background: 'var(--bg-base)', 
            borderRadius: '1rem', 
            height: '400px', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            overflow: 'hidden' 
          }}>
            {product.images && product.images.length > 0 ? (
              <img src={product.images[activeImage]} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <Package size={64} style={{ color: 'var(--primary-color)', opacity: 0.5 }} />
            )}
          </div>
          
          {/* Thumbnails */}
          {product.images && product.images.length > 1 && (
            <div className="hide-scrollbar" style={{ display: 'flex', gap: '1rem', overflowX: 'auto', paddingBottom: '0.5rem' }}>
              {product.images.map((img, idx) => (
                <div 
                  key={idx} 
                  onClick={() => setActiveImage(idx)}
                  style={{ 
                    width: '80px', 
                    height: '80px', 
                    borderRadius: '0.5rem', 
                    overflow: 'hidden', 
                    cursor: 'pointer',
                    border: activeImage === idx ? '2px solid var(--primary-color)' : '2px solid transparent',
                    flexShrink: 0
                  }}
                >
                  <img src={img} alt={`${product.name} ${idx}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Side: Details */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div>
            <h1 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '0.5rem' }}>{product.name}</h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', color: 'var(--text-muted)' }}>
              <span style={{ fontFamily: 'monospace' }}>SKU: {product.sku || 'N/A'}</span>
              <span>•</span>
              {product.stock_amount > 0 ? (
                <span style={{ color: '#10b981', display: 'flex', alignItems: 'center', gap: '0.25rem' }}><CheckCircle size={16} /> In Stock ({product.stock_amount})</span>
              ) : (
                <span style={{ color: '#ef4444', display: 'flex', alignItems: 'center', gap: '0.25rem' }}><XCircle size={16} /> Out of Stock</span>
              )}
            </div>
          </div>

          <div style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--primary-color)' }}>
            ${product.base_price.toFixed(2)}
          </div>

          <div className="card" style={{ padding: '1.5rem', background: 'var(--bg-base)' }}>
            <h3 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>Description</h3>
            <p style={{ color: 'var(--text-muted)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
              {product.description || 'No detailed description available for this product.'}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '1rem', marginTop: 'auto' }}>
            {user?.role !== 'admin' && (
              <button 
                className="btn btn-primary" 
                onClick={() => addToCart(product.id, 1)} 
                disabled={product.stock_amount === 0}
                style={{ flex: 1, padding: '1rem', fontSize: '1.1rem', display: 'flex', justifyContent: 'center', gap: '0.5rem' }}
              >
                <ShoppingCart size={20} /> {product.stock_amount > 0 ? 'Add to Cart' : 'Out of Stock'}
              </button>
            )}
            <button 
              className="btn btn-secondary" 
              onClick={() => navigate('/customize')} 
              style={{ flex: 1, padding: '1rem', fontSize: '1.1rem', display: 'flex', justifyContent: 'center', gap: '0.5rem' }}
            >
              <Edit3 size={20} /> 3D Customize
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default ProductDetails;
