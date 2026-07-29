import { useContext, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Boxes,
  CheckCircle,
  ChevronRight,
  ClipboardList,
  Edit3,
  ExternalLink,
  Minus,
  Package,
  Plus,
  Ruler,
  ShieldCheck,
  ShoppingCart,
  Sliders,
  Tag,
  Truck,
  XCircle,
} from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import { CartContext } from '../context/CartContext';
import api from '../services/api';
import axios from 'axios';
import BlenderControls from '../components/blender/BlenderControls';
import BlenderViewer from '../components/blender/BlenderViewer';
import SlotOrderPanel from '../components/blender/SlotOrderPanel';

const getAnalyticsSessionId = () => {
  const key = 'dnf_guest_session_id';
  const existing = localStorage.getItem(key);
  if (existing) return existing;

  const id = window.crypto?.randomUUID?.() || `guest-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  localStorage.setItem(key, id);
  return id;
};

const trackProductEngagement = (productId, interactionType, startedAt, durationSeconds = 0) => {
  if (!productId) return;

  const payload = {
    product_id: productId,
    session_id: getAnalyticsSessionId(),
    interaction_type: interactionType,
    view_started_at: startedAt?.toISOString?.() || null,
    view_ended_at: new Date().toISOString(),
    duration_seconds: Math.max(0, Math.round(durationSeconds)),
  };
  const token = localStorage.getItem('token');
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  fetch(`${api.defaults.baseURL}/analytics/engagement`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
    keepalive: true,
  }).catch(() => {
    // Analytics should never interrupt browsing or ordering.
  });
};

const ProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useContext(AuthContext);
  const { addToCart } = useContext(CartContext);
  const isAdminRole = user?.role === 'admin' || user?.role === 'super_admin';

  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [selectedConfig, setSelectedConfig] = useState({});
  const [adding, setAdding] = useState(false);

  const [schema, setSchema] = useState(null);
  const [modelUrl, setModelUrl] = useState(null);
  const [isBlenderLoading, setIsBlenderLoading] = useState(false);

  // ── Slot Kit State ──────────────────────────────────────────────────
  // slots: { 'Slot.001': { paramId: value, ... }, ... }
  const [slots, setSlots] = useState({});
  const [slotUrls, setSlotUrls] = useState({});
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [addingKit, setAddingKit] = useState(false);
  const [isAddingToSlot, setIsAddingToSlot] = useState(false);

  useEffect(() => {
    let mounted = true;
    let trackedProduct = null;
    let flushed = false;
    const startedAt = new Date();
    const startedAtMs = Date.now();

    const flushEngagement = () => {
      if (!trackedProduct || flushed) return;
      flushed = true;
      const durationSeconds = (Date.now() - startedAtMs) / 1000;
      trackProductEngagement(trackedProduct.id, 'page_view', startedAt, durationSeconds);
      if (trackedProduct.description && durationSeconds >= 3) {
        trackProductEngagement(trackedProduct.id, 'description_view', startedAt, Math.min(durationSeconds, 180));
      }
    };

    const fetchProduct = async () => {
      setLoading(true);
      setError('');
      setActiveImage(0);
      setQuantity(1);
      setSelectedConfig({});

      try {
        const productRes = await api.get(`/products/${id}`);
        if (!mounted) return;

        trackedProduct = productRes.data;
        setProduct(productRes.data);

        const allProductsRes = await api.get('/products/');
        if (!mounted) return;

        const sameCategory = allProductsRes.data
          .filter((item) => item.id !== productRes.data.id && item.category_id === productRes.data.category_id)
          .slice(0, 4);
        const fallback = allProductsRes.data
          .filter((item) => item.id !== productRes.data.id)
          .slice(0, 4);

        setRelatedProducts(sameCategory.length > 0 ? sameCategory : fallback);
      } catch (e) {
        console.error(e);
        if (mounted) setError(e.response?.data?.detail || 'Unable to load this product.');
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchProduct();
    window.addEventListener('pagehide', flushEngagement);

    return () => {
      mounted = false;
      window.removeEventListener('pagehide', flushEngagement);
      flushEngagement();
    };
  }, [id]);

  const images = useMemo(() => product?.images?.filter(Boolean) || [], [product]);
  const activeImageSrc = images[activeImage];
  const isInStock = Number(product?.stock_amount || 0) > 0;
  const maxQuantity = Math.max(Number(product?.stock_amount || 1), 1);
  const productConfigurations = product?.configurations || [];

  useEffect(() => {
    if (!product) return;
    const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';
    const fetchSchema = async () => {
      try {
        const res = await axios.get(`${API_BASE}/blender/models/${product.id}/schema?t=${Date.now()}`);
        setSchema(res.data);
      } catch (err) {
        setSchema(null);
      }
    };
    fetchSchema();
  }, [product]);

  const pollJobStatus = async (jobId) => {
    const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';
    try {
      const res = await axios.get(`${API_BASE}/blender/jobs/${jobId}`);
      if (res.data.status === 'completed') {
        setModelUrl(`${API_BASE}${res.data.modelUrl}`);
        setIsBlenderLoading(false);
      } else if (res.data.status === 'failed') {
        setIsBlenderLoading(false);
      } else {
        setTimeout(() => pollJobStatus(jobId), 1500);
      }
    } catch (err) {
      setIsBlenderLoading(false);
    }
  };

  const handleGenerate = async (parameters) => {
    setIsBlenderLoading(true);
    const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';
    try {
      const res = await axios.post(`${API_BASE}/blender/models/${product.id}/generate`, {
        parameters,
      });
      if (res.data.status === 'completed') {
        setModelUrl(`${API_BASE}${res.data.modelUrl}`);
        setIsBlenderLoading(false);
      } else {
        pollJobStatus(res.data.jobId);
      }
    } catch (err) {
      setIsBlenderLoading(false);
    }
  };

  // Schema is read-only on the product page — all configuration happens at /customize/:id

  // ── Slot Kit Handlers ───────────────────────────────────────────────
  const getSlotNames = () => {
    const prefix = schema?.slotPrefix || 'Slot.';
    const count = schema?.slotCount ?? 30;
    return Array.from({ length: count }, (_, i) => `${prefix}${String(i + 1).padStart(3, '0')}`);
  };

  const getNextEmptySlot = (currentSlots) => {
    const names = getSlotNames();
    return names.find((n) => !currentSlots[n]) || null;
  };

  const generateModelUrl = async (parameters) => {
    const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';
    const res = await axios.post(`${API_BASE}/blender/models/${product.id}/generate`, {
      parameters,
    });
    if (res.data.status === 'completed') {
      return `${API_BASE}${res.data.modelUrl}`;
    }
    const jobId = res.data.jobId;
    return new Promise((resolve, reject) => {
      const poll = async () => {
        try {
          const jobRes = await axios.get(`${API_BASE}/blender/jobs/${jobId}`);
          if (jobRes.data.status === 'completed') {
            resolve(`${API_BASE}${jobRes.data.modelUrl}`);
          } else if (jobRes.data.status === 'failed') {
            reject(new Error(jobRes.data.error || 'Model generation failed.'));
          } else {
            setTimeout(poll, 1500);
          }
        } catch (err) {
          reject(err);
        }
      };
      setTimeout(poll, 1500);
    });
  };

  const handleAddToSlot = async (params) => {
    if (!selectedSlot) return;
    setIsAddingToSlot(true);
    try {
      const url = await generateModelUrl(params);
      setSlotUrls((prev) => ({ ...prev, [selectedSlot]: url }));
      setModelUrl(url);

      setSlots((prev) => {
        const next = { ...prev, [selectedSlot]: params };
        // Auto-advance to the next empty slot
        const nextEmpty = getNextEmptySlot(next);
        setSelectedSlot(nextEmpty);
        return next;
      });
    } catch (err) {
      console.error("Failed to generate model for slot placement:", err);
    } finally {
      setIsAddingToSlot(false);
    }
  };

  useEffect(() => {
    if (schema) {
      const nextEmpty = getNextEmptySlot(slots);
      setSelectedSlot(nextEmpty);
    }
  }, [schema]);

  const handleRemoveSlot = (slotName) => {
    setSlots((prev) => {
      const next = { ...prev };
      delete next[slotName];
      return next;
    });
    setSlotUrls((prev) => {
      const next = { ...prev };
      delete next[slotName];
      return next;
    });
    setSelectedSlot(slotName);
  };

  const handleSlotClick = (objectName) => {
    // If the clicked object is a filled slot drill → remove it
    if (slots[objectName]) {
      handleRemoveSlot(objectName);
      return;
    }
    // If it matches the slot prefix pattern → select it
    const prefix = schema?.slotPrefix || 'Slot.';
    if (objectName && objectName.startsWith(prefix)) {
      setSelectedSlot(objectName);
    }
  };

  const handleProceedToOrder = async () => {
    if (!product || Object.keys(slots).length === 0) return;
    if (!user) {
      navigate('/login', { state: { returnTo: location.pathname } });
      return;
    }
    setAddingKit(true);
    try {
      // Kit is one cart item; slot config goes into the configuration metadata
      await addToCart(product.id, 1, { kit_slots: slots });
    } finally {
      setAddingKit(false);
    }
  };

  const handleConfigChange = (fieldName, value) => {
    setSelectedConfig((current) => ({
      ...current,
      [fieldName]: value,
    }));
  };

  const handleOpenCustomization = () => {
    if (product) {
      trackProductEngagement(product.id, 'customization_start', new Date(), 1);
      if (product.model_3d_url || product.configurable) {
        trackProductEngagement(product.id, '3d_view', new Date(), 1);
      }
      navigate(`/customize/${product.id}`);
    } else {
      navigate('/customize');
    }
  };

  const handleAddToCart = async () => {
    if (!product || !isInStock || isAdminRole) return;

    if (!user) {
      navigate('/login', {
        state: {
          returnTo: location.pathname,
          returnState: {
            pendingCart: {
              productId: product.id,
              quantity,
              configuration: Object.keys(selectedConfig).length ? selectedConfig : null,
            },
          },
        },
      });
      return;
    }

    setAdding(true);
    try {
      await addToCart(product.id, quantity, Object.keys(selectedConfig).length ? selectedConfig : null);
    } finally {
      setAdding(false);
    }
  };

  useEffect(() => {
    const pendingCart = location.state?.pendingCart;
    if (!user || !product || !pendingCart || pendingCart.productId !== product.id) return;

    addToCart(pendingCart.productId, pendingCart.quantity || 1, pendingCart.configuration || null);
    navigate(location.pathname, { replace: true, state: null });
  }, [addToCart, location.pathname, location.state, navigate, product, user]);

  if (loading) {
    return (
      <div className="product-page product-page-loading">
        <div className="product-skeleton product-skeleton-media" />
        <div className="product-skeleton-stack">
          <div className="product-skeleton product-skeleton-title" />
          <div className="product-skeleton product-skeleton-line" />
          <div className="product-skeleton product-skeleton-line short" />
          <div className="product-skeleton product-skeleton-panel" />
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="product-empty-state">
        <Package size={52} />
        <h2>Product not found</h2>
        <p>{error || 'This product is unavailable or may have been removed.'}</p>
        <button className="btn btn-primary" onClick={() => navigate('/categories')}>
          Browse catalog <ChevronRight size={18} />
        </button>
      </div>
    );
  }

  return (
    <div className="product-page animate-fade-in">
      <button className="product-back-button" onClick={() => navigate(-1)}>
        <ArrowLeft size={18} /> Back to catalog
      </button>

      <section className="product-hero">
        <div className="product-gallery">
          <div className="product-main-image">
            {activeImageSrc ? (
              <img src={activeImageSrc} alt={product.name} />
            ) : (
              <div className="product-image-fallback">
                <Package size={72} />
                <span>Product image pending</span>
              </div>
            )}
            <div className={`product-stock-ribbon ${isInStock ? 'in-stock' : 'out-stock'}`}>
              {isInStock ? <CheckCircle size={16} /> : <XCircle size={16} />}
              {isInStock ? `${product.stock_amount} in stock` : 'Out of stock'}
            </div>
          </div>

          {images.length > 1 && (
            <div className="product-thumbnails">
              {images.map((image, index) => (
                <button
                  key={`${image}-${index}`}
                  className={`product-thumbnail ${activeImage === index ? 'active' : ''}`}
                  onClick={() => setActiveImage(index)}
                  type="button"
                  aria-label={`View product image ${index + 1}`}
                >
                  <img src={image} alt={`${product.name} view ${index + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="product-summary">
          <div className="product-kicker">
            <span><Tag size={15} /> {product.sku || `PRODUCT-${product.id}`}</span>
            {product.configurable && <span><Ruler size={15} /> Configurable</span>}
          </div>

          <h1>{product.name}</h1>

          <p className="product-lead">
            {product.description || 'A precision product from the DNF Trading catalog, ready for clinical and operational workflows.'}
          </p>

          <div className="product-price-row">
            <div>
              <span className="product-price-label">Unit price</span>
              <strong>${Number(product.base_price || 0).toFixed(2)}</strong>
            </div>
            <div className={`product-availability ${isInStock ? 'available' : 'unavailable'}`}>
              {isInStock ? <CheckCircle size={18} /> : <XCircle size={18} />}
              {isInStock ? 'Available now' : 'Restock required'}
            </div>
          </div>

          {productConfigurations.length > 0 && (
            <div className="product-configurator">
              <div className="product-section-title">
                <Layers size={18} />
                Product options
              </div>

              <div className="product-config-grid">
                {productConfigurations.map((config) => (
                  <label key={config.id} className="product-config-field">
                    <span>{config.field_name}</span>
                    {config.field_type === 'dropdown' && config.options?.length ? (
                      <select
                        className="input-field"
                        value={selectedConfig[config.field_name] || ''}
                        onChange={(e) => handleConfigChange(config.field_name, e.target.value)}
                      >
                        <option value="">Select {config.field_name}</option>
                        {config.options.map((option) => (
                          <option key={option} value={option}>{option}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        className="input-field"
                        type={config.field_type === 'number' ? 'number' : 'text'}
                        value={selectedConfig[config.field_name] || ''}
                        onChange={(e) => handleConfigChange(config.field_name, e.target.value)}
                        placeholder={`Enter ${config.field_name}`}
                      />
                    )}
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="product-actions">
            {!isAdminRole && (
              <div className="product-purchase-row">
                <div className="quantity-control" aria-label="Quantity">
                  <button
                    type="button"
                    onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                    disabled={quantity <= 1}
                    title="Decrease quantity"
                  >
                    <Minus size={16} />
                  </button>
                  <span>{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((current) => Math.min(maxQuantity, current + 1))}
                    disabled={!isInStock || quantity >= maxQuantity}
                    title="Increase quantity"
                  >
                    <Plus size={16} />
                  </button>
                </div>

                <button
                  className="btn btn-primary product-primary-action"
                  onClick={handleAddToCart}
                  disabled={!isInStock || adding}
                >
                  <ShoppingCart size={20} />
                  {adding ? 'Adding...' : isInStock ? 'Add to cart' : 'Out of stock'}
                </button>
              </div>
            )}

            {isAdminRole && (
              <button
                className="btn btn-secondary product-secondary-action"
                onClick={handleOpenCustomization}
              >
                <Edit3 size={18} /> Configure in 3D Studio
              </button>
            )}

            {product.model_3d_url && (
              <a
                className="btn btn-secondary product-secondary-action"
                href={product.model_3d_url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackProductEngagement(product.id, '3d_view', new Date(), 1)}
              >
                <ExternalLink size={18} /> View model source
              </a>
            )}
          </div>
        </div>
      </section>

      {schema && (
        <section className="product-info-grid" style={{ marginTop: '2rem' }}>
          <div className="product-info-panel" style={{ gridColumn: '1 / -1', padding: 0, position: 'relative', overflow: 'hidden' }}>
            <div style={{ width: '100%', height: '600px' }}>
              <BlenderViewer
                modelUrl={modelUrl}
                globalScale={schema?.globalScale || 1.0}
                filledSlots={slots}
                slotUrls={slotUrls}
                generatableObjectName={schema?.generatableObjectName || null}
                slotDrillZOffset={schema?.slotDrillZOffset ?? 0}
                selectedSlot={selectedSlot}
                onSlotClick={handleSlotClick}
                slotPrefix={schema?.slotPrefix || 'Slot.'}
              />
            </div>

            {/* Controls overlay — no isAdmin/onSchemaUpdate; config-only via /customize/:id */}
            <div style={{ position: 'absolute', top: '20px', right: '20px', zIndex: 10, width: '340px', background: 'rgba(30, 30, 30, 0.85)', backdropFilter: 'blur(10px)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', maxHeight: '560px', overflowY: 'auto' }}>
              <div style={{ padding: '15px', borderBottom: '1px solid rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', gap: '8px', color: 'white', fontWeight: 'bold' }}>
                <Sliders size={18} /> {isAdminRole ? 'Preview Controls' : 'Customization Options'}
              </div>
              <div style={{ padding: '15px' }}>
                {isBlenderLoading && <div style={{ marginBottom: '10px', fontWeight: 'bold', color: '#fff' }}>Generating model...</div>}
                <BlenderControls
                  schema={schema}
                  onGenerate={handleGenerate}
                  isLoading={isBlenderLoading || isAddingToSlot}
                  onAddToSlot={handleAddToSlot}
                  selectedSlot={selectedSlot}
                />
              </div>
            </div>
          </div>

          {/* Slot Kit Panel — always shown when there is a schema */}
          {!isAdminRole && (
            <div style={{ gridColumn: '1 / -1' }}>
              <SlotOrderPanel
                schema={schema}
                slots={slots}
                selectedSlot={selectedSlot}
                onSelectSlot={setSelectedSlot}
                onRemoveSlot={handleRemoveSlot}
                onProceedToOrder={handleProceedToOrder}
                isAdding={addingKit}
              />
            </div>
          )}
        </section>
      )}

      <section className="product-info-grid">
        <div className="product-info-panel">
          <div className="product-section-title">
            <ClipboardList size={18} />
            Product overview
          </div>
          <p>{product.description || 'No additional description has been added yet.'}</p>
        </div>

        <div className="product-info-panel">
          <div className="product-section-title">
            <Boxes size={18} />
            Inventory details
          </div>
          <dl className="product-spec-list">
            <div>
              <dt>SKU</dt>
              <dd>{product.sku || 'Not assigned'}</dd>
            </div>
            <div>
              <dt>Category ID</dt>
              <dd>{product.category_id || 'Uncategorized'}</dd>
            </div>
            <div>
              <dt>Stock</dt>
              <dd>{product.stock_amount}</dd>
            </div>
            <div>
              <dt>Configurations</dt>
              <dd>{productConfigurations.length || 'None'}</dd>
            </div>
          </dl>
        </div>

        <div className="product-info-panel product-trust-panel">
          <div><ShieldCheck size={22} /> Clinical-grade catalog data</div>
          <div><Truck size={22} /> Ready for order workflow</div>
          <div><Package size={22} /> Product-specific images and options</div>
        </div>
      </section>

      {relatedProducts.length > 0 && (
        <section className="product-related-section">
          <div className="product-related-header">
            <div>
              <h2>Related products</h2>
              <p>Keep exploring products from this catalog.</p>
            </div>
            <button className="btn btn-secondary" onClick={() => navigate('/categories')}>
              Browse all <ChevronRight size={18} />
            </button>
          </div>

          <div className="product-related-grid">
            {relatedProducts.map((item) => (
              <button
                key={item.id}
                className="product-related-card"
                onClick={() => navigate(`/products/${item.id}`)}
                type="button"
              >
                <div className="product-related-image">
                  {item.images?.[0] ? <img src={item.images[0]} alt={item.name} /> : <Package size={34} />}
                </div>
                <div>
                  <h3>{item.name}</h3>
                  <p>{item.sku || `PRODUCT-${item.id}`}</p>
                  <strong>${Number(item.base_price || 0).toFixed(2)}</strong>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default ProductDetails;
