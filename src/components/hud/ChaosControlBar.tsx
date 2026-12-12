import { DatabaseZap, Flame, Pause, Play, ShieldAlert, Skull, Sparkles, Zap } from 'lucide-react';
import { useCityStore } from '../../store/useCityStore';
import { ChaosScenario } from '../../types/architecture';

const SCENARIOS: Array<{
  id: ChaosScenario;
  label: string;
  icon: typeof Sparkles;
  activeClass: string;
}> = [
  {
    id: 'normal',
    label: 'Nominal',
    icon: Sparkles,
    activeClass: 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200 shadow-[0_0_15px_rgba(0,255,157,0.25)]',
  },
  {
    id: 'traffic-spike',
    label: 'Flash Spike',
    icon: Zap,
    activeClass: 'border-amber-400/60 bg-amber-500/20 text-amber-200 shadow-[0_0_15px_rgba(255,184,0,0.25)]',
  },
  {
    id: 'ddos-wave',
    label: 'DDoS Wave',
    icon: ShieldAlert,
    activeClass: 'border-pink-500/70 bg-pink-500/25 text-pink-200 shadow-[0_0_18px_rgba(255,0,122,0.35)]',
  },
  {
    id: 'db-deadlock',
    label: 'DB Deadlock',
    icon: Skull,
    activeClass: 'border-rose-500/70 bg-rose-500/25 text-rose-200 shadow-[0_0_18px_rgba(244,63,94,0.35)]',
  },
  {
    id: 'cache-stampede',
    label: 'Cache Stampede',
    icon: DatabaseZap,
    activeClass: 'border-orange-400/70 bg-orange-500/25 text-orange-200 shadow-[0_0_18px_rgba(251,146,60,0.3)]',
  },
];

export function ChaosControlBar() {
  const rpsMultiplier = useCityStore((s) => s.rpsMultiplier);
  const setRpsMultiplier = useCityStore((s) => s.setRpsMultiplier);
  const chaosScenario = useCityStore((s) => s.chaosScenario);
  const setChaosScenario = useCityStore((s) => s.setChaosScenario);
  const isPaused = useCityStore((s) => s.isPaused);
  const togglePaused = useCityStore((s) => s.togglePaused);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-3 z-30 flex justify-center px-3">
      <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-slate-700/70 bg-slate-950/85 px-4 py-2.5 backdrop-blur-xl shadow-[0_12px_40px_rgba(0,0,0,0.65)]">
        {/* Traffic Multiplier Slider */}
        <div className="flex items-center gap-2.5 border-r border-slate-800 pr-3">
          <Flame className="h-4 w-4 text-cyan-400" />
          <div className="flex flex-col">
            <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-slate-400">
              <span>TRAFFIC LOAD</span>
              <span className="font-bold text-cyan-300">{rpsMultiplier.toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min={0.3}
              max={4.5}
              step={0.1}
              value={rpsMultiplier}
              onChange={(e) => setRpsMultiplier(parseFloat(e.target.value))}
              className="h-1.5 w-28 cursor-pointer accent-cyan-400"
            />
          </div>
        </div>

        {/* Chaos Scenario Triggers */}
        <div className="flex flex-wrap items-center gap-1.5">
          {SCENARIOS.map((item) => {
            const Icon = item.icon;
            const active = chaosScenario === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setChaosScenario(item.id)}
                className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? item.activeClass
                    : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Pause / Play */}
        <button
          onClick={togglePaused}
          title={isPaused ? 'Resume Telemetry' : 'Pause Telemetry'}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-900 text-slate-300 transition hover:border-cyan-400/50 hover:text-cyan-300"
        >
          {isPaused ? <Play className="h-3.5 w-3.5 text-emerald-400" /> : <Pause className="h-3.5 w-3.5" />}
        </button>
      </div>
    </div>
  );
}
