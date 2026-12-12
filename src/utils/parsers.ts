import yaml from 'js-yaml';
import {
  CityTopology,
  NodeDistrict,
  ProtocolType,
  ServiceNode,
  TrafficEdge,
} from '../types/architecture';

function classifyDistrict(name: string, image = ''): NodeDistrict {
  const s = `${name} ${image}`.toLowerCase();
  if (/waf|cloudflare|cdn|edge|firewall|shield/.test(s)) return 'edge';
  if (/nginx|traefik|caddy|envoy|kong|gateway|proxy|ingress|haproxy/.test(s)) return 'gateway';
  if (/ai|llm|ml|model|ollama|vllm|vector|embedding|openai|agent/.test(s)) return 'ai';
  if (/kafka|rabbit|nats|redpanda|redis|memcache|queue|broker|celery|bull/.test(s)) return 'queue';
  if (/postgres|mysql|mongo|mariadb|cockroach|sqlite|dynamo|prisma|db|database/.test(s))
    return 'database';
  if (/s3|minio|storage|bucket|elastic|opensearch|clickhouse|timescale|lake/.test(s))
    return 'storage';
  return 'service';
}

function guessProtocol(targetDistrict: NodeDistrict): ProtocolType {
  if (targetDistrict === 'queue') return 'Kafka';
  if (targetDistrict === 'database') return 'SQL';
  if (targetDistrict === 'gateway' || targetDistrict === 'edge') return 'HTTPS';
  if (targetDistrict === 'storage') return 'HTTPS';
  return 'gRPC';
}

export function autoLayoutCityNodes(nodes: ServiceNode[]): ServiceNode[] {
  const rowZ: Record<NodeDistrict, number> = {
    edge: 12,
    gateway: 11,
    ai: 3,
    service: 3,
    queue: -4.5,
    database: -11.5,
    storage: -11.5,
  };

  const tierGroups: Record<'front' | 'mid' | 'bus' | 'vault', ServiceNode[]> = {
    front: [],
    mid: [],
    bus: [],
    vault: [],
  };

  for (const n of nodes) {
    if (n.district === 'edge' || n.district === 'gateway') tierGroups.front.push(n);
    else if (n.district === 'service' || n.district === 'ai') tierGroups.mid.push(n);
    else if (n.district === 'queue') tierGroups.bus.push(n);
    else tierGroups.vault.push(n);
  }

  const placed: ServiceNode[] = [];
  const placeRow = (group: ServiceNode[], defaultZ: number) => {
    const count = group.length;
    const spacing = count > 4 ? 5.2 : 6.8;
    const startX = -((count - 1) * spacing) / 2;
    group.forEach((node, idx) => {
      const zJitter = count > 3 && idx % 2 === 1 ? 1.8 : 0;
      const z = (rowZ[node.district] ?? defaultZ) + zJitter;
      placed.push({
        ...node,
        position: [Number((startX + idx * spacing).toFixed(2)), 0, z],
      });
    });
  };

  placeRow(tierGroups.front, 11.5);
  placeRow(tierGroups.mid, 3);
  placeRow(tierGroups.bus, -4.5);
  placeRow(tierGroups.vault, -11.5);

  return placed;
}

