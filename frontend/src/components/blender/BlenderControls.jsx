import React, { useState, useEffect } from 'react';

const controlMap = {
  float: 'range',
  integer: 'number',
  boolean: 'checkbox',
  color: 'color',
  string: 'text',
};

const UNIT_SCALERS = {
  none: { label: 'Raw / No Unit', scaler: 1, suffix: '' },
  m: { label: 'Meters (m)', scaler: 1, suffix: ' m' },
  cm: { label: 'Centimeters (cm)', scaler: 100, suffix: ' cm' },
  mm: { label: 'Millimeters (mm)', scaler: 1000, suffix: ' mm' },
  in: { label: 'Inches (in)', scaler: 39.3701, suffix: ' in' },
  ft: { label: 'Feet (ft)', scaler: 3.28084, suffix: ' ft' },
  rad: { label: 'Radians (rad)', scaler: 1, suffix: ' rad' },
  deg: { label: 'Degrees (°)', scaler: 57.2957795, suffix: '°' },
};

export default function BlenderControls({ schema, onGenerate, isLoading, isAdmin, onSchemaUpdate }) {
  const [params, setParams] = useState({});

  // Initialize defaults
  useEffect(() => {
    if (schema?.inputs) {
      const initial = {};
      schema.inputs.forEach((input) => {
        if (input.default !== undefined) {
          initial[input.id] = input.default;
        } else if (input.type === 'color' || input.type === 'vector') {
          initial[input.id] = [1, 1, 1, 1];
        }
      });
      setParams(initial);

      // Automatically generate the initial 3D preview
      if (typeof onGenerate === 'function') {
        onGenerate(initial);
      }
    }
  }, [schema?.id]); // only run when schema ID changes, preventing auto-regeneration when admins edit schema UI constraints

  const handleChange = (id, value) => {
    setParams((prev) => ({ ...prev, [id]: value }));
  };

  const handleColorChange = (id, hexValue) => {
    // Basic hex to RGBA conversion for Blender
    const r = parseInt(hexValue.slice(1, 3), 16) / 255;
    const g = parseInt(hexValue.slice(3, 5), 16) / 255;
    const b = parseInt(hexValue.slice(5, 7), 16) / 255;
    setParams((prev) => ({ ...prev, [id]: [r, g, b, 1] }));
  };

  const getHexFromRGBA = (rgbaArray) => {
    if (!rgbaArray || rgbaArray.length < 3) return '#ffffff';
    const toHex = (c) => {
      const hex = Math.round(c * 255).toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    };
    return `#${toHex(rgbaArray[0])}${toHex(rgbaArray[1])}${toHex(rgbaArray[2])}`;
  };

  const toggleGroupVisibility = (objectName, modifierName) => {
    if (!onSchemaUpdate) return;
    onSchemaUpdate(prevSchema => {
      const isHidden = prevSchema.inputs.find(i => i.object === objectName && i.modifier === modifierName)?.hidden;
      const newInputs = prevSchema.inputs.map(input => {
        if (input.object === objectName && input.modifier === modifierName) {
          return { ...input, hidden: !isHidden };
        }
        return input;
      });
      return { ...prevSchema, inputs: newInputs };
    });
  };

  if (!schema?.inputs) return <div>No controls available</div>;

  // Group inputs by Object and Modifier
  const groups = {};
  schema.inputs.forEach(input => {
    if (!isAdmin && input.hidden) return; // Hide for non-admins if hidden
    const key = `${input.object}::${input.modifier}`;
    if (!groups[key]) {
      groups[key] = {
        object: input.object,
        modifier: input.modifier,
        inputs: []
      };
    }
    groups[key].inputs.push(input);
  });

  Object.values(groups).forEach(group => {
    group.hidden = group.inputs.length > 0 && group.inputs.every(i => i.hidden);
  });

  return (
    <div style={{ padding: '20px', background: '#2c2c2c', borderRadius: '12px', color: '#fff' }}>
      <h3 style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between' }}>
        Geometry Controls
        {isAdmin && <span style={{ fontSize: '12px', color: '#aaa' }}>Admin Mode</span>}
      </h3>

      {isAdmin && (
        <div style={{ marginBottom: '25px', padding: '15px', border: '1px solid #4CAF50', borderRadius: '8px', background: 'rgba(76, 175, 80, 0.1)' }}>
          <label style={{ fontSize: '14px', fontWeight: 'bold', display: 'block', marginBottom: '8px', color: '#4CAF50' }}>Global Model Scale</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <input
              type="range"
              min={0.01}
              max={100.0}
              step={0.01}
              value={schema?.globalScale || 1.0}
              onChange={(e) => {
                if (onSchemaUpdate) {
                  onSchemaUpdate({ ...schema, globalScale: parseFloat(e.target.value) });
                }
              }}
              style={{ flex: 1 }}
            />
            <span style={{ minWidth: '40px' }}>{(schema?.globalScale || 1.0).toFixed(3)}x</span>
          </div>
          <p style={{ fontSize: '11px', color: '#aaa', marginTop: '5px' }}>This scaler adjusts the 3D viewer scale. It is saved automatically.</p>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '25px' }}>
        {Object.entries(groups).map(([key, group]) => {
          if (!isAdmin && group.inputs.length === 0) return null;
          
          return (
            <div key={key} style={{ border: '1px solid #444', padding: '15px', borderRadius: '8px', opacity: group.hidden && isAdmin ? 0.5 : 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px', borderBottom: '1px solid #444', paddingBottom: '10px' }}>
                <h4 style={{ margin: 0 }}>{group.object} <span style={{ color: '#aaa', fontWeight: 'normal' }}>({group.modifier})</span></h4>
                {isAdmin && (
                  <button
                    onClick={() => toggleGroupVisibility(group.object, group.modifier)}
                    style={{ background: 'transparent', border: '1px solid #666', color: '#fff', borderRadius: '4px', cursor: 'pointer', padding: '4px 8px' }}
                  >
                    {group.hidden ? '👁️‍🗨️ Show' : '👁️ Hide'}
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              {group.inputs.map((input) => {
                const type = controlMap[input.type] || 'text';
                const unitKey = input.unit || 'none';
                const unitInfo = UNIT_SCALERS[unitKey] || UNIT_SCALERS.none;
                const scaler = unitInfo.scaler;
                const suffix = unitInfo.suffix;

                const effMin = input.overrideMin !== undefined ? input.overrideMin : (input.minimum !== undefined ? input.minimum : 0);
                const effMax = input.overrideMax !== undefined ? input.overrideMax : (input.maximum !== undefined ? input.maximum : 100);
                const defaultStep = (effMax !== undefined && effMin !== undefined) ? (effMax - effMin) / 100 : 0.1;
                const effStep = input.overrideStep !== undefined ? input.overrideStep : defaultStep;

                const val = params[input.id] !== undefined ? params[input.id] : '';
                const displayVal = (typeof val === 'number') ? val * scaler : val;

                const updateSchemaField = (field, value) => {
                  if (onSchemaUpdate) {
                    onSchemaUpdate(prevSchema => {
                      const newInputs = prevSchema.inputs.map(i => i.id === input.id ? { ...i, [field]: value } : i);
                      return { ...prevSchema, inputs: newInputs };
                    });
                  }
                };

                return (
                  <div key={input.id} style={{ display: 'flex', flexDirection: 'column', gap: '5px', background: isAdmin && input.hidden ? 'rgba(0,0,0,0.2)' : 'transparent', padding: isAdmin && input.hidden ? '10px' : '0', borderRadius: '8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label style={{ fontSize: '14px', fontWeight: 'bold' }}>
                        {input.name}
                        {isAdmin && input.hidden && <span style={{ color: '#ff6b6b', marginLeft: '5px', fontSize: '12px' }}>(Hidden from client)</span>}
                      </label>
                      {isAdmin && (
                        <button 
                          onClick={() => updateSchemaField('hidden', !input.hidden)}
                          style={{ background: 'transparent', border: '1px solid #666', color: '#fff', borderRadius: '4px', cursor: 'pointer', padding: '2px 6px', fontSize: '11px' }}
                        >
                          {input.hidden ? '👁️‍🗨️ Show' : '👁️ Hide'}
                        </button>
                      )}
                    </div>
                    {isAdmin && (type === 'range' || type === 'number') && (
                      <div style={{ display: 'grid', gridTemplateColumns: input.hidden ? '1fr 1fr' : '1fr 1fr 1fr', gap: '10px', fontSize: '11px', color: '#aaa', marginBottom: '8px', marginTop: '5px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          <label>Unit</label>
                          <select 
                            value={unitKey} 
                            onChange={(e) => {
                              const newUnitKey = e.target.value;
                              const newUnitInfo = UNIT_SCALERS[newUnitKey] || UNIT_SCALERS.none;
                              const newScaler = newUnitInfo.scaler;
                              const ratio = scaler / newScaler;
                              
                              if (onSchemaUpdate) {
                                onSchemaUpdate(prevSchema => {
                                  const newInputs = prevSchema.inputs.map(i => {
                                    if (i.id !== input.id) return i;
                                    const updated = { ...i, unit: newUnitKey };
                                    if (updated.overrideMin !== undefined) updated.overrideMin *= ratio;
                                    if (updated.overrideMax !== undefined) updated.overrideMax *= ratio;
                                    if (updated.overrideStep !== undefined) updated.overrideStep *= ratio;
                                    if (updated.default !== undefined) updated.default *= ratio;
                                    return updated;
                                  });
                                  return { ...prevSchema, inputs: newInputs };
                                });
                              }
                              
                              // Also update the current local param so the slider doesn't jump
                              const currentVal = params[input.id];
                              if (currentVal !== undefined) {
                                handleChange(input.id, currentVal * ratio);
                              }
                            }} 
                            style={{ width: '100%', boxSizing: 'border-box', background: 'rgba(0,0,0,0.2)', border: '1px solid #555', color: '#fff', borderRadius: '4px', padding: '5.5px' }}
                          >
                            {Object.entries(UNIT_SCALERS).map(([key, info]) => (
                              <option key={key} value={key} style={{ background: '#333' }}>{info.label}</option>
                            ))}
                          </select>
                        </div>
                        
                        {!input.hidden && (
                          <>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                              <label>Min (Native: {input.minimum ?? 'N/A'})</label>
                              <input type="number" step="any" value={input.overrideMin !== undefined ? Number((input.overrideMin * scaler).toFixed(5)) : ''} placeholder="Default" onChange={(e) => updateSchemaField('overrideMin', e.target.value === '' ? undefined : parseFloat(e.target.value) / scaler)} style={{ width: '100%', boxSizing: 'border-box', background: 'rgba(0,0,0,0.2)', border: '1px solid #555', color: '#fff', borderRadius: '4px', padding: '6px' }} />
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                              <label>Max (Native: {input.maximum ?? 'N/A'})</label>
                              <input type="number" step="any" value={input.overrideMax !== undefined ? Number((input.overrideMax * scaler).toFixed(5)) : ''} placeholder="Default" onChange={(e) => updateSchemaField('overrideMax', e.target.value === '' ? undefined : parseFloat(e.target.value) / scaler)} style={{ width: '100%', boxSizing: 'border-box', background: 'rgba(0,0,0,0.2)', border: '1px solid #555', color: '#fff', borderRadius: '4px', padding: '6px' }} />
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                              <label>Step</label>
                              <input type="number" step="any" value={input.overrideStep !== undefined ? Number((input.overrideStep * scaler).toFixed(5)) : ''} placeholder={`Default (${Number((defaultStep * scaler).toFixed(5))})`} onChange={(e) => updateSchemaField('overrideStep', e.target.value === '' ? undefined : parseFloat(e.target.value) / scaler)} style={{ width: '100%', boxSizing: 'border-box', background: 'rgba(0,0,0,0.2)', border: '1px solid #555', color: '#fff', borderRadius: '4px', padding: '6px' }} />
                            </div>
                          </>
                        )}
                        
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          <label>{input.hidden ? 'Static Value' : 'Default'}</label>
                          <input 
                            type="number" 
                            step="any" 
                            value={input.default !== undefined ? Number((input.default * scaler).toFixed(5)) : ''} 
                            placeholder="N/A" 
                            onChange={(e) => {
                              const val = e.target.value === '' ? undefined : parseFloat(e.target.value) / scaler;
                              updateSchemaField('default', val);
                              if (val !== undefined) handleChange(input.id, val);
                            }} 
                            style={{ width: '100%', boxSizing: 'border-box', background: 'rgba(0,0,0,0.2)', border: '1px solid #555', color: '#fff', borderRadius: '4px', padding: '6px' }} 
                          />
                        </div>
                      </div>
                    )}

                    {!isAdmin && type === 'range' && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <input
                          type="range"
                          min={effMin * scaler}
                          max={effMax * scaler}
                          step={effStep * scaler}
                          value={displayVal}
                          onChange={(e) => handleChange(input.id, parseFloat(e.target.value) / scaler)}
                          style={{ flex: 1 }}
                        />
                        <span>{typeof displayVal === 'number' ? displayVal.toFixed(3) + suffix : displayVal}</span>
                      </div>
                    )}

                    {!isAdmin && type === 'number' && (
                      <input
                        type="number"
                        min={input.overrideMin !== undefined ? effMin * scaler : (input.minimum !== undefined ? input.minimum * scaler : undefined)}
                        max={input.overrideMax !== undefined ? effMax * scaler : (input.maximum !== undefined ? input.maximum * scaler : undefined)}
                        step={scaler === 1 ? 1 : 'any'}
                        value={displayVal}
                        onChange={(e) => {
                          let parsed = parseFloat(e.target.value) / scaler;
                          if (input.type === 'integer') parsed = Math.round(parsed);
                          handleChange(input.id, parsed);
                        }}
                        style={{ padding: '8px', borderRadius: '4px', border: 'none' }}
                      />
                    )}

                    {(!isAdmin || (isAdmin && !input.hidden)) && type === 'checkbox' && (
                      <input
                        type="checkbox"
                        checked={!!val}
                        onChange={(e) => handleChange(input.id, e.target.checked)}
                      />
                    )}

                    {(!isAdmin || (isAdmin && !input.hidden)) && type === 'color' && (
                      <input
                        type="color"
                        value={getHexFromRGBA(val)}
                        onChange={(e) => handleColorChange(input.id, e.target.value)}
                        style={{ border: 'none', padding: 0, width: '40px', height: '40px', borderRadius: '4px', cursor: 'pointer' }}
                      />
                    )}

                    {(!isAdmin || (isAdmin && !input.hidden)) && type === 'text' && (
                      <input
                        type="text"
                        value={val}
                        onChange={(e) => handleChange(input.id, e.target.value)}
                        style={{ padding: '8px', borderRadius: '4px', border: 'none' }}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>

      <button
        onClick={() => {
          if (isAdmin && onSchemaUpdate) {
            onSchemaUpdate(prevSchema => {
              const newInputs = prevSchema.inputs.map(input => ({
                ...input,
                default: params[input.id] !== undefined ? params[input.id] : input.default
              }));
              return { ...prevSchema, inputs: newInputs };
            });
          }
          onGenerate(params);
        }}
        disabled={isLoading}
        style={{
          marginTop: '25px',
          width: '100%',
          padding: '12px',
          background: '#4CAF50',
          color: 'white',
          border: 'none',
          borderRadius: '6px',
          cursor: isLoading ? 'not-allowed' : 'pointer',
          fontWeight: 'bold'
        }}
      >
        {isLoading ? 'Generating...' : (isAdmin ? 'Update Model & Save Defaults' : 'Update Model')}
      </button>
    </div>
  );
}
