import React, { Suspense, useRef } from 'react';
import { Canvas, useFrame, useLoader } from '@react-three/fiber';
import * as THREE from 'three';

function BottlePlane({ texture, position = [0, 0, 0], scale = 1, speed = 0.002, bobOffset = 0, spin = 0.002 }) {
  const ref = useRef();
  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    // gentle spin and bob
    ref.current.rotation.y = Math.sin(t * spin) * 0.15 + (t * 0.02);
    ref.current.position.y = position[1] + Math.sin(t * 1.8 + bobOffset) * 0.12;
    ref.current.position.x = position[0] + Math.sin(t * speed + bobOffset) * 0.08;
  });

  return (
    <mesh ref={ref} position={position} scale={[scale, scale, 1]}>
      <planeGeometry args={[1, 1.6]} />
      <meshStandardMaterial map={texture} transparent={true} />
    </mesh>
  );
}

export default function SpinningBottles({ brandId, home }) {
  // texture URLs (brand-specific fallback to default)
  const leftSrc = `/assets/bottles/${brandId || 'default'}_left.png`;
  const centerSrc = `/assets/bottles/${brandId || 'default'}_center.png`;
  const rightSrc = `/assets/bottles/${brandId || 'default'}_right.png`;

  function BottlesContent() {
    const [textures, setTextures] = React.useState([null, null, null]);
    const [loaded, setLoaded] = React.useState(false);

    React.useEffect(() => {
      let mounted = true;
      const loader = new THREE.TextureLoader();

      const load = (url) => new Promise((resolve) => {
        loader.load(url, tex => resolve(tex), undefined, () => resolve(null));
      });

      Promise.all([load(leftSrc), load(centerSrc), load(rightSrc)])
        .then(res => { if (mounted) { setTextures(res); setLoaded(true); } })
        .catch(() => { if (mounted) { setLoaded(true); } });

      return () => { mounted = false; };
    }, [leftSrc, centerSrc, rightSrc]);

    // Render fallback colored planes if textures aren't available
    const hasAnyTexture = loaded && textures.some(t => t !== null);

    if (!loaded) return null;

    return (
      <group position={[0, -0.3, 0]}>
        <BottlePlane texture={hasAnyTexture ? textures[0] : null} position={[-1.6, 0, -0.2]} scale={1} speed={0.0025} bobOffset={0} spin={0.012} />
        <BottlePlane texture={hasAnyTexture ? textures[1] : null} position={[0, 0.05, 0]} scale={1.15} speed={0.0035} bobOffset={1.2} spin={0.016} />
        <BottlePlane texture={hasAnyTexture ? textures[2] : null} position={[1.6, 0, -0.2]} scale={1} speed={0.0025} bobOffset={2.4} spin={0.012} />
      </group>
    );
  }

  return (
    <div className="spinning-bottles-root pointer-events-none" style={{ position: 'relative', width: '100%', height: home ? '640px' : '360px' }}>
      <Canvas camera={{ position: [0, 0, 4.5], fov: 40 }} style={{ width: '100%', height: '100%' }}>
        <ambientLight intensity={0.8} />
        <directionalLight position={[5, 5, 5]} intensity={0.6} />
        <Suspense fallback={null}>
          <BottlesContent />
        </Suspense>
      </Canvas>
    </div>
  );
}