export function parseDockerCompose(yamlText: string, title = 'DOCKER COMPOSE MESH'): CityTopology {
  const parsed = yaml.load(yamlText) as Record<string, unknown> | null;
  if (!parsed || typeof parsed !== 'object' || !parsed.services || typeof parsed.services !== 'object') {
    throw new Error('Valid "services:" block not found in YAML.');
  }

  const servicesObj = parsed.services as Record<string, Record<string, unknown>>;
  const serviceNames = Object.keys(servicesObj);
  if (serviceNames.length === 0) {
    throw new Error('No services defined inside docker-compose YAML.');
  }

  const rawNodes: ServiceNode[] = serviceNames.map((svcName, index) => {
    const cfg = servicesObj[svcName] || {};
    const image = typeof cfg.image === 'string' ? cfg.image : 'custom-build';
    const district = classifyDistrict(svcName, image);
    const portsRaw = Array.isArray(cfg.ports) ? cfg.ports : [];
    const firstPort = portsRaw.length > 0 ? parseInt(String(portsRaw[0]).split(':')[0], 10) || 8080 : 8080 + index;
    const heightBase = district === 'service' || district === 'ai' ? 6.4 : district === 'gateway' ? 5.6 : 4.6;

    return {
      id: svcName,
      name: svcName,
      district,
      role: `Container (${image})`,
      position: [0, 0, 0],
      height: heightBase + (index % 3) * 0.7,
      footprint: [2.2, 2.2],
      replicas: 2 + (index % 3),
      baseCpu: 28 + ((index * 11) % 35),
      baseLatencyMs: district === 'database' ? 18 : district === 'queue' ? 6 : 16 + (index % 4) * 5,
      cpu: 30,
      memory: 45 + (index % 4) * 7,
      latencyMs: 16,
      rps: 900 + index * 320,
      errorRate: 0.02,
      status: 'healthy',
      techStack: [image.split(':')[0].split('/').pop() || 'Docker', 'Container'],
      description: `Imported from docker-compose service "${svcName}" (${image}).`,
      port: firstPort,
    };
  });

  const nodeMap = new Map(rawNodes.map((n) => [n.id, n]));
  const edges: TrafficEdge[] = [];

  serviceNames.forEach((svcName) => {
    const cfg = servicesObj[svcName] || {};
    const deps = cfg.depends_on;
    let depList: string[] = [];
    if (Array.isArray(deps)) {
      depList = deps.map(String);
    } else if (deps && typeof deps === 'object') {
      depList = Object.keys(deps);
    }

    depList.forEach((dep) => {
      const target = nodeMap.get(dep);
      if (target) {
        edges.push({
          id: `${svcName}->${dep}`,
          from: svcName,
          to: dep,
          protocol: guessProtocol(target.district),
          weight: 0.75,
        });
      }
    });
  });

  // Connect isolated nodes cleanly so traffic flows across the city
  if (edges.length === 0 && rawNodes.length > 1) {
    const front = rawNodes.filter((n) => n.district === 'edge' || n.district === 'gateway');
    const mids = rawNodes.filter((n) => n.district === 'service' || n.district === 'ai');
    const backs = rawNodes.filter((n) => n.district === 'queue' || n.district === 'database' || n.district === 'storage');

    if (front.length > 0 && mids.length > 0) {
      front.forEach((f) =>
        mids.forEach((m) =>
          edges.push({ id: `${f.id}->${m.id}`, from: f.id, to: m.id, protocol: 'gRPC', weight: 0.8 }),
        ),
      );
    }
    if (mids.length > 0 && backs.length > 0) {
      mids.forEach((m, i) => {
        const b = backs[i % backs.length];
        edges.push({
          id: `${m.id}->${b.id}`,
          from: m.id,
          to: b.id,
          protocol: guessProtocol(b.district),
          weight: 0.7,
        });
      });
    }
    if (edges.length === 0) {
      for (let i = 0; i < rawNodes.length - 1; i++) {
        edges.push({
          id: `${rawNodes[i].id}->${rawNodes[i + 1].id}`,
          from: rawNodes[i].id,
          to: rawNodes[i + 1].id,
          protocol: 'gRPC',
          weight: 0.7,
        });
      }
    }
  }

  return {
    id: `compose-${Date.now()}`,
    name: title,
    subtitle: `${rawNodes.length} Services // Docker Compose Topology`,
    sourceLabel: 'Imported // docker-compose.yml',
    nodes: autoLayoutCityNodes(rawNodes),
    edges,
  };
}

