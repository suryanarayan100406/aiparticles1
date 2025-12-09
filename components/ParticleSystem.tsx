import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ParticleShape, ParticleState } from '../types';
import { INITIAL_PARTICLE_COUNT } from '../constants';

interface ParticleSystemProps {
  state: ParticleState;
}

// Math helpers for shapes
const getPointOnSphere = () => {
  const u = Math.random();
  const v = Math.random();
  const theta = 2 * Math.PI * u;
  const phi = Math.acos(2 * v - 1);
  const r = 4 + Math.random() * 0.5; // Radius
  return new THREE.Vector3(
    r * Math.sin(phi) * Math.cos(theta),
    r * Math.sin(phi) * Math.sin(theta),
    r * Math.cos(phi)
  );
};

const getPointOnHeart = () => {
  const t = Math.random() * Math.PI * 2;
  const u = Math.random(); // volume factor
  const x = 16 * Math.pow(Math.sin(t), 3);
  const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
  const scale = 0.25;
  // Extrude slightly for 3D volume
  const z = (Math.random() - 0.5) * 5; 
  return new THREE.Vector3(x * scale, y * scale, z).multiplyScalar(1.5);
};

const getPointOnSaturn = () => {
  const isRing = Math.random() > 0.3; // 70% ring, 30% planet
  if (!isRing) {
    // Planet
    const vec = getPointOnSphere();
    return vec.multiplyScalar(0.6); 
  } else {
    // Ring
    const angle = Math.random() * Math.PI * 2;
    const dist = 6 + Math.random() * 3;
    return new THREE.Vector3(
      Math.cos(angle) * dist,
      (Math.random() - 0.5) * 0.5, // Thin disk
      Math.sin(angle) * dist
    );
  }
};

const getPointOnFlower = () => {
  // Rose curve inspired
  const k = 4; // petals
  const theta = Math.random() * Math.PI * 2;
  const r = Math.cos(k * theta) + 2; // Offset
  const phi = (Math.random() - 0.5) * Math.PI;
  
  const x = r * Math.cos(theta) * Math.cos(phi);
  const y = r * Math.sin(theta) * Math.cos(phi);
  const z = r * Math.sin(phi); // Give it some depth
  return new THREE.Vector3(x, y, z).multiplyScalar(1.5);
};

const getPointOnBuddha = () => {
  // Approximate with stacked spheres
  const r = Math.random();
  let vec: THREE.Vector3;
  
  if (r < 0.4) {
     // Base/Legs
     const u = Math.random(); 
     const v = Math.random();
     const theta = 2 * Math.PI * u;
     const phi = Math.acos(2 * v - 1);
     // Flattened sphere
     vec = new THREE.Vector3(
         3 * Math.sin(phi) * Math.cos(theta),
         1.5 * Math.sin(phi) * Math.sin(theta),
         2.5 * Math.cos(phi)
     ).add(new THREE.Vector3(0, -2, 0));
  } else if (r < 0.8) {
     // Body
     vec = getPointOnSphere().multiplyScalar(0.5).add(new THREE.Vector3(0, 0.5, 0));
  } else {
     // Head
     vec = getPointOnSphere().multiplyScalar(0.3).add(new THREE.Vector3(0, 2.5, 0));
  }
  return vec;
};

const getPointOnFireworks = () => {
  // Explosion rays
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(2 * Math.random() - 1);
  const r = Math.random() * 8; // Varied lengths
  return new THREE.Vector3(
    r * Math.sin(phi) * Math.cos(theta),
    r * Math.sin(phi) * Math.sin(theta),
    r * Math.cos(phi)
  );
};

const getTargetPosition = (shape: ParticleShape, i: number): THREE.Vector3 => {
  switch (shape) {
    case ParticleShape.HEART: return getPointOnHeart();
    case ParticleShape.SATURN: return getPointOnSaturn();
    case ParticleShape.FLOWER: return getPointOnFlower();
    case ParticleShape.BUDDHA: return getPointOnBuddha();
    case ParticleShape.FIREWORKS: return getPointOnFireworks();
    case ParticleShape.SPHERE:
    default:
      return getPointOnSphere();
  }
};

