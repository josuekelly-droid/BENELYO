'use client';

import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Html, Line, Sphere } from '@react-three/drei';
import { useReducedMotion } from 'framer-motion';
import * as THREE from 'three';

const GLOBE_RADIUS = 1.4;

function latLngToVector3(lat: number, lng: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);

  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);

  return new THREE.Vector3(x, y, z);
}

function CorridorGlobe({ reducedMotion }: { reducedMotion: boolean }) {
  const groupRef = useRef<THREE.Group>(null);

  const { parisPos, cotonouPos, arcPoints, badgePos } = useMemo(() => {
    const paris = latLngToVector3(48.8566, 2.3522, GLOBE_RADIUS);
    const cotonou = latLngToVector3(6.3703, 2.3912, GLOBE_RADIUS);

    const mid = paris
      .clone()
      .add(cotonou)
      .multiplyScalar(0.5)
      .normalize()
      .multiplyScalar(GLOBE_RADIUS + 0.62);

    const curve = new THREE.QuadraticBezierCurve3(paris, mid, cotonou);

    return {
      parisPos: paris,
      cotonouPos: cotonou,
      arcPoints: curve.getPoints(80),
      badgePos: mid.clone().multiplyScalar(1.08),
    };
  }, []);

  useFrame(({ clock }) => {
    if (!groupRef.current || reducedMotion) return;
    // Rotation douce autour de l'axe face Europe/Afrique
    groupRef.current.rotation.y = Math.sin(clock.elapsedTime * 0.25) * 0.35 + 1.45;
  });

  return (
    <group ref={groupRef} rotation={[0.18, 1.45, 0]}>
      {/* Globe */}
      <Sphere args={[GLOBE_RADIUS, 64, 64]}>
        <meshStandardMaterial color="#0B0C1E" roughness={0.35} metalness={0.75} />
      </Sphere>

      {/* Maillage subtil pour donner du relief */}
      <Sphere args={[GLOBE_RADIUS + 0.008, 24, 18]}>
        <meshBasicMaterial color="#6366F1" wireframe transparent opacity={0.1} />
      </Sphere>

      {/* Halo atmosphérique discret */}
      <Sphere args={[GLOBE_RADIUS + 0.08, 48, 48]}>
        <meshBasicMaterial
          color="#5266EB"
          transparent
          opacity={0.07}
          side={THREE.BackSide}
        />
      </Sphere>

      {/* Arc lumineux Paris → Cotonou */}
      <Line
        points={arcPoints}
        color="#6366F1"
        lineWidth={2.2}
        transparent
        opacity={0.95}
      />

      {/* Point Paris */}
      <mesh position={parisPos}>
        <sphereGeometry args={[0.055, 16, 16]} />
        <meshBasicMaterial color="#FFCB05" />
      </mesh>

      {/* Point Cotonou */}
      <mesh position={cotonouPos}>
        <sphereGeometry args={[0.055, 16, 16]} />
        <meshBasicMaterial color="#22C55E" />
      </mesh>

      {/* Pastille flottante */}
      <Float
        speed={reducedMotion ? 0 : 1.5}
        rotationIntensity={reducedMotion ? 0 : 0.12}
        floatIntensity={reducedMotion ? 0 : 0.45}
      >
        <Html position={badgePos} center distanceFactor={6.5}>
          <div className="pointer-events-none whitespace-nowrap rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-md">
            ✦ 45s • Paris → Cotonou
          </div>
        </Html>
      </Float>
    </group>
  );
}

export function HeroOrbit() {
  const prefersReducedMotion = Boolean(useReducedMotion());

  return (
    <div
      role="img"
      aria-label="Illustration 3D du corridor Paris vers Cotonou en 45 secondes en moyenne"
      className="relative h-[300px] w-full sm:h-[340px] lg:h-[380px]"
    >
      <Canvas camera={{ position: [0, 0.35, 4.1], fov: 44 }} dpr={[1, 2]}>
        <ambientLight intensity={0.65} />
        <pointLight position={[5, 5, 5]} intensity={2.2} color="#6366F1" />
        <pointLight position={[-5, -2, -5]} intensity={1.1} color="#FFCB05" />
        <CorridorGlobe reducedMotion={prefersReducedMotion} />
      </Canvas>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_50%_50%,rgba(99,102,241,0.35),transparent_65%)] blur-2xl"
      />
    </div>
  );
}