import React, { useState, useEffect } from 'react';

const controlMap = {
  float: 'range',
  integer: 'number',
  boolean: 'checkbox',
  color: 'color',
  string: 'text',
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
  }, [schema]); // only run when schema changes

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
    const isHidden = schema.inputs.find(i => i.object === objectName && i.modifier === modifierName)?.hidden;
    const newInputs = schema.inputs.map(input => {
      if (input.object === objectName && input.modifier === modifierName) {
        return { ...input, hidden: !isHidden };
      }
      return input;
    });
    onSchemaUpdate({ ...schema, inputs: newInputs });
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
        hidden: input.hidden,
        inputs: []
      };
    }
    groups[key].inputs.push(input);
  });

  return (
    <div style={{ padding: '20px', background: '#2c2c2c', borderRadius: '12px', color: '#fff' }}>
      <h3 style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between' }}>
        Geometry Controls
        {isAdmin && <span style={{ fontSize: '12px', color: '#aaa' }}>Admin Mode</span>}
      </h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '25px' }}>
        {Object.entries(groups).map(([key, group]) => (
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
                const val = params[input.id] !== undefined ? params[input.id] : '';

                return (
                  <div key={input.id} style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                    <label style={{ fontSize: '14px', fontWeight: 'bold' }}>{input.name}</label>
                    
                    {type === 'range' && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <input
                          type="range"
                          min={input.minimum || 0}
                          max={input.maximum || 100}
                          step={(input.maximum - input.minimum) / 100 || 0.1}
                          value={val}
                          onChange={(e) => handleChange(input.id, parseFloat(e.target.value))}
                          style={{ flex: 1 }}
                        />
                        <span>{val}</span>
                      </div>
                    )}

                    {type === 'number' && (
                      <input
                        type="number"
                        min={input.minimum}
                        max={input.maximum}
                        value={val}
                        onChange={(e) => handleChange(input.id, parseInt(e.target.value, 10))}
                        style={{ padding: '8px', borderRadius: '4px', border: 'none' }}
                      />
                    )}

                    {type === 'checkbox' && (
                      <input
                        type="checkbox"
                        checked={!!val}
                        onChange={(e) => handleChange(input.id, e.target.checked)}
                      />
                    )}

                    {type === 'color' && (
                      <input
                        type="color"
                        value={getHexFromRGBA(val)}
                        onChange={(e) => handleColorChange(input.id, e.target.value)}
                        style={{ width: '100%', height: '40px', border: 'none', cursor: 'pointer' }}
                      />
                    )}
                    
                    {type === 'text' && (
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
        ))}
      </div>
      
      <button 
        onClick={() => onGenerate(params)}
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
        {isLoading ? 'Generating...' : 'Update Model'}
      </button>
    </div>
  );
}
