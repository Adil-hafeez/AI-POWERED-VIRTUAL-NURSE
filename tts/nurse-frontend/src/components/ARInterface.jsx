import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Experience } from './Experience';
import { UI } from './UI';

export const ARInterface = () => {
  const cameraRef = React.useRef();

  return (
    <div className="relative w-full h-screen bg-pink-100">
      <Suspense fallback={null}>
        <Canvas 
          shadows 
          camera={{ 
            position: [0, 1.6, 1.5],  
            fov: 50,                
            near: 0.1,
            far: 1000
          }}
          style={{ background: 'transparent' }}
          className="absolute inset-0"
          onCreated={({ camera }) => {
            cameraRef.current = camera;
            camera.lookAt(0, 1.6, 0);
            camera.updateProjectionMatrix();
          }}
          gl={{ antialias: true, alpha: true }}
        >
          <Experience cameraRef={cameraRef} />
        </Canvas>
        <div className="absolute inset-0 pointer-events-none">
          <UI />
        </div>
      </Suspense>
    </div>
  );
};

export default ARInterface;