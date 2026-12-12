import { create } from 'zustand';
import { PRESET_TOPOLOGIES, SCROLL_CHAPTERS } from '../data/presets';
import {
  ChaosScenario,
  CityTopology,
  GlobalMetrics,
  LogEntry,
  NodeStatus,
  ServiceNode,
} from '../types/architecture';
import { cyberSound } from '../utils/sound';

export type ViewMode = 'tour' | 'free';

interface CityState {
  topology: CityTopology;
  viewMode: ViewMode;
  activeChapterIndex: number;
  scrollProgress: number;
  rpsMultiplier: number;
  chaosScenario: ChaosScenario;
  isPaused: boolean;
  selectedNodeId: string | null;
  hoveredNodeId: string | null;
  soundEnabled: boolean;
  logs: LogEntry[];
  globalMetrics: GlobalMetrics;
  latencyHistory: number[];

  setViewMode: (mode: ViewMode) => void;
  setScrollProgress: (progress: number) => void;
  setActiveChapterIndex: (index: number) => void;
  setRpsMultiplier: (mult: number) => void;
  setChaosScenario: (scenario: ChaosScenario) => void;
  togglePaused: () => void;
  selectNode: (nodeId: string | null) => void;
  hoverNode: (nodeId: string | null) => void;
  toggleSound: () => void;
  loadPreset: (presetId: string) => void;
  loadCustomTopology: (topology: CityTopology) => void;
  scaleNodeReplicas: (nodeId: string, delta: number) => void;
  toggleNodeFault: (nodeId: string) => void;
  restartNode: (nodeId: string) => void;
  tickSimulation: () => void;
}

function nowTime(): string {
  const d = new Date();
  return d.toTimeString().split(' ')[0];
}

function computeInitialMetrics(nodes: ServiceNode[]): GlobalMetrics {
  const totalRps = nodes.reduce((acc, n) => acc + n.rps, 0);
  const avgLatencyMs = Math.round(nodes.reduce((acc, n) => acc + n.latencyMs, 0) / Math.max(1, nodes.length));
  return {
    totalRps,
    avgLatencyMs,
    errorRate: 0.04,
    activePackets: Math.min(450, Math.max(60, Math.round(totalRps / 80))),
    healthScore: 99,
  };
}

const initialTopology = PRESET_TOPOLOGIES[0];