export async function importGitHubRepository(repoInput: string): Promise<CityTopology> {
  const cleaned = repoInput
    .trim()
    .replace(/^https?:\/\/github\.com\//i, '')
    .replace(/\.git$/i, '')
    .replace(/^\/+|\/+$/g, '');

  const parts = cleaned.split('/');
  if (parts.length < 2 || !parts[0] || !parts[1]) {
    throw new Error('Please enter a valid GitHub repo like "owner/repo" or full GitHub URL.');
  }
  const owner = parts[0];
  const repo = parts[1];

  const metaRes = await fetch(`https://api.github.com/repos/${owner}/${repo}`);
  if (!metaRes.ok) {
    throw new Error(`GitHub repo "${owner}/${repo}" not found or API rate-limited (${metaRes.status}).`);
  }
  const meta = (await metaRes.json()) as {
    name: string;
    full_name: string;
    description: string | null;
    default_branch: string;
    language: string | null;
    stargazers_count: number;
  };

  const treeRes = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/git/trees/${meta.default_branch}?recursive=1`,
  );
  if (!treeRes.ok) {
    throw new Error('Failed to fetch repository file tree from GitHub.');
  }
  const treeData = (await treeRes.json()) as {
    tree: Array<{ path: string; type: 'blob' | 'tree' }>;
  };

  const paths = treeData.tree.map((t) => t.path);

  // Check if repo has docker-compose.yml at root or near root
  const composePath = paths.find((p) => /^docker-compose(\.ya?ml)$/i.test(p) || /\/docker-compose\.ya?ml$/i.test(p));
  if (composePath) {
    try {
      const rawRes = await fetch(
        `https://raw.githubusercontent.com/${owner}/${repo}/${meta.default_branch}/${composePath}`,
      );
      if (rawRes.ok) {
        const composeText = await rawRes.text();
        const topology = parseDockerCompose(composeText, meta.name.toUpperCase());
        return {
          ...topology,
          subtitle: `${meta.full_name} // Parsed from ${composePath}`,
          sourceLabel: `GitHub // ${meta.full_name}`,
        };
      }
    } catch {
      // Fallback to directory synthesis below
    }
  }

  // Synthesize 3D architecture from real directory/package structure
  const topDirs = Array.from(
    new Set(
      paths
        .filter((p) => p.includes('/'))
        .map((p) => p.split('/')[0])
        .filter((d) => !d.startsWith('.') && !['node_modules', 'dist', 'build', 'docs', 'tests', 'test', '__tests__'].includes(d)),
    ),
  ).slice(0, 8);

  const nodes: ServiceNode[] = [
    {
      id: 'repo-edge',
      name: 'Edge Ingress',
      district: 'edge',
      role: 'CDN / TLS Entry',
      position: [0, 0, 0],
      height: 4.2,
      footprint: [2.2, 2.2],
      replicas: 4,
      baseCpu: 22,
      baseLatencyMs: 7,
      cpu: 22,
      memory: 30,
      latencyMs: 7,
      rps: 2800,
      errorRate: 0.01,
      status: 'healthy',
      techStack: ['HTTPS', 'CDN'],
      description: `Entry perimeter for ${meta.full_name}.`,
      port: 443,
    },
  ];

  const lang = meta.language || 'TypeScript';

  if (topDirs.length === 0) {
    nodes.push(
      {
        id: 'app-core',
        name: `${meta.name} Core`,
        district: 'service',
        role: `${lang} Application Module`,
        position: [0, 0, 0],
        height: 7.0,
        footprint: [2.5, 2.5],
        replicas: 3,
        baseCpu: 40,
        baseLatencyMs: 22,
        cpu: 40,
        memory: 52,
        latencyMs: 22,
        rps: 1800,
        errorRate: 0.02,
        status: 'healthy',
        techStack: [lang, 'Runtime'],
        description: meta.description || `Core runtime extracted from ${meta.full_name}.`,
        port: 3000,
      },
      {
        id: 'repo-db',
        name: 'Primary State Store',
        district: 'database',
        role: 'Persistence Layer',
        position: [0, 0, 0],
        height: 5.0,
        footprint: [2.4, 2.4],
        replicas: 2,
        baseCpu: 32,
        baseLatencyMs: 14,
        cpu: 32,
        memory: 60,
        latencyMs: 14,
        rps: 900,
        errorRate: 0.01,
        status: 'healthy',
        techStack: ['SQL', 'Storage'],
        description: 'Inferred persistence layer.',
        port: 5432,
      },
    );
  } else {
    topDirs.forEach((dir, idx) => {
      const fileCount = paths.filter((p) => p.startsWith(`${dir}/`)).length;
      const district = classifyDistrict(dir, lang);
      nodes.push({
        id: `dir-${dir}`,
        name: dir,
        district,
        role: `Module (${fileCount} files)`,
        position: [0, 0, 0],
        height: Math.min(9.5, 4.4 + Math.log2(fileCount + 1) * 1.1),
        footprint: [2.2, 2.2],
        replicas: Math.max(2, Math.min(6, Math.ceil(fileCount / 12))),
        baseCpu: 25 + ((idx * 13) % 42),
        baseLatencyMs: district === 'database' ? 17 : 12 + idx * 4,
        cpu: 30,
        memory: 45 + (idx % 4) * 6,
        latencyMs: 15,
        rps: 1100 + fileCount * 45,
        errorRate: 0.02,
        status: 'healthy',
        techStack: [lang, `${fileCount} files`],
        description: `Directory "${dir}/" in ${meta.full_name} containing ${fileCount} tracked artifacts.`,
        port: 8000 + idx,
      });
    });

    if (!nodes.some((n) => n.district === 'database' || n.district === 'storage')) {
      nodes.push({
        id: 'repo-store',
        name: 'State & Artifact Vault',
        district: 'database',
        role: 'Repository Persistence Tier',
        position: [0, 0, 0],
        height: 4.8,
        footprint: [2.4, 2.4],
        replicas: 2,
        baseCpu: 29,
        baseLatencyMs: 15,
        cpu: 29,
        memory: 54,
        latencyMs: 15,
        rps: 950,
        errorRate: 0.01,
        status: 'healthy',
        techStack: ['PostgreSQL', 'S3'],
        description: 'Synthesized data layer supporting repository modules.',
        port: 5432,
      });
    }
  }

  const edges: TrafficEdge[] = [];
  const edgeNode = nodes[0];
  const midNodes = nodes.filter((n) => n.id !== edgeNode.id && n.district !== 'database' && n.district !== 'storage');
  const dataNodes = nodes.filter((n) => n.district === 'database' || n.district === 'storage');

  midNodes.forEach((m) => {
    edges.push({
      id: `${edgeNode.id}->${m.id}`,
      from: edgeNode.id,
      to: m.id,
      protocol: 'HTTPS',
      weight: 0.85,
    });
  });

  if (midNodes.length > 0 && dataNodes.length > 0) {
    midNodes.forEach((m, idx) => {
      const target = dataNodes[idx % dataNodes.length];
      edges.push({
        id: `${m.id}->${target.id}`,
        from: m.id,
        to: target.id,
        protocol: guessProtocol(target.district),
        weight: 0.7,
      });
    });
  }

  return {
    id: `gh-${owner}-${repo}`,
    name: meta.name.toUpperCase(),
    subtitle: `${meta.full_name} (${meta.stargazers_count.toLocaleString()} ★ // ${lang})`,
    sourceLabel: `GitHub // ${meta.full_name}`,
    nodes: autoLayoutCityNodes(nodes),
    edges,
  };
}

export function parseCustomJsonTopology(jsonText: string): CityTopology {
  const data = JSON.parse(jsonText) as Partial<CityTopology>;
  if (!Array.isArray(data.nodes) || !Array.isArray(data.edges)) {
    throw new Error('JSON must contain "nodes" and "edges" arrays.');
  }
  const hasPositions = data.nodes.every((n) => Array.isArray(n.position) && n.position.length === 3);
  return {
    id: data.id || `custom-${Date.now()}`,
    name: data.name || 'CUSTOM CYBER-CITY',
    subtitle: data.subtitle || 'User-Defined 3D Architecture',
    sourceLabel: 'Imported // JSON',
    nodes: hasPositions ? (data.nodes as ServiceNode[]) : autoLayoutCityNodes(data.nodes as ServiceNode[]),
    edges: data.edges as TrafficEdge[],
  };
}
