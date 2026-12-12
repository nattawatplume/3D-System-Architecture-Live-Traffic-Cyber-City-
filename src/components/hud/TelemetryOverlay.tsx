import { ChevronDown, ChevronUp, Terminal } from 'lucide-react';
import { useState } from 'react';
import { useCityStore } from '../../store/useCityStore';

export function TelemetryOverlay() {
  const viewMode = useCityStore((s) => s.viewMode);
  const globalMetrics = useCityStore((s) => s.globalMetrics);
  const latencyHistory = useCityStore((s) => s.latencyHistory);
  const logs = useCityStore((s) => s.logs);
  const selectNode = useCityStore((s) => s.selectNode);
  const setViewMode = useCityStore((s) => s.setViewMode);

  const [logsExpanded, setLogsExpanded] = useState(true);

  // In tour mode keep left column super clean for story cards
  if (viewMode === 'tour') {
    return (
      <div className="pointer-events-none fixed right-6 top-20 z-20 hidden w-64 flex-col gap-2 lg:flex">
        <div className="pointer-events-auto rounded-xl border border-slate-800/80 bg-slate-950/75 p-3 backdrop-blur-xl">
          <div className="mb-2 flex items-center justify-between font-mono text-[10px] text-slate-400">
            <span>LIVE CITY TELEMETRY</span>
            <span className="inline-block h-1.5 w-1.5 animate-ping rounded-full bg-emerald-400" />
          </div>
          <div className="grid grid-cols-2 gap-2 font-mono">
            <div>
              <div className="text-[10px] text-slate-500">THROUGHPUT</div>
              <div className="text-sm font-bold text-cyan-300">
                {globalMetrics.totalRps.toLocaleString()} <span className="text-[10px] font-normal">rps</span>
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-500">AVG LATENCY</div>
              <div className="text-sm font-bold text-indigo-300">{globalMetrics.avgLatencyMs} ms</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const maxLat = Math.max(40, ...latencyHistory);
  const sparkPoints = latencyHistory
    .map((val, idx) => {
      const x = (idx / Math.max(1, latencyHistory.length - 1)) * 100;
      const y = 32 - (val / maxLat) * 28;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <aside className="pointer-events-none fixed left-4 top-20 z-20 hidden w-76 flex-col gap-2.5 md:flex">
      {/* Global Metrics Card */}
      <div className="pointer-events-auto rounded-xl border border-slate-800/80 bg-slate-950/80 p-3.5 backdrop-blur-xl shadow-xl">
        <div className="mb-2.5 flex items-center justify-between font-mono text-[11px] text-slate-400">
          <span className="tracking-wider">LIVE MESH TELEMETRY</span>
          <span className="flex items-center gap-1.5 text-emerald-400">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
            STREAMING
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 font-mono">
          <div className="rounded-lg border border-slate-800/80 bg-slate-900/50 p-2">
            <div className="text-[10px] text-slate-500">TOTAL RPS</div>
            <div className="text-base font-bold text-cyan-300">
              {globalMetrics.totalRps.toLocaleString()}
            </div>
          </div>
          <div className="rounded-lg border border-slate-800/80 bg-slate-900/50 p-2">
            <div className="text-[10px] text-slate-500">AVG LATENCY</div>
            <div className="text-base font-bold text-indigo-300">{globalMetrics.avgLatencyMs} ms</div>
          </div>
          <div className="rounded-lg border border-slate-800/80 bg-slate-900/50 p-2">
            <div className="text-[10px] text-slate-500">ERROR RATE</div>
            <div
              className={`text-base font-bold ${
                globalMetrics.errorRate > 2 ? 'text-rose-400' : 'text-emerald-300'
              }`}
            >
              {globalMetrics.errorRate}%
            </div>
          </div>
          <div className="rounded-lg border border-slate-800/80 bg-slate-900/50 p-2">
            <div className="text-[10px] text-slate-500">PACKETS/FRAME</div>
            <div className="text-base font-bold text-amber-300">{globalMetrics.activePackets}</div>
          </div>
        </div>

        {/* Mini Latency Sparkline */}
        <div className="mt-3">
          <div className="mb-1 flex justify-between font-mono text-[10px] text-slate-500">
            <span>P95 LATENCY WAVE</span>
            <span>{globalMetrics.avgLatencyMs}ms</span>
          </div>
          <svg viewBox="0 0 100 34" className="h-8 w-full overflow-visible">
            <polyline
              fill="none"
              stroke="#00f0ff"
              strokeWidth="1.8"
              strokeLinejoin="round"
              points={sparkPoints}
            />
          </svg>
        </div>
      </div>

      {/* Live Packet Log Terminal */}
      <div className="pointer-events-auto w-72 overflow-hidden rounded-xl border border-slate-800/80 bg-slate-950/82 backdrop-blur-xl shadow-xl">
        <button
          onClick={() => setLogsExpanded((v) => !v)}
          className="flex w-full items-center justify-between border-b border-slate-800/80 px-3.5 py-2 font-mono text-[11px] text-slate-300 hover:bg-slate-900/60"
        >
          <span className="flex items-center gap-1.5">
            <Terminal className="h-3.5 w-3.5 text-cyan-400" />
            PACKET EVENT STREAM
          </span>
          {logsExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>

        {logsExpanded && (
          <div className="max-h-56 space-y-1.5 overflow-y-auto p-2.5 font-mono text-[10px]">
            {logs.slice(0, 14).map((log) => {
              const badgeColor =
                log.level === 'ATTACK'
                  ? 'text-pink-400'
                  : log.level === 'ERROR'
                    ? 'text-rose-400'
                    : log.level === 'WARN'
                      ? 'text-amber-300'
                      : 'text-cyan-400';
              return (
                <button
                  key={log.id}
                  onClick={() => {
                    if (log.nodeId !== 'system') {
                      selectNode(log.nodeId);
                      setViewMode('free');
                    }
                  }}
                  className="block w-full rounded border border-transparent px-1.5 py-1 text-left transition hover:border-slate-700 hover:bg-slate-900/80"
                >
                  <div className="flex items-center justify-between text-slate-500">
                    <span>{log.timestamp}</span>
                    <span className={`font-bold ${badgeColor}`}>{log.level}</span>
                  </div>
                  <div className="truncate font-semibold text-slate-200">{log.nodeName}</div>
                  <div className="line-clamp-2 text-slate-400">{log.message}</div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
