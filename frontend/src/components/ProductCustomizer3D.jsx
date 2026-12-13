import React, { useState, useRef, useEffect, useContext } from 'react';
import { Upload, Sliders, Settings } from 'lucide-react';
import api from '../services/api';
import BlenderControls from './blender/BlenderControls';
import BlenderViewer from './blender/BlenderViewer';
import SlotOrderPanel from './blender/SlotOrderPanel';
import { INSTRUMENT_OPTIONS } from './instrumentOptions';
import { AuthContext } from '../context/AuthContext';
import { useParams, Navigate } from 'react-router-dom';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: 'center', height: '100%', width: '100%',
          background: 'rgba(127,29,29,0.2)', color: '#f87171', padding: '1rem', overflow: 'auto'
        }}>
          <h2 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '0.5rem' }}>3D Render Error</h2>
          <p style={{ fontSize: '0.875rem' }}>{this.state.error?.message}</p>
          <pre style={{ fontSize: '0.75rem', marginTop: '0.5rem', opacity: 0.7, whiteSpace: 'pre-wrap' }}>
            {this.state.error?.stack}
          </pre>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function ProductCustomizer3D() {
  const { id } = useParams();
  return id ? <Customizer key={id} id={id} /> : <Navigate to="/categories" replace />;
}

function Customizer({ id }) {
  const { user } = useContext(AuthContext);
  const isAdminRole = user?.role === 'admin' || user?.role === 'super_admin';

  const [modelUrl, setModelUrl] = useState(null);
  const [schema, setSchema] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [previewParameters, setPreviewParameters] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState('');
  const globalScale = schema?.globalScale ?? 1;
  const fileInputRef = useRef(null);

  const [selectedSlot, setSelectedSlot] = useState(null);
  const [filledSlots, setFilledSlots] = useState({});
  const [slotUrls, setSlotUrls] = useState({});
  const [lightingIntensity, setLightingIntensity] = useState(1.0);
  const [submitting, setSubmitting] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const generation = useRef(0);
  useEffect(() => () => { generation.current++; }, []);
  useEffect(() => () => {
    if (modelUrl?.startsWith('blob:')) URL.revokeObjectURL(modelUrl);
  }, [modelUrl]);

  const API_BASE = api.defaults.baseURL;

  const handleAddToSlot = (params) => {
    if (!selectedSlot) return;
    
    const next = { ...filledSlots, [selectedSlot]: params };
    setFilledSlots(next);
    const count = schema.slotCount ?? 30;
    const prefix = schema.slotPrefix || 'Slot.';
    const current = Number(selectedSlot.slice(prefix.length)) || 1;
    for (let i = 0; i < count; i++) {
      const slot = prefix + String((current + i) % count + 1).padStart(3, '0');
      if (!next[slot]) {
        setSelectedSlot(slot);
        break;
      }
    }

    if (modelUrl) {
      setSlotUrls(prev => ({ ...prev, [selectedSlot]: modelUrl }));
    }
  };

  const handleRequestQuote = async () => {
    if (Object.keys(filledSlots).length === 0) {
      alert("Please configure at least one slot first.");
      return;
    }

    const displaySlots = {};
    for (const [slotName, params] of Object.entries(filledSlots)) {
      displaySlots[slotName] = {};
      for (const { field_name: name } of INSTRUMENT_OPTIONS) {
        if (params[name]) displaySlots[slotName][name] = params[name];
      }
      for (const input of schema?.inputs || []) {
        if (input.hidden) continue;
        const raw = params[input.id];
        if (raw === undefined || raw === null) continue;
        
        const unitKey = input.unit || 'none';
        const suffix = unitKey === 'm' ? ' m' : unitKey === 'cm' ? ' cm' : unitKey === 'mm' ? ' mm' : unitKey === 'in' ? ' in' : unitKey === 'ft' ? ' ft' : unitKey === 'rad' ? ' rad' : unitKey === 'deg' ? '°' : '';
        const scaler = unitKey === 'none' ? 1 : (
          unitKey === 'm' ? 1 :
          unitKey === 'cm' ? 100 :
          unitKey === 'mm' ? 1000 :
          unitKey === 'in' ? 39.3701 :
          unitKey === 'ft' ? 3.28084 :
          unitKey === 'deg' ? 57.2957795 : 1
        );
        let displayVal;
        if (typeof raw === 'number') {
          displayVal = Number((raw * scaler).toPrecision(7)) + suffix;
        } else {
          displayVal = String(raw);
        }
        const label = Object.hasOwn(displaySlots[slotName], input.name)
          ? `${input.name} (${input.id})` : input.name;
        displaySlots[slotName][label] = displayVal;
      }
    }
    
    if (submitting) return;
    setSubmitting(true);
    try {
      await api.post(`/orders/custom`, {
        product_id: parseInt(id),
        slots: filledSlots,
        display_slots: displaySlots
      });
      setShowSuccessModal(true);
      setFilledSlots({});
      setSlotUrls({});
      setSelectedSlot(null);
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = '';
    generation.current++;
    setIsGenerating(false);
    if (file.name.toLowerCase().endsWith('.blend')) {
      setIsUploading(true);
      setError('');

      const formData = new FormData();
      formData.append('file', file);
      try {
        await api.post(`/blender/models/${id}/template`, formData);
        setModelUrl(null);
        setPreviewParameters(null);
        setFilledSlots({});
        setSlotUrls({});
        setSelectedSlot(null);
        const res = await api.get(`/blender/models/${id}/schema`);
        setLightingIntensity(res.data.defaultLightingIntensity ?? 1);
        setSchema(res.data);
      } catch (err) {
        setError(err.response?.data?.detail || 'Failed to upload and parse .blend template.');
      } finally {
        setIsUploading(false);
      }
    } else {
      setError('Local preview only. Upload a .blend file to publish controls.');
      const url = URL.createObjectURL(file);
      setModelUrl(url);
      setSchema(null);
    }
  };

  const handleGenerate = async (parameters, defaults) => {
    const ticket = ++generation.current;
    setIsGenerating(true);
    setError('');
    try {
      if (defaults) {
        await api.put(`/blender/models/${id}/schema`, defaults);
        setSchema(defaults);
      }
      let { data } = await api.post(`/blender/models/${id}/generate`, { parameters });
      const jobId = data.jobId;
      const deadline = Date.now() + 600000;
      while (data.status === 'queued' || data.status === 'processing') {
        if (Date.now() > deadline) throw new Error('Preview timed out. Retry generation.');
        await new Promise(resolve => setTimeout(resolve, 1500));
        if (ticket !== generation.current) return;
        data = (await api.get(`/blender/jobs/${jobId}`)).data;
      }
      if (ticket !== generation.current) return;
      if (data.status !== 'completed') throw new Error(data.error || 'Model generation failed.');
      setModelUrl(`${API_BASE}${data.modelUrl}`);
      setPreviewParameters(parameters);
    } catch (err) {
      if (ticket === generation.current) setError(err.response?.data?.detail || err.message);
    } finally {
      if (ticket === generation.current) setIsGenerating(false);
    }
  };

  const handleSchemaUpdate = setSchema;

  useEffect(() => {
    let active = true;
    const fetchData = async () => {
      try {
        const prodRes = await api.get(`/products/${id}`);
        if (!active) return;
        if (prodRes.data.model_3d_url) {
          const url = prodRes.data.model_3d_url.startsWith('http')
            ? prodRes.data.model_3d_url
            : `${API_BASE}${prodRes.data.model_3d_url}`;
          setModelUrl(url);
        }
      } catch (err) {
        console.error('Could not fetch product:', err);
      }
      try {
        const res = await api.get(`/blender/models/${id}/schema`, { optionalSchema: true });
        if (!active) return;
        setLightingIntensity(res.data.defaultLightingIntensity ?? 1);
        setSchema(res.data);
      } catch (err) {
        if (active && err.response?.status !== 404) setError('Unable to load template controls.');
      }
    };
    fetchData();
    return () => { active = false; };
  }, [id, API_BASE]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100%', gap: '2rem', paddingBottom: '3rem' }}>
      {/* Top Section: 3D Viewer & Controls */}
      <div className="instrument-workspace">
      <div style={{
        flex: 1,
        position: 'relative',
        background: 'var(--bg-deep)',
        borderRadius: '0.75rem',
        overflow: 'hidden',
        minHeight: 0,
      }}>
        {(!schema && !modelUrl) ? (
          isAdminRole ? (
            <div style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              justifyContent: 'center', height: '100%', textAlign: 'center', padding: '2rem',
            }}>
              <Upload style={{ width: '4rem', height: '4rem', marginBottom: '1rem', color: '#64748b', opacity: 0.5 }} />
              <h2 style={{ fontSize: '1.25rem', fontWeight: 500, marginBottom: '0.5rem', color: '#cbd5e1' }}>
                Upload 3D Template
              </h2>
              <p style={{ color: '#64748b', marginBottom: '1.5rem', maxWidth: '28rem', fontSize: '0.875rem' }}>
                Upload a .blend file with Geometry Nodes to extract schema, or upload a .glb to view directly.
              </p>
              {error && (
                <div style={{ marginBottom: '1rem', color: '#f87171', background: 'rgba(127,29,29,0.2)', padding: '0.75rem', borderRadius: '0.375rem' }}>
                  {error}
                </div>
              )}
              <button onClick={() => fileInputRef.current?.click()} disabled={isUploading} className="btn btn-primary">
                {isUploading ? 'Extracting Schema...' : 'Select File (.blend, .glb)'}
              </button>
              <input type="file" accept=".blend,.glb,.gltf" ref={fileInputRef} style={{ display: 'none' }} onChange={handleFileUpload} />
            </div>
          ) : (
            <div style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              justifyContent: 'center', height: '100%', textAlign: 'center', padding: '2rem',
            }}>
              <Settings style={{ width: '4rem', height: '4rem', marginBottom: '1rem', color: '#64748b', opacity: 0.5 }} />
              <h2 style={{ fontSize: '1.25rem', fontWeight: 500, marginBottom: '0.5rem', color: '#cbd5e1' }}>
                3D Model Unavailable
              </h2>
              <p style={{ color: '#64748b', marginBottom: '1.5rem', maxWidth: '28rem', fontSize: '0.875rem' }}>
                The 3D customization model for this product has not been set up yet.
              </p>
            </div>
          )
        ) : (
          <>
            {isGenerating && (
              <div style={{
                position: 'absolute', inset: 0, zIndex: 10,
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                background: 'rgba(15,23,42,0.7)', backdropFilter: 'blur(4px)',
              }}>
                <div style={{
                  width: '3rem', height: '3rem',
                  border: '4px solid var(--brand-primary)', borderTopColor: 'transparent',
                  borderRadius: '50%', animation: 'spin 0.8s linear infinite',
                }} />
                <p style={{ marginTop: '1rem', fontWeight: 600, color: '#fff' }}>Generating via Blender...</p>
              </div>
            )}
            {error && (
              <div style={{
                position: 'absolute', top: '1rem', left: '50%', transform: 'translateX(-50%)', zIndex: 20,
                background: 'rgba(127,29,29,0.9)', color: '#f87171', padding: '0.75rem 1.5rem', borderRadius: '0.5rem',
                boxShadow: '0 4px 6px rgba(0,0,0,0.3)', fontWeight: 'bold'
              }}>
                {error}
              </div>
            )}
            <div style={{ position: 'absolute', inset: 0 }}>
              <ErrorBoundary>
                <BlenderViewer 
                  modelUrl={modelUrl} 
                  globalScale={globalScale} 
                  filledSlots={filledSlots}
                  slotUrls={slotUrls}
                  selectedSlot={selectedSlot}
                  onSlotClick={setSelectedSlot}
                  generatableObjectName={schema?.generatableObjectName}
                  slotDrillZOffset={schema?.slotDrillZOffset}
                  slotPrefix={schema?.slotPrefix}
                  lightingIntensity={lightingIntensity}
                  schema={schema}
                />
              </ErrorBoundary>
            </div>
            {isAdminRole && (
              <button
                disabled={isUploading}
                onClick={() => fileInputRef.current?.click()}
                style={{
                  position: 'absolute', top: '1rem', left: '1rem', zIndex: 20,
                  padding: '0.5rem 1rem', background: 'rgba(15,23,42,0.8)',
                  backdropFilter: 'blur(4px)', fontSize: '0.75rem', borderRadius: '0.375rem',
                  border: '1px solid #475569', color: '#e2e8f0', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: '0.5rem',
                }}
              >
                <Upload size={14} /> Replace File
              </button>
            )}
            <input type="file" accept=".blend,.glb,.gltf" ref={fileInputRef} style={{ display: 'none' }} onChange={handleFileUpload} />
          </>
        )}
      </div>

      {(schema || isAdminRole) && (
        <div className="card" style={{
          minWidth: 0, display: 'flex',
          flexDirection: 'column', height: '100%', overflow: 'hidden', padding: 0,
        }}>
          <div style={{ padding: '1rem', borderBottom: '1px solid var(--glass-border-subtle)', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ padding: '0.5rem', background: 'rgba(59,130,246,0.1)', borderRadius: '0.5rem', border: '1px solid rgba(59,130,246,0.2)' }}>
              <Sliders style={{ width: '1.25rem', height: '1.25rem', color: '#3b82f6' }} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>Customization</h2>
              <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)' }}>Configure geometry parameters</p>
            </div>
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: '1rem' }}>
            {!schema ? (
              <div style={{
                color: 'var(--text-muted)', background: 'var(--bg-surface)', padding: '1rem',
                borderRadius: '0.5rem', border: '1px dashed var(--glass-border-subtle)',
                fontSize: '0.875rem', display: 'flex', alignItems: 'flex-start', gap: '0.75rem',
              }}>
                <Settings style={{ width: '1.25rem', height: '1.25rem', flexShrink: 0, color: '#94a3b8' }} />
                <p style={{ margin: 0 }}>No customizable parameters detected. Upload a valid .blend template.</p>
              </div>
            ) : (
              <BlenderControls key={schema.template || id}
                schema={schema}
                previewParameters={previewParameters}
                onGenerate={handleGenerate}
                isLoading={isGenerating}
                isAdmin={isAdminRole}
                onSchemaUpdate={handleSchemaUpdate}
                selectedSlot={selectedSlot}
                onAddToSlot={handleAddToSlot}
                lightingIntensity={lightingIntensity}
                onLightingIntensityChange={setLightingIntensity}
              />
            )}
          </div>
        </div>
      )}
      </div>

      {/* Slot Order Panel Section */}
      {schema && !isAdminRole && (
        <div style={{ flexShrink: 0, marginTop: '1rem' }}>
          <SlotOrderPanel
            schema={schema}
            slots={filledSlots}
            selectedSlot={selectedSlot}
            onSelectSlot={setSelectedSlot}
            onRemoveSlot={(slot) => {
              setFilledSlots(prev => {
                const next = { ...prev };
                delete next[slot];
                return next;
              });
              if (selectedSlot === slot) setSelectedSlot(null);
            }}
            isAdding={submitting}
            onProceedToOrder={handleRequestQuote}
          />
        </div>
      )}

      {/* Success Modal */}
      {showSuccessModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0, 0, 0, 0.5)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999
        }}>
          <div className="card" style={{ padding: '2rem', textAlign: 'center', maxWidth: '400px', margin: '0 1rem' }}>
            <div style={{
              width: '3rem', height: '3rem', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.1)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem', color: '#10b981'
            }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                <polyline points="22 4 12 14.01 9 11.01"></polyline>
              </svg>
            </div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
              Request Sent Successfully!
            </h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
              Your custom kit configuration has been submitted. Our admin team will review your order and get back to you with a quote shortly.
            </p>
            <button className="btn btn-primary" onClick={() => setShowSuccessModal(false)} style={{ width: '100%' }}>
              Continue
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
