import React, { Suspense, useRef } from 'react';
import { Canvas, useFrame, useLoader } from '@react-three/fiber';
import * as THREE from 'three';

function BottleMesh({ texture }) {
  const ref = useRef();
  useFrame((state) => {
    if (!ref.current) return;
    ref.current.rotation.y += 0.02;
    ref.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.6) * 0.015;
  });

  const lathePoints = [
    [0.0, -0.75],
    [0.12, -0.75],
    [0.17, -0.68],
    [0.18, -0.55],
    [0.17, -0.35],
    [0.15, -0.15],
    [0.12, 0.05],
    [0.1, 0.28],
    [0.1, 0.45],
    [0.11, 0.58],
    [0.14, 0.67],
    [0.16, 0.72],
    [0.18, 0.78],
    [0.19, 0.84],
    [0.19, 0.9],
    [0.0, 0.9],
  ].map(([x, y]) => new THREE.Vector2(x, y));

  return (
    <group ref={ref}>
      <mesh position={[0, -0.12, 0]}> 
        <latheGeometry args={[lathePoints, 96]} />
        <meshPhysicalMaterial
          color="#f9f5f7"
          metalness={0.04}
          roughness={0.04}
          transmission={1}
          transparent={true}
          opacity={0.92}
          clearcoat={0.95}
          clearcoatRoughness={0.03}
          ior={1.52}
          thickness={0.8}
          side={THREE.DoubleSide}
        />
      </mesh>

      <mesh position={[0, 0.9, 0]}> 
        <cylinderGeometry args={[0.083, 0.083, 0.16, 64]} />
        <meshPhysicalMaterial
          color="#111111"
          metalness={0.92}
          roughness={0.18}
          clearcoat={1}
          clearcoatRoughness={0.04}
        />
      </mesh>

      <mesh position={[0, 0.8, 0]}> 
        <cylinderGeometry args={[0.095, 0.095, 0.08, 64]} />
        <meshPhysicalMaterial
          color="#2c2c2c"
          metalness={0.82}
          roughness={0.18}
        />
      </mesh>

      {texture && (
        <mesh position={[0, 0.0, 0.3]} rotation={[0, Math.PI, 0]}> 
          <planeGeometry args={[0.55, 0.95]} />
          <meshBasicMaterial map={texture} transparent={true} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
}

function Scene({ imgSrc }) {
  const texture = useLoader(THREE.TextureLoader, imgSrc);
  if (texture) {
    texture.needsUpdate = true;
    texture.colorSpace = THREE.SRGBColorSpace;
  }

  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight position={[5, 5, 5]} intensity={0.6} />
      <directionalLight position={[-3, 2, -2]} intensity={0.4} />
      <group position={[0, -0.05, 0]}>
        <BottleMesh texture={texture} />
      </group>
    </>
  );
}

export default function SingleSpinningBottle({ imgPath = '/assets/bottles/home_spinning.png', size = 420 }) {
  return (
    <div style={{ width: '100%', height: `${size}px`, pointerEvents: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Canvas camera={{ position: [0, 0, 3.2], fov: 35 }} style={{ width: '360px', height: '100%' }}>
        <Suspense fallback={null}>
          <Scene imgSrc={imgPath} />
        </Suspense>
      </Canvas>
    </div>
  );
}
