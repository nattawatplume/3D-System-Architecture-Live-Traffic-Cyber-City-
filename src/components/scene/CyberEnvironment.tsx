import { Grid, Sparkles } from '@react-three/drei';
import { useMemo } from 'react';
import * as THREE from 'three';

const ZONES = [
  { label: 'EDGE & GATEWAY PERIMETER', z: 11.5, width: 20, depth: 5.5, color: '#00f0ff' },
  { label: 'COMPUTE & AI DOWNTOWN', z: 3, width: 22, depth: 6.5, color: '#6366f1' },
  { label: 'EVENT STREAM & CACHE RING', z: -4.5, width: 20, depth: 5.5, color: '#00ff9d' },
  { label: 'PERSISTENCE DATA VAULTS', z: -11.5, width: 20, depth: 5.5, color: '#f59e0b' },
];

export function CyberEnvironment() {
  // Distant ambient cyber skyline silhouettes for atmospheric depth
  const backgroundTowers = useMemo(() => {
    const items: Array<{ pos: [number, number, number]; size: [number, number, number] }> = [];
    for (let i = 0; i < 42; i++) {
      const angle = (i / 42) * Math.PI * 2;
      const radius = 34 + (i % 5) * 4.5;
      const h = 4 + ((i * 7) % 16);
      const w = 1.6 + (i % 3) * 0.8;
      items.push({
        pos: [Math.cos(angle) * radius, h / 2 - 0.5, Math.sin(angle) * radius],
        size: [w, h, w],
      });
    }
    return items;
  }, []);

  return (
    <group>
      {/* Deep Floor Plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[160, 160]} />
        <meshStandardMaterial color="#030712" metalness={0.9} roughness={0.35} />
      </mesh>

      {/* Infinite Cyber Grid */}
      <Grid
        position={[0, 0.005, 0]}
        args={[90, 90]}
        cellSize={1.5}
        cellThickness={0.6}
        cellColor="#0f2544"
        sectionSize={7.5}
        sectionThickness={1.2}
        sectionColor="#164e63"
        fadeDistance={58}
        fadeStrength={1.6}
        infiniteGrid
      />

      {/* District Zoning Pads */}
      {ZONES.map((zone) => (
        <group key={zone.label} position={[0, 0.015, zone.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[zone.width, zone.depth]} />
            <meshBasicMaterial color={zone.color} transparent opacity={0.035} />
          </mesh>
          <lineSegments>
            <edgesGeometry args={[new THREE.BoxGeometry(zone.width, 0.02, zone.depth)]} />
            <lineBasicMaterial color={zone.color} transparent opacity={0.28} />
          </lineSegments>
        </group>
      ))}

      {/* Distant Metropolis Silhouettes */}
      {backgroundTowers.map((t, idx) => (
        <mesh key={idx} position={t.pos}>
          <boxGeometry args={t.size} />
          <meshStandardMaterial color="#050b18" metalness={0.6} roughness={0.7} />
        </mesh>
      ))}

      {/* Ambient Floating Data Motes */}
      <Sparkles
        count={140}
        scale={[42, 18, 42]}
        position={[0, 7, 0]}
        size={1.6}
        speed={0.35}
        opacity={0.45}
        color="#00f0ff"
      />
    </group>
  );
}
