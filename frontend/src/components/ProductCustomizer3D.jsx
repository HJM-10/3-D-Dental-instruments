import React, { useState, useRef, useEffect, useContext } from 'react';
import { Upload, Sliders, Settings } from 'lucide-react';
import axios from 'axios';
import BlenderControls from './blender/BlenderControls';
import BlenderViewer from './blender/BlenderViewer';
import { AuthContext } from '../context/AuthContext';
import { useParams, useNavigate, Navigate } from 'react-router-dom';

export default function ProductCustomizer3D() {
  const { id } = useParams();
  const navigate = useNavigate();

  // Belt-and-suspenders: redirect if navigated here without a product ID.
  // The router-level redirect in App.jsx should catch this first, but
  // this guards against any direct programmatic navigation mistakes.
  if (!id) {
    return <Navigate to="/categories" replace />;
  }

  const { user } = useContext(AuthContext);
  const isAdminRole = user?.role === 'admin' || user?.role === 'super_admin';

  const [modelUrl, setModelUrl] = useState(null);
  const [schema, setSchema] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState('');
  const [globalScale, setGlobalScale] = useState(1.0);
  const fileInputRef = useRef(null);

  const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.name.endsWith('.blend')) {
      setIsUploading(true);
      setError('');
      setSchema(null);
      setModelUrl(null);

      const formData = new FormData();
      formData.append('file', file);

      try {
        await axios.post(`${API_BASE}/blender/models/${id}/template`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        
        const res = await axios.get(`${API_BASE}/blender/models/${id}/schema`);
        setSchema(res.data);
      } catch (err) {
        setError(err.response?.data?.detail || 'Failed to upload and parse .blend template.');
      } finally {
        setIsUploading(false);
      }
    } else {
      // Fallback for direct GLB uploads
      const url = URL.createObjectURL(file);
      setModelUrl(url);
      setSchema(null);
    }
  };

  const pollJobStatus = async (jobId) => {
    try {
      const res = await axios.get(`${API_BASE}/blender/jobs/${jobId}`);
      if (res.data.status === 'completed') {
        setModelUrl(`${API_BASE}${res.data.modelUrl}`);
        setIsGenerating(false);
      } else if (res.data.status === 'failed') {
        const errMsg = res.data.error || '';
        const lines = errMsg.split('\\n').filter(line => line.includes('Error:'));
        const userError = lines.length > 0 ? lines[0] : 'Model generation failed.';
        setError(userError);
        setIsGenerating(false);
      } else {
        setTimeout(() => pollJobStatus(jobId), 1500);
      }
    } catch (err) {
      setError('Error polling job status.');
      setIsGenerating(false);
    }
  };

  const handleGenerate = async (parameters) => {
    setIsGenerating(true);
    setError('');
    try {
      const res = await axios.post(`${API_BASE}/blender/models/${id}/generate`, {
        parameters,
      });
      if (res.data.status === 'completed') {
        setModelUrl(`${API_BASE}${res.data.modelUrl}`);
        setIsGenerating(false);
      } else {
        pollJobStatus(res.data.jobId);
      }
    } catch (err) {
      setError('Failed to initiate model generation.');
      setIsGenerating(false);
    }
  };

  const handleSchemaUpdate = async (updaterOrNewSchema) => {
    setSchema(prev => {
      const newSchema = typeof updaterOrNewSchema === 'function' ? updaterOrNewSchema(prev) : updaterOrNewSchema;
      
      if (newSchema.globalScale) {
        setGlobalScale(newSchema.globalScale);
      }
      
      // Kick off network request asynchronously
      axios.put(`${API_BASE}/blender/models/${id}/schema`, newSchema).catch(err => {
        console.error('Failed to update schema', err);
      });
      
      return newSchema;
    });
  };

  useEffect(() => {
    const fetchSchema = async () => {
      try {
        const res = await axios.get(`${API_BASE}/blender/models/${id}/schema`);
        setSchema(res.data);
        if (res.data.globalScale) setGlobalScale(res.data.globalScale);
      } catch (err) {
        setSchema(null);
      }
    };
    fetchSchema();
  }, [id]);

  return (
    <div className="relative h-[calc(100vh-64px)] w-full bg-slate-900 text-slate-100 overflow-hidden shadow-2xl">
      
      {/* 3D Viewport Area */}
      <div className="absolute inset-0 z-0 bg-slate-950 flex flex-col">
        {(!schema && !modelUrl) ? (
          <div className="text-center p-8 m-auto">
            <Upload className="w-16 h-16 mx-auto mb-4 text-slate-500 opacity-50" />
            <h2 className="text-xl font-medium mb-2 text-slate-300">Upload 3D Template</h2>
            <p className="text-slate-500 mb-6 max-w-md text-sm">
              Upload a .blend file with Geometry Nodes to extract schema, or upload a .glb to view directly.
            </p>
            {error && <div className="mb-4 text-red-400 bg-red-900/20 p-3 rounded">{error}</div>}
            <button 
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-medium transition-colors shadow-lg shadow-blue-500/20 disabled:opacity-50"
            >
              {isUploading ? 'Extracting Schema...' : 'Select File (.blend, .glb)'}
            </button>
            <input 
              type="file" 
              accept=".blend,.glb,.gltf" 
              ref={fileInputRef} 
              className="hidden" 
              onChange={handleFileUpload} 
            />
          </div>
        ) : (
          <div className="w-full h-full relative flex items-center justify-center">
            {isGenerating && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-900/60 backdrop-blur-sm">
                <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                <p className="mt-4 font-semibold text-white">Generating via Blender...</p>
              </div>
            )}
            
            <div className="w-full h-full" style={{ borderRadius: 0 }}>
              <BlenderViewer modelUrl={modelUrl} globalScale={globalScale} />
            </div>
            
            {isAdminRole && (
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="absolute top-4 left-4 z-20 px-4 py-2 bg-slate-800/80 hover:bg-slate-700 backdrop-blur text-xs rounded border border-slate-600 transition-colors flex items-center gap-2"
              >
                <Upload size={14} /> Replace File
              </button>
            )}
            <input 
              type="file" 
              accept=".blend,.glb,.gltf" 
              ref={fileInputRef} 
              className="hidden" 
              onChange={handleFileUpload} 
            />
          </div>
        )}
      </div>

      {/* Control Panel / Overlay */}
      {(schema || isAdminRole) && (
        <div className="absolute top-4 right-4 z-20 w-80 lg:w-96 bg-slate-900/85 backdrop-blur-md border border-slate-700/50 flex flex-col max-h-[calc(100vh-96px)] overflow-hidden rounded-xl shadow-2xl">
          <div className="p-5 border-b border-slate-800 bg-slate-900/80 sticky top-0 backdrop-blur z-10 flex items-center gap-3">
             <div className="p-2 bg-blue-500/10 rounded-lg border border-blue-500/20">
               <Sliders className="w-5 h-5 text-blue-400" />
             </div>
             <div>
               <h2 className="text-lg font-semibold text-slate-100">Customization</h2>
               <p className="text-xs text-slate-400">Configure geometry parameters</p>
             </div>
          </div>

          <div className="flex-1 overflow-y-auto p-5 scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-transparent">
            {!schema ? (
              <div className="text-slate-400 bg-slate-800/50 p-4 rounded border border-slate-700/50 text-sm flex items-start gap-3">
                 <Settings className="w-5 h-5 shrink-0 text-slate-500" />
                 <p>No customizable parameters (Geometry Nodes) were detected. Please upload a valid .blend template.</p>
              </div>
            ) : (
              <BlenderControls 
                schema={schema} 
                onGenerate={handleGenerate} 
                isLoading={isGenerating} 
                isAdmin={isAdminRole}
                onSchemaUpdate={handleSchemaUpdate}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
