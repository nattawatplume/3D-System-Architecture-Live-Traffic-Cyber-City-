import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useCityStore } from '../../store/useCityStore';
import { NodeDistrict, NodeStatus, ServiceNode } from '../../types/architecture';

const DISTRICT_COLORS: Record<NodeDistrict, string> = {
  edge: '#00f0ff',
  gateway: '#38bdf8',
  service: '#6366f1',
  ai: '#c084fc',
  queue: '#00ff9d',
  database: '#f59e0b',
  storage: '#14b8a6',
};

function getStatusColor(status: NodeStatus, district: NodeDistrict): string {
  if (status === 'critical') return '#ff2a5f';
  if (status === 'under-attack') return '#ff007a';
  if (status === 'degraded') return '#ffb800';
  return DISTRICT_COLORS[district];
}

interface BuildingNodeProps {
  node: ServiceNode;
}

export function BuildingNode({ node }: BuildingNodeProps) {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const beaconRef = useRef<THREE.Mesh>(null);
  const coreRef = useRef<THREE.Mesh>(null);

  const selectedNodeId = useCityStore((s) => s.selectedNodeId);
  const hoveredNodeId = useCityStore((s) => s.hoveredNodeId);
  const selectNode = useCityStore((s) => s.selectNode);
  const hoverNode = useCityStore((s) => s.hoverNode);
  const setViewMode = useCityStore((s) => s.setViewMode);

  const isSelected = selectedNodeId === node.id;
  const isHovered = hoveredNodeId === node.id;
  const accentHex = getStatusColor(node.status, node.district);
  const isAlert = node.status === 'critical' || node.status === 'under-attack';

  const floorBands = useMemo(() => {
    const count = Math.max(2, Math.min(8, node.replicas));
    return Array.from({ length: count }, (_, i) => {
      const y = 0.55 + (i / count) * (node.height - 0.8);
      return y;
    });
  }, [node.replicas, node.height]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const speed = isAlert ? 3.2 : 0.8 + (node.cpu / 100) * 1.4;

    if (ringRef.current) {
      ringRef.current.rotation.y += delta * speed;
      if (node.district === 'ai' || node.district === 'queue') {
        ringRef.current.rotation.x = Math.sin(t * 0.9) * 0.28;
      }
    }

    if (coreRef.current) {
      coreRef.current.rotation.y -= delta * speed * 1.2;
      coreRef.current.position.y = node.height + 0.85 + Math.sin(t * 2.2) * 0.14;
    }

    if (beaconRef.current) {
      const pulse = 1 + Math.sin(t * (isAlert ? 9 : 3)) * 0.25;
      beaconRef.current.scale.set(pulse, 1, pulse);
    }
  });

  const handleClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    selectNode(node.id);
    setViewMode('free');
  };

  const w = node.footprint[0];
  const d = node.footprint[1];

  return (
    <group
      ref={groupRef}
      position={node.position}
      onClick={handleClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        hoverNode(node.id);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        hoverNode(null);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Glowing Base Pad */}
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <boxGeometry args={[w + 0.7, 0.08, d + 0.7]} />
        <meshStandardMaterial
          color="#0a1224"
          metalness={0.8}
          roughness={0.25}
          emissive={accentHex}
          emissiveIntensity={isSelected || isHovered ? 0.55 : 0.15}
        />
      </mesh>

      {/* Selection / Hover Targeting Ring */}
      {(isSelected || isHovered) && (
        <mesh position={[0, 0.1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[w * 0.78, w * 0.92, 32]} />
          <meshBasicMaterial color={accentHex} transparent opacity={0.95} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Main Architecture Geometry by District */}
      {node.district === 'edge' && (
        <group>
          <mesh position={[0, node.height / 2, 0]} castShadow>
            <cylinderGeometry args={[w * 0.45, w * 0.62, node.height, 6]} />
            <meshStandardMaterial color="#0b152b" metalness={0.85} roughness={0.2} />
          </mesh>
          <mesh ref={ringRef} position={[0, node.height * 0.68, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[w * 0.78, 0.06, 12, 36]} />
            <meshStandardMaterial color={accentHex} emissive={accentHex} emissiveIntensity={1.6} />
          </mesh>
        </group>
      )}

      {node.district === 'gateway' && (
        <group>
          <mesh position={[0, node.height / 2, 0]} castShadow>
            <boxGeometry args={[w * 0.85, node.height, d * 0.7]} />
            <meshStandardMaterial color="#0c1830" metalness={0.82} roughness={0.22} />
          </mesh>
          {/* Twin spires */}
          <mesh position={[-w * 0.25, node.height + 0.6, 0]}>
            <cylinderGeometry args={[0.04, 0.09, 1.2, 8]} />
            <meshStandardMaterial color={accentHex} emissive={accentHex} emissiveIntensity={1.5} />
          </mesh>
          <mesh position={[w * 0.25, node.height + 0.6, 0]}>
            <cylinderGeometry args={[0.04, 0.09, 1.2, 8]} />
            <meshStandardMaterial color={accentHex} emissive={accentHex} emissiveIntensity={1.5} />
          </mesh>
          <mesh ref={ringRef} position={[0, node.height + 0.3, 0]}>
            <torusGeometry args={[w * 0.48, 0.05, 8, 24]} />
            <meshStandardMaterial color={accentHex} emissive={accentHex} emissiveIntensity={1.4} />
          </mesh>
        </group>
      )}

      {(node.district === 'service' || node.district === 'ai') && (
        <group>
          {/* Primary Tower */}
          <mesh position={[0, node.height / 2, 0]} castShadow>
            <boxGeometry args={[w * 0.82, node.height, d * 0.82]} />
            <meshStandardMaterial color="#091326" metalness={0.85} roughness={0.2} />
          </mesh>
          {/* Upper Crown */}
          <mesh position={[0, node.height + 0.25, 0]}>
            <boxGeometry args={[w * 0.55, 0.5, d * 0.55]} />
            <meshStandardMaterial color="#111d38" metalness={0.9} roughness={0.18} />
          </mesh>
          {/* Neon Data Floor Bands (Replica/CPU indicators) */}
          {floorBands.map((y, idx) => (
            <mesh key={idx} position={[0, y, 0]}>
              <boxGeometry args={[w * 0.86, 0.09, d * 0.86]} />
              <meshStandardMaterial
                color={accentHex}
                emissive={accentHex}
                emissiveIntensity={0.8 + (node.cpu / 100) * 1.1}
              />
            </mesh>
          ))}
          {/* AI Floating Core */}
          {node.district === 'ai' && (
            <>
              <mesh ref={coreRef} position={[0, node.height + 0.9, 0]}>
                <octahedronGeometry args={[0.42, 0]} />
                <meshStandardMaterial color={accentHex} emissive={accentHex} emissiveIntensity={2.0} />
              </mesh>
              <mesh ref={ringRef} position={[0, node.height + 0.9, 0]}>
                <torusGeometry args={[0.78, 0.04, 10, 32]} />
                <meshStandardMaterial color={accentHex} emissive={accentHex} emissiveIntensity={1.6} />
              </mesh>
            </>
          )}
        </group>
      )}

      {node.district === 'queue' && (
        <group>
          <mesh position={[0, node.height * 0.35, 0]} castShadow>
            <cylinderGeometry args={[w * 0.48, w * 0.56, node.height * 0.7, 12]} />
            <meshStandardMaterial color="#0a1829" metalness={0.85} roughness={0.2} />
          </mesh>
          <mesh ref={ringRef} position={[0, node.height * 0.75, 0]}>
            <torusGeometry args={[w * 0.62, 0.14, 16, 40]} />
            <meshStandardMaterial color={accentHex} emissive={accentHex} emissiveIntensity={1.5} />
          </mesh>
          <mesh ref={coreRef} position={[0, node.height * 0.75, 0]}>
            <icosahedronGeometry args={[0.38, 1]} />
            <meshStandardMaterial color={accentHex} emissive={accentHex} emissiveIntensity={2.1} />
          </mesh>
        </group>
      )}

      {(node.district === 'database' || node.district === 'storage') && (
        <group>
          <mesh position={[0, node.height / 2, 0]} castShadow>
            <cylinderGeometry args={[w * 0.56, w * 0.56, node.height, 8]} />
            <meshStandardMaterial color="#0c1426" metalness={0.88} roughness={0.18} />
          </mesh>
          {[0.25, 0.55, 0.85].map((ratio, idx) => (
            <mesh key={idx} position={[0, node.height * ratio, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[w * 0.6, 0.05, 10, 8]} />
              <meshStandardMaterial color={accentHex} emissive={accentHex} emissiveIntensity={1.4} />
            </mesh>
          ))}
          <mesh ref={ringRef} position={[0, node.height + 0.45, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[w * 0.45, 0.05, 10, 32]} />
            <meshStandardMaterial color={accentHex} emissive={accentHex} emissiveIntensity={1.8} />
          </mesh>
        </group>
      )}

      {/* Critical / Under-Attack Emergency Sky Beam */}
      {isAlert && (
        <mesh ref={beaconRef} position={[0, node.height + 12, 0]}>
          <cylinderGeometry args={[0.14, 0.45, 24, 12, 1, true]} />
          <meshBasicMaterial
            color={accentHex}
            transparent
            opacity={0.28}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Floating Holographic Label */}
      <Html
        position={[0, node.height + (node.district === 'ai' ? 1.85 : 1.05), 0]}
        center
        distanceFactor={24}
        style={{ pointerEvents: 'none' }}
      >
        <div
          className={`whitespace-nowrap rounded-md border px-2.5 py-1 text-[11px] font-mono backdrop-blur-md transition-all duration-150 ${
            isSelected || isHovered || isAlert
              ? 'scale-105 border-cyan-400/70 bg-slate-950/90 text-white shadow-[0_0_20px_rgba(0,240,255,0.35)]'
              : 'border-slate-700/60 bg-slate-950/65 text-slate-300'
          }`}
        >
          <div className="flex items-center gap-1.5">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ backgroundColor: accentHex, boxShadow: `0 0 8px ${accentHex}` }}
            />
            <span className="font-semibold tracking-tight">{node.name}</span>
          </div>
          {(isSelected || isHovered || isAlert) && (
            <div className="mt-0.5 flex items-center gap-2 text-[10px] text-slate-400">
              <span>CPU {node.cpu}%</span>
              <span>•</span>
              <span>{node.latencyMs}ms</span>
              <span>•</span>
              <span style={{ color: accentHex }}>{node.rps.toLocaleString()} rps</span>
            </div>
          )}
        </div>
      </Html>
    </group>
  );
}
