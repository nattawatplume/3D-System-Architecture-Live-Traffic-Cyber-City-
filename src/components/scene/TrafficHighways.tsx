import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useCityStore } from '../../store/useCityStore';
import { ProtocolType, ServiceNode, TrafficEdge } from '../../types/architecture';

const PROTOCOL_COLORS: Record<ProtocolType, string> = {
  HTTPS: '#00f0ff',
  gRPC: '#818cf8',
  Kafka: '#00ff9d',
  Redis: '#ff5599',
  SQL: '#ffb800',
  WebSocket: '#e879f9',
};

interface CurveRoute {
  edge: TrafficEdge;
  curve: THREE.CatmullRomCurve3;
  tubeGeo: THREE.TubeGeometry;
  baseColor: THREE.Color;
}

interface PacketParticle {
  routeIdx: number;
  progress: number;
  speed: number;
  scale: number;
}

export function TrafficHighways() {
  const topology = useCityStore((s) => s.topology);
  const selectedNodeId = useCityStore((s) => s.selectedNodeId);

  const instancedRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tempColor = useMemo(() => new THREE.Color(), []);

  const nodeMap = useMemo(() => {
    const map = new Map<string, ServiceNode>();
    topology.nodes.forEach((n) => map.set(n.id, n));
    return map;
  }, [topology.nodes]);

  const routes = useMemo<CurveRoute[]>(() => {
    const list: CurveRoute[] = [];
    topology.edges.forEach((edge, i) => {
      const fromNode = nodeMap.get(edge.from);
      const toNode = nodeMap.get(edge.to);
      if (!fromNode || !toNode) return;

      const start = new THREE.Vector3(fromNode.position[0], 0.55 + (i % 3) * 0.22, fromNode.position[2]);
      const end = new THREE.Vector3(toNode.position[0], 0.55 + (i % 3) * 0.22, toNode.position[2]);
      const mid = start.clone().lerp(end, 0.5);
      // Graceful cyber-bridge arc
      const dist = start.distanceTo(end);
      mid.y += Math.min(2.8, Math.max(0.7, dist * 0.14));

      const curve = new THREE.CatmullRomCurve3([start, mid, end]);
      const tubeGeo = new THREE.TubeGeometry(curve, 28, 0.045, 6, false);

      list.push({
        edge,
        curve,
        tubeGeo,
        baseColor: new THREE.Color(PROTOCOL_COLORS[edge.protocol] || '#00f0ff'),
      });
    });
    return list;
  }, [topology.edges, nodeMap]);

  const MAX_PACKETS = 420;
  const particles = useMemo<PacketParticle[]>(() => {
    if (routes.length === 0) return [];
    return Array.from({ length: MAX_PACKETS }, (_, i) => ({
      routeIdx: i % routes.length,
      progress: Math.random(),
      speed: 0.22 + Math.random() * 0.36,
      scale: 0.8 + Math.random() * 0.65,
    }));
  }, [routes.length]);

  useFrame((_, delta) => {
    const mesh = instancedRef.current;
    if (!mesh || routes.length === 0) return;

    const { rpsMultiplier, chaosScenario, isPaused, topology: liveTopo } = useCityStore.getState();
    if (isPaused) return;

    const liveMap = new Map(liveTopo.nodes.map((n) => [n.id, n]));
    const activeCount = Math.min(
      MAX_PACKETS,
      Math.max(40, Math.round(90 * rpsMultiplier * (chaosScenario === 'traffic-spike' || chaosScenario === 'ddos-wave' ? 2.1 : 1))),
    );
    const speedFactor =
      chaosScenario === 'db-deadlock'
        ? 0.45
        : chaosScenario === 'traffic-spike' || chaosScenario === 'ddos-wave'
          ? 1.9
          : 0.85 + rpsMultiplier * 0.45;

    for (let i = 0; i < MAX_PACKETS; i++) {
      if (i >= activeCount) {
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        continue;
      }

      const p = particles[i];
      const route = routes[p.routeIdx];
      if (!route) continue;

      const fromLive = liveMap.get(route.edge.from);
      const toLive = liveMap.get(route.edge.to);
      const isBad =
        fromLive?.status === 'critical' ||
        toLive?.status === 'critical' ||
        fromLive?.status === 'under-attack' ||
        toLive?.status === 'under-attack';
      const isSlow = fromLive?.status === 'degraded' || toLive?.status === 'degraded';

      const localSpeed = isBad ? p.speed * 0.35 : isSlow ? p.speed * 0.6 : p.speed * speedFactor;
      p.progress = (p.progress + delta * localSpeed) % 1;

      const point = route.curve.getPointAt(p.progress);
      const tangent = route.curve.getTangentAt(p.progress);

      dummy.position.copy(point);
      dummy.lookAt(point.clone().add(tangent));
      dummy.scale.set(p.scale, p.scale, p.scale * 2.2);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      if (chaosScenario === 'ddos-wave' && route.edge.protocol === 'HTTPS') {
        tempColor.set('#ff007a');
      } else if (isBad) {
        tempColor.set('#ff2a5f');
      } else if (isSlow) {
        tempColor.set('#ffb800');
      } else {
        tempColor.copy(route.baseColor);
      }
      mesh.setColorAt(i, tempColor);
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <group>
      {/* Glowing Conduit Highways */}
      {routes.map((r) => {
        const highlighted =
          selectedNodeId === null ||
          selectedNodeId === r.edge.from ||
          selectedNodeId === r.edge.to;
        return (
          <mesh key={r.edge.id} geometry={r.tubeGeo}>
            <meshBasicMaterial
              color={r.baseColor}
              transparent
              opacity={highlighted ? 0.34 : 0.08}
            />
          </mesh>
        );
      })}

      {/* High-FPS Instanced Data Packets */}
      <instancedMesh ref={instancedRef} args={[undefined, undefined, MAX_PACKETS]}>
        <boxGeometry args={[0.13, 0.13, 0.24]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  );
}
