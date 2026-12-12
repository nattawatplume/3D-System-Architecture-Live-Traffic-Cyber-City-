import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Cpu,
  HardDrive,
  Minus,
  Plus,
  RotateCw,
  Server,
  X,
} from 'lucide-react';
import { useCityStore } from '../../store/useCityStore';

export function NodeInspectorDrawer() {
  const selectedNodeId = useCityStore((s) => s.selectedNodeId);
  const topology = useCityStore((s) => s.topology);
  const logs = useCityStore((s) => s.logs);
  const selectNode = useCityStore((s) => s.selectNode);
  const scaleNodeReplicas = useCityStore((s) => s.scaleNodeReplicas);
  const toggleNodeFault = useCityStore((s) => s.toggleNodeFault);
  const restartNode = useCityStore((s) => s.restartNode);

  const node = topology.nodes.find((n) => n.id === selectedNodeId);
  const upstream = topology.edges
    .filter((e) => e.to === selectedNodeId)
    .map((e) => ({ edge: e, node: topology.nodes.find((n) => n.id === e.from) }))
    .filter((x) => x.node);
  const downstream = topology.edges
    .filter((e) => e.from === selectedNodeId)
    .map((e) => ({ edge: e, node: topology.nodes.find((n) => n.id === e.to) }))
    .filter((x) => x.node);

  const nodeLogs = logs.filter((l) => l.nodeId === selectedNodeId).slice(0, 8);

  return (
    <AnimatePresence>
      {node && (
        <motion.aside
          initial={{ x: 380, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 380, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 280, damping: 28 }}
          className="pointer-events-auto fixed bottom-20 right-4 top-20 z-30 flex w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-cyan-500/35 bg-slate-950/90 backdrop-blur-2xl shadow-[0_0_50px_rgba(0,0,0,0.75)]"
        >
          {/* Header */}
          <div className="flex items-start justify-between border-b border-slate-800/80 p-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded bg-cyan-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-cyan-300">
                  {node.district}
                </span>
                <span
                  className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                    node.status === 'healthy'
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : node.status === 'degraded'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-rose-500/25 text-rose-300'
                  }`}
                >
                  {node.status}
                </span>
              </div>
              <h3 className="mt-1.5 font-display text-lg font-bold text-white">{node.name}</h3>
              <p className="font-mono text-[11px] text-slate-400">
                {node.role} • :{node.port}
              </p>
            </div>
            <button
              onClick={() => selectNode(null)}
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            <p className="text-xs leading-relaxed text-slate-300">{node.description}</p>

            {/* Tech Stack */}
            <div className="flex flex-wrap gap-1.5">
              {node.techStack.map((tech) => (
                <span
                  key={tech}
                  className="rounded-md border border-slate-700/80 bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-slate-300"
                >
                  {tech}
                </span>
              ))}
            </div>

            {/* Live Metrics */}
            <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-900/50 p-3 font-mono text-xs">
              <div>
                <div className="mb-1 flex justify-between text-[11px]">
                  <span className="flex items-center gap-1.5 text-slate-400">
                    <Cpu className="h-3.5 w-3.5 text-cyan-400" /> CPU LOAD
                  </span>
                  <span className={node.cpu > 85 ? 'text-rose-400' : 'text-cyan-300'}>{node.cpu}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full transition-all duration-300 ${
                      node.cpu > 85 ? 'bg-rose-500' : 'bg-cyan-400'
                    }`}
                    style={{ width: `${node.cpu}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-1 flex justify-between text-[11px]">
                  <span className="flex items-center gap-1.5 text-slate-400">
                    <HardDrive className="h-3.5 w-3.5 text-indigo-400" /> MEMORY
                  </span>
                  <span className="text-indigo-300">{node.memory}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-indigo-400 transition-all duration-300"
                    style={{ width: `${node.memory}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                <div className="rounded-lg bg-slate-950/80 p-2">
                  <div className="text-[10px] text-slate-500">RPS</div>
                  <div className="font-bold text-cyan-300">{node.rps.toLocaleString()}</div>
                </div>
                <div className="rounded-lg bg-slate-950/80 p-2">
                  <div className="text-[10px] text-slate-500">LATENCY</div>
                  <div className="font-bold text-amber-300">{node.latencyMs}ms</div>
                </div>
                <div className="rounded-lg bg-slate-950/80 p-2">
                  <div className="text-[10px] text-slate-500">ERRORS</div>
                  <div className={`font-bold ${node.errorRate > 2 ? 'text-rose-400' : 'text-emerald-300'}`}>
                    {node.errorRate}%
                  </div>
                </div>
              </div>
            </div>

            {/* Interactive Controls */}
            <div className="space-y-2">
              <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 px-3 py-2">
                <span className="flex items-center gap-1.5 font-mono text-xs text-slate-300">
                  <Server className="h-3.5 w-3.5 text-cyan-400" />
                  Replicas: <strong className="text-white">{node.replicas} pods</strong>
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => scaleNodeReplicas(node.id, -1)}
                    className="rounded-md border border-slate-700 bg-slate-800 p-1 text-slate-200 hover:border-cyan-400"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => scaleNodeReplicas(node.id, 1)}
                    className="rounded-md border border-slate-700 bg-slate-800 p-1 text-slate-200 hover:border-cyan-400"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => toggleNodeFault(node.id)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    node.manualFault
                      ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                      : 'border-rose-500/50 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                  }`}
                >
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>{node.manualFault ? 'Clear Fault' : 'Inject Fault'}</span>
                </button>
                <button
                  onClick={() => restartNode(node.id)}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  <span>Rolling Restart</span>
                </button>
              </div>
            </div>

            {/* Dependency Links */}
            <div className="space-y-2">
              <div className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                Connected Highways
              </div>
              {upstream.length === 0 && downstream.length === 0 && (
                <p className="font-mono text-[11px] text-slate-500">No active edges.</p>
              )}
              <div className="space-y-1.5">
                {upstream.map(({ edge, node: src }) => (
                  <button
                    key={edge.id}
                    onClick={() => src && selectNode(src.id)}
                    className="flex w-full items-center justify-between rounded-lg border border-slate-800 bg-slate-900/50 px-2.5 py-1.5 font-mono text-[11px] text-slate-300 hover:border-cyan-400/50"
                  >
                    <span className="truncate">{src?.name}</span>
                    <span className="flex items-center gap-1 text-cyan-400">
                      {edge.protocol} <ArrowRight className="h-3 w-3" /> IN
                    </span>
                  </button>
                ))}
                {downstream.map(({ edge, node: dst }) => (
                  <button
                    key={edge.id}
                    onClick={() => dst && selectNode(dst.id)}
                    className="flex w-full items-center justify-between rounded-lg border border-slate-800 bg-slate-900/50 px-2.5 py-1.5 font-mono text-[11px] text-slate-300 hover:border-cyan-400/50"
                  >
                    <span className="flex items-center gap-1 text-emerald-400">
                      OUT <ArrowRight className="h-3 w-3" /> {edge.protocol}
                    </span>
                    <span className="truncate">{dst?.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Node Logs */}
            <div>
              <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-500">
                <Activity className="h-3 w-3 text-cyan-400" /> Recent Node Events
              </div>
              <div className="space-y-1 font-mono text-[10px]">
                {nodeLogs.length === 0 ? (
                  <div className="rounded bg-slate-900/40 p-2 text-slate-500">
                    Listening for next telemetry packet...
                  </div>
                ) : (
                  nodeLogs.map((l) => (
                    <div key={l.id} className="rounded border border-slate-800/70 bg-slate-900/50 p-2">
                      <span className="text-slate-500">[{l.timestamp}] </span>
                      <span className="text-slate-300">{l.message}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
