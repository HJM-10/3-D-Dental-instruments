import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, OrbitControls, useGLTF } from '@react-three/drei';

function Model({ url }) {
  const { scene } = useGLTF(url);
  return <primitive object={scene} />;
}

export default function BlenderViewer({ modelUrl }) {
  return (
    <div style={{ height: '600px', width: '100%', borderRadius: '12px', overflow: 'hidden', background: '#1a1a1a', position: 'relative' }}>
      {!modelUrl && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10 }}>
          <p style={{ color: '#888', fontWeight: '500' }}>Click "Update Model" to generate the 3D preview.</p>
        </div>
      )}
      <Canvas camera={{ position: [3, 3, 3], fov: 45 }}>
        <ambientLight intensity={1.2} />
        <directionalLight position={[4, 6, 4]} intensity={2} />

        <Suspense fallback={null}>
          {modelUrl && <Model key={modelUrl} url={modelUrl} />}
          <Environment preset="studio" />
        </Suspense>

        <OrbitControls makeDefault />
      </Canvas>
    </div>
  );
}
