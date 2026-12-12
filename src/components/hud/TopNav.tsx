import {
  Activity,
  Compass,
  FolderGit2,
  Layers,
  Orbit,
  ShieldAlert,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PRESET_TOPOLOGIES } from '../../data/presets';
import { useCityStore } from '../../store/useCityStore';

interface TopNavProps {
  onOpenImport: () => void;
}

export function TopNav({ onOpenImport }: TopNavProps) {
  const topology = useCityStore((s) => s.topology);
  const viewMode = useCityStore((s) => s.viewMode);
  const setViewMode = useCityStore((s) => s.setViewMode);
  const loadPreset = useCityStore((s) => s.loadPreset);
  const soundEnabled = useCityStore((s) => s.soundEnabled);
  const toggleSound = useCityStore((s) => s.toggleSound);
  const healthScore = useCityStore((s) => s.globalMetrics.healthScore);

  const healthColor =
    healthScore >= 85
      ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-300'
      : healthScore >= 55
        ? 'border-amber-400/40 bg-amber-500/10 text-amber-300'
        : 'border-rose-500/50 bg-rose-500/15 text-rose-300 animate-pulse';

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-6">
      {/* Brand + Active Topology */}
      <div className="pointer-events-auto flex items-center gap-3 rounded-xl border border-cyan-500/25 bg-slate-950/75 px-3.5 py-2 backdrop-blur-xl shadow-[0_0_30px_rgba(0,240,255,0.08)]">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-400/40 bg-cyan-500/10 text-cyan-300">
          <Layers className="h-5 w-5" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="font-display text-sm font-bold tracking-wider text-white">
              NEXUS<span className="text-cyan-400">//</span>CYBER-CITY
            </span>
            <span className="hidden rounded bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300 sm:inline-block">
              3D
            </span>
          </div>
          <p className="font-mono text-[11px] text-slate-400">
            {topology.name} • <span className="text-slate-500">{topology.sourceLabel}</span>
          </p>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="pointer-events-auto flex items-center gap-1 rounded-xl border border-slate-700/60 bg-slate-950/80 p-1 backdrop-blur-xl">
        <button
          onClick={() => setViewMode('tour')}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
            viewMode === 'tour'
              ? 'bg-cyan-500/20 text-cyan-300 shadow-[0_0_15px_rgba(0,240,255,0.2)] border border-cyan-400/40'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Compass className="h-3.5 w-3.5" />
          <span>Scroll Dive Tour</span>
        </button>
        <button
          onClick={() => setViewMode('free')}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
            viewMode === 'free'
              ? 'bg-indigo-500/25 text-indigo-200 shadow-[0_0_15px_rgba(99,102,241,0.25)] border border-indigo-400/40'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Orbit className="h-3.5 w-3.5" />
          <span>3D Command Mode</span>
        </button>
      </div>

      {/* Right Actions */}
      <div className="pointer-events-auto flex flex-wrap items-center gap-2">
        {/* Preset Selector */}
        <select
          aria-label="Select architecture preset"
          value={PRESET_TOPOLOGIES.some((p) => p.id === topology.id) ? topology.id : ''}
          onChange={(e) => e.target.value && loadPreset(e.target.value)}
          className="rounded-xl border border-slate-700/70 bg-slate-950/80 px-3 py-2 font-mono text-xs text-slate-200 backdrop-blur-xl outline-none transition hover:border-cyan-400/50 focus:border-cyan-400"
        >
          {!PRESET_TOPOLOGIES.some((p) => p.id === topology.id) && (
            <option value="">{topology.name} (Custom)</option>
          )}
          {PRESET_TOPOLOGIES.map((preset) => (
            <option key={preset.id} value={preset.id} className="bg-slate-950">
              {preset.name}
            </option>
          ))}
        </select>

        {/* Import GitHub / Docker Compose */}
        <button
          onClick={onOpenImport}
          className="flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-200 backdrop-blur-xl transition hover:bg-cyan-500/25 hover:shadow-[0_0_20px_rgba(0,240,255,0.25)]"
        >
          <FolderGit2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Import Repo / YAML</span>
          <span className="sm:hidden">Import</span>
        </button>

        {/* Sound Toggle */}
        <button
          onClick={toggleSound}
          title={soundEnabled ? 'Mute Cyber SFX' : 'Enable Cyber SFX'}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700/70 bg-slate-950/80 text-slate-300 backdrop-blur-xl transition hover:border-cyan-400/50 hover:text-cyan-300"
        >
          {soundEnabled ? <Volume2 className="h-4 w-4 text-cyan-300" /> : <VolumeX className="h-4 w-4" />}
        </button>

        {/* Health Pill */}
        <div
          className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 font-mono text-xs font-semibold backdrop-blur-xl ${healthColor}`}
        >
          {healthScore >= 85 ? (
            <Activity className="h-3.5 w-3.5" />
          ) : (
            <ShieldAlert className="h-3.5 w-3.5" />
          )}
          <span>{healthScore}% SLA</span>
        </div>
      </div>
    </header>
  );
}