export const ParticleSystem: React.FC<ParticleSystemProps> = ({ state }) => {
  const pointsRef = useRef<THREE.Points>(null);
  
  // Initialize particles
  const { positions, targets, colors } = useMemo(() => {
    const pos = new Float32Array(INITIAL_PARTICLE_COUNT * 3);
    const tar = new Float32Array(INITIAL_PARTICLE_COUNT * 3);
    const col = new Float32Array(INITIAL_PARTICLE_COUNT * 3);
    
    const colorObj = new THREE.Color(state.color);

    for (let i = 0; i < INITIAL_PARTICLE_COUNT; i++) {
      const p = getPointOnSphere();
      pos[i * 3] = p.x;
      pos[i * 3 + 1] = p.y;
      pos[i * 3 + 2] = p.z;
      
      tar[i * 3] = p.x;
      tar[i * 3 + 1] = p.y;
      tar[i * 3 + 2] = p.z;

      col[i * 3] = colorObj.r;
      col[i * 3 + 1] = colorObj.g;
      col[i * 3 + 2] = colorObj.b;
    }
    return { positions: pos, targets: tar, colors: col };
  }, []); // Only run once on mount

  // Update targets when shape changes
  useEffect(() => {
    for (let i = 0; i < INITIAL_PARTICLE_COUNT; i++) {
      const t = getTargetPosition(state.shape, i);
      targets[i * 3] = t.x;
      targets[i * 3 + 1] = t.y;
      targets[i * 3 + 2] = t.z;
    }
  }, [state.shape, targets]);

  // Update color when color changes
  useEffect(() => {
     if (!pointsRef.current) return;
     const colorObj = new THREE.Color(state.color);
     const colorsAttr = pointsRef.current.geometry.attributes.color;
     for (let i = 0; i < INITIAL_PARTICLE_COUNT; i++) {
        colorsAttr.setXYZ(i, colorObj.r, colorObj.g, colorObj.b);
     }
     colorsAttr.needsUpdate = true;
  }, [state.color]);

  // Animation Loop
  useFrame((clock) => {
    if (!pointsRef.current) return;

    const geometry = pointsRef.current.geometry;
    const positionAttr = geometry.attributes.position;
    const currentPositions = positionAttr.array as Float32Array;

    const expansionFactor = state.expansion; // 0.1 to 2.0
    const speed = 0.05; // Lerp speed

    for (let i = 0; i < INITIAL_PARTICLE_COUNT; i++) {
      const idx = i * 3;
      
      // Base Target
      let tx = targets[idx];
      let ty = targets[idx + 1];
      let tz = targets[idx + 2];

      // Apply Expansion (Breathing effect)
      // We scale the target vector from the center (0,0,0)
      tx *= expansionFactor;
      ty *= expansionFactor;
      tz *= expansionFactor;

      // Add slight noise/drift for liveliness
      const time = clock.clock.getElapsedTime();
      tx += Math.sin(time + i) * 0.05;
      ty += Math.cos(time + i * 0.5) * 0.05;

      // Lerp current to target
      currentPositions[idx] += (tx - currentPositions[idx]) * speed;
      currentPositions[idx + 1] += (ty - currentPositions[idx + 1]) * speed;
      currentPositions[idx + 2] += (tz - currentPositions[idx + 2]) * speed;
    }

    positionAttr.needsUpdate = true;
    
    // Slow rotation of entire system
    pointsRef.current.rotation.y += 0.001;
    pointsRef.current.rotation.z += 0.0005;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={INITIAL_PARTICLE_COUNT}
          array={positions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-color"
          count={INITIAL_PARTICLE_COUNT}
          array={colors}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.15}
        vertexColors
        transparent
        opacity={0.8}
        sizeAttenuation
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
};