export const useCityStore = create<CityState>((set, get) => ({
  topology: initialTopology,
  viewMode: 'tour',
  activeChapterIndex: 0,
  scrollProgress: 0,
  rpsMultiplier: 1.0,
  chaosScenario: 'normal',
  isPaused: false,
  selectedNodeId: null,
  hoveredNodeId: null,
  soundEnabled: false,
  logs: [
    {
      id: 'init-1',
      timestamp: nowTime(),
      nodeId: initialTopology.nodes[0].id,
      nodeName: initialTopology.nodes[0].name,
      level: 'INFO',
      message: 'Cyber-City telemetry mesh initialized. All districts nominal.',
      latencyMs: 8,
    },
  ],
  globalMetrics: computeInitialMetrics(initialTopology.nodes),
  latencyHistory: [24, 23, 25, 22, 26, 24, 23, 25, 27, 24, 23, 24],

  setViewMode: (mode) => {
    cyberSound.click();
    set({ viewMode: mode });
  },

  setScrollProgress: (progress) => {
    const clamped = Math.max(0, Math.min(1, progress));
    const idx = Math.min(
      SCROLL_CHAPTERS.length - 1,
      Math.floor(clamped * SCROLL_CHAPTERS.length),
    );
    set({ scrollProgress: clamped, activeChapterIndex: idx });
  },

  setActiveChapterIndex: (index) => {
    cyberSound.click();
    set({ activeChapterIndex: index, viewMode: 'tour' });
  },

  setRpsMultiplier: (mult) => set({ rpsMultiplier: mult }),

  setChaosScenario: (scenario) => {
    if (scenario !== 'normal') {
      cyberSound.alert();
    } else {
      cyberSound.click();
    }
    const labelMap: Record<ChaosScenario, string> = {
      normal: 'Chaos cleared. System returning to nominal equilibrium.',
      'traffic-spike': 'FLASH SPIKE DETECTED: 4.5x concurrent load surging through Edge & Compute.',
      'ddos-wave': 'DDoS BOTNET WAVE: Malicious L7 flood striking Edge Perimeter!',
      'db-deadlock': 'CRITICAL LOCK: Primary Database deadlock causing upstream cascade!',
      'cache-stampede': 'CACHE STAMPEDE: Memory cache miss storm flooding persistence vaults!',
    };
    const log: LogEntry = {
      id: `chaos-${Date.now()}`,
      timestamp: nowTime(),
      nodeId: 'system',
      nodeName: 'CHAOS ENGINE',
      level: scenario === 'normal' ? 'INFO' : scenario === 'ddos-wave' ? 'ATTACK' : 'ERROR',
      message: labelMap[scenario],
      latencyMs: scenario === 'normal' ? 12 : 420,
    };
    set((s) => ({
      chaosScenario: scenario,
      logs: [log, ...s.logs].slice(0, 45),
    }));
  },

  togglePaused: () => {
    cyberSound.click();
    set((s) => ({ isPaused: !s.isPaused }));
  },

  selectNode: (nodeId) => {
    if (nodeId) cyberSound.selectNode();
    set({ selectedNodeId: nodeId });
  },

  hoverNode: (nodeId) => set({ hoveredNodeId: nodeId }),

  toggleSound: () =>
    set((s) => {
      const next = !s.soundEnabled;
      cyberSound.enabled = next;
      if (next) cyberSound.selectNode();
      return { soundEnabled: next };
    }),

  loadPreset: (presetId) => {
    const found = PRESET_TOPOLOGIES.find((p) => p.id === presetId);
    if (!found) return;
    cyberSound.selectNode();
    const cloned: CityTopology = JSON.parse(JSON.stringify(found));
    set({
      topology: cloned,
      selectedNodeId: null,
      chaosScenario: 'normal',
      rpsMultiplier: 1.0,
      globalMetrics: computeInitialMetrics(cloned.nodes),
      logs: [
        {
          id: `load-${Date.now()}`,
          timestamp: nowTime(),
          nodeId: 'system',
          nodeName: cloned.name,
          level: 'INFO',
          message: `Switched topology to ${cloned.name} (${cloned.nodes.length} nodes, ${cloned.edges.length} links).`,
          latencyMs: 10,
        },
      ],
    });
  },

  loadCustomTopology: (topology) => {
    cyberSound.selectNode();
    set({
      topology,
      selectedNodeId: null,
      chaosScenario: 'normal',
      rpsMultiplier: 1.0,
      viewMode: 'free',
      globalMetrics: computeInitialMetrics(topology.nodes),
      logs: [
        {
          id: `import-${Date.now()}`,
          timestamp: nowTime(),
          nodeId: 'system',
          nodeName: topology.name,
          level: 'INFO',
          message: `Deployed custom architecture: ${topology.name} (${topology.nodes.length} nodes).`,
          latencyMs: 14,
        },
      ],
    });
  },

  scaleNodeReplicas: (nodeId, delta) => {
    cyberSound.click();
    set((s) => {
      const nodes = s.topology.nodes.map((n) => {
        if (n.id !== nodeId) return n;
        const nextReplicas = Math.max(1, Math.min(12, n.replicas + delta));
        const nextHeight = Math.max(3.6, Math.min(12, n.height + delta * 0.45));
        return { ...n, replicas: nextReplicas, height: nextHeight };
      });
      const target = nodes.find((n) => n.id === nodeId);
      const log: LogEntry = {
        id: `scale-${Date.now()}`,
        timestamp: nowTime(),
        nodeId,
        nodeName: target?.name || nodeId,
        level: 'INFO',
        message: `Scaled replicas to ${target?.replicas ?? 1} pods.`,
        latencyMs: target?.latencyMs ?? 20,
      };
      return {
        topology: { ...s.topology, nodes },
        logs: [log, ...s.logs].slice(0, 45),
      };
    });
  },

  toggleNodeFault: (nodeId) => {
    cyberSound.alert();
    set((s) => {
      let triggered = false;
      const nodes = s.topology.nodes.map((n) => {
        if (n.id !== nodeId) return n;
        triggered = !n.manualFault;
        return { ...n, manualFault: triggered };
      });
      const target = nodes.find((n) => n.id === nodeId);
      const log: LogEntry = {
        id: `fault-${Date.now()}`,
        timestamp: nowTime(),
        nodeId,
        nodeName: target?.name || nodeId,
        level: triggered ? 'ERROR' : 'INFO',
        message: triggered
          ? `Fault injected on ${target?.name}: circuit breaker tripped.`
          : `Fault cleared on ${target?.name}: pods recovering.`,
        latencyMs: triggered ? 540 : 18,
      };
      return {
        topology: { ...s.topology, nodes },
        logs: [log, ...s.logs].slice(0, 45),
      };
    });
  },

  restartNode: (nodeId) => {
    cyberSound.selectNode();
    set((s) => {
      const nodes = s.topology.nodes.map((n) =>
        n.id === nodeId
          ? { ...n, manualFault: false, cpu: n.baseCpu, errorRate: 0.01, status: 'healthy' as NodeStatus }
          : n,
      );
      const target = nodes.find((n) => n.id === nodeId);
      const log: LogEntry = {
        id: `restart-${Date.now()}`,
        timestamp: nowTime(),
        nodeId,
        nodeName: target?.name || nodeId,
        level: 'INFO',
        message: `Rolling restart completed on ${target?.name}. Connections drained cleanly.`,
        latencyMs: target?.baseLatencyMs ?? 15,
      };
      return {
        topology: { ...s.topology, nodes },
        logs: [log, ...s.logs].slice(0, 45),
      };
    });
  },

  tickSimulation: () => {
    const state = get();
    if (state.isPaused) return;

    const { topology, rpsMultiplier, chaosScenario } = state;
    const scenarioMult = chaosScenario === 'traffic-spike' ? 3.8 : chaosScenario === 'ddos-wave' ? 4.4 : 1.0;
    const effectiveMult = rpsMultiplier * scenarioMult;

    // Identify manually faulted nodes to propagate light backpressure
    const faultedIds = new Set(topology.nodes.filter((n) => n.manualFault).map((n) => n.id));
    const upstreamOfFault = new Set<string>();
    topology.edges.forEach((e) => {
      if (faultedIds.has(e.to)) upstreamOfFault.add(e.from);
    });

    const updatedNodes: ServiceNode[] = topology.nodes.map((node) => {
      const jitter = (Math.random() - 0.5) * 8;
      const replicaRelief = 3 / Math.max(1, node.replicas);
      let cpu = Math.min(99, Math.max(8, node.baseCpu * (0.6 + effectiveMult * 0.4 * replicaRelief) + jitter));
      let latencyMs = Math.max(1, Math.round(node.baseLatencyMs * (0.7 + effectiveMult * 0.35 * replicaRelief) + Math.random() * 4));
      let errorRate = 0.02;
      let status: NodeStatus = 'healthy';
      let rps = Math.round((node.baseCpu * 42 + 400) * effectiveMult);

      if (chaosScenario === 'ddos-wave' && (node.district === 'edge' || node.district === 'gateway')) {
        cpu = Math.min(99, 86 + Math.random() * 12);
        latencyMs += 95;
        errorRate = 4.8;
        status = 'under-attack';
        rps = Math.round(rps * 2.2);
      } else if (chaosScenario === 'db-deadlock' && (node.district === 'database' || node.district === 'service')) {
        if (node.district === 'database') {
          cpu = 96 + Math.random() * 3;
          latencyMs = 480 + Math.round(Math.random() * 220);
          errorRate = 18.5;
          status = 'critical';
        } else {
          cpu = Math.min(95, cpu + 28);
          latencyMs += 190;
          errorRate = 6.2;
          status = 'degraded';
        }
      } else if (chaosScenario === 'cache-stampede' && (node.district === 'queue' || node.district === 'database')) {
        cpu = Math.min(98, 82 + Math.random() * 15);
        latencyMs += 210;
        errorRate = 7.4;
        status = node.district === 'database' ? 'critical' : 'degraded';
      } else if (chaosScenario === 'traffic-spike') {
        if (cpu > 88) {
          status = 'degraded';
          errorRate = 1.4;
        }
      }

      if (node.manualFault) {
        cpu = 99;
        latencyMs = 950;
        errorRate = 42.0;
        status = 'critical';
      } else if (upstreamOfFault.has(node.id) && status === 'healthy') {
        latencyMs += 120;
        errorRate = 3.1;
        status = 'degraded';
      } else if (cpu > 90 && status === 'healthy') {
        status = 'degraded';
        errorRate = 1.2;
      }

      return {
        ...node,
        cpu: Math.round(cpu),
        memory: Math.min(98, Math.round(node.memory * 0.7 + cpu * 0.3)),
        latencyMs,
        rps,
        errorRate: Number(errorRate.toFixed(2)),
        status,
      };
    });

    const totalRps = updatedNodes.reduce((acc, n) => acc + n.rps, 0);
    const avgLatencyMs = Math.round(
      updatedNodes.reduce((acc, n) => acc + n.latencyMs, 0) / Math.max(1, updatedNodes.length),
    );
    const avgErr = Number(
      (updatedNodes.reduce((acc, n) => acc + n.errorRate, 0) / Math.max(1, updatedNodes.length)).toFixed(2),
    );
    const criticalCount = updatedNodes.filter((n) => n.status === 'critical' || n.status === 'under-attack').length;
    const degradedCount = updatedNodes.filter((n) => n.status === 'degraded').length;
    const healthScore = Math.max(12, Math.round(100 - criticalCount * 24 - degradedCount * 8 - avgErr));

    // Emit occasional contextual log
    let nextLogs = state.logs;
    if (Math.random() < 0.48) {
      const sample = updatedNodes[Math.floor(Math.random() * updatedNodes.length)];
      const level =
        sample.status === 'under-attack'
          ? 'ATTACK'
          : sample.status === 'critical'
            ? 'ERROR'
            : sample.status === 'degraded'
              ? 'WARN'
              : 'INFO';
      const msg =
        level === 'ATTACK'
          ? `Blocked suspicious L7 burst on port ${sample.port} (${sample.rps} req/s)`
          : level === 'ERROR'
            ? `Connection pool exhausted (${sample.latencyMs}ms p99, ${sample.errorRate}% err)`
            : level === 'WARN'
              ? `High CPU saturation ${sample.cpu}% — autoscaler threshold near`
              : `Processed ${sample.rps.toLocaleString()} req/s cleanly (${sample.latencyMs}ms)`;

      const entry: LogEntry = {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: nowTime(),
        nodeId: sample.id,
        nodeName: sample.name,
        level,
        message: msg,
        latencyMs: sample.latencyMs,
      };
      nextLogs = [entry, ...state.logs].slice(0, 45);
    }

    set({
      topology: { ...topology, nodes: updatedNodes },
      logs: nextLogs,
      latencyHistory: [...state.latencyHistory.slice(1), avgLatencyMs],
      globalMetrics: {
        totalRps,
        avgLatencyMs,
        errorRate: avgErr,
        activePackets: Math.min(700, Math.max(80, Math.round(totalRps / 95))),
        healthScore,
      },
    });
  },
}));
