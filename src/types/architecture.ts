export type NodeDistrict =
  | 'edge'
  | 'gateway'
  | 'service'
  | 'ai'
  | 'queue'
  | 'database'
  | 'storage';

export type NodeStatus = 'healthy' | 'degraded' | 'critical' | 'under-attack';

export type ProtocolType = 'HTTPS' | 'gRPC' | 'Kafka' | 'Redis' | 'SQL' | 'WebSocket';

export type ChaosScenario =
  | 'normal'
  | 'traffic-spike'
  | 'ddos-wave'
  | 'db-deadlock'
  | 'cache-stampede';

export interface ServiceNode {
  id: string;
  name: string;
  district: NodeDistrict;
  role: string;
  position: [number, number, number];
  height: number;
  footprint: [number, number];
  replicas: number;
  baseCpu: number;
  baseLatencyMs: number;
  cpu: number;
  memory: number;
  latencyMs: number;
  rps: number;
  errorRate: number;
  status: NodeStatus;
  techStack: string[];
  description: string;
  port: number;
  manualFault?: boolean;
}

export interface TrafficEdge {
  id: string;
  from: string;
  to: string;
  protocol: ProtocolType;
  weight: number;
}

export interface CityTopology {
  id: string;
  name: string;
  subtitle: string;
  sourceLabel: string;
  nodes: ServiceNode[];
  edges: TrafficEdge[];
}

export interface ScrollChapter {
  id: string;
  index: number;
  badge: string;
  title: string;
  subtitle: string;
  description: string;
  districtFocus: NodeDistrict | 'all';
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
}

export interface LogEntry {
  id: string;
  timestamp: string;
  nodeId: string;
  nodeName: string;
  level: 'INFO' | 'WARN' | 'ERROR' | 'ATTACK';
  message: string;
  latencyMs: number;
}

export interface GlobalMetrics {
  totalRps: number;
  avgLatencyMs: number;
  errorRate: number;
  activePackets: number;
  healthScore: number;
}
