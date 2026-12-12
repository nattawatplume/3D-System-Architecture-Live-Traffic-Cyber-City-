import { useEffect, useState } from 'react';
import { ChaosControlBar } from './components/hud/ChaosControlBar';
import { ImportModal } from './components/hud/ImportModal';
import { NodeInspectorDrawer } from './components/hud/NodeInspectorDrawer';
import { ScrollTourOverlay } from './components/hud/ScrollTourOverlay';
import { TelemetryOverlay } from './components/hud/TelemetryOverlay';
import { TopNav } from './components/hud/TopNav';
import { CyberCityCanvas } from './components/scene/CyberCityCanvas';
import { useCityStore } from './store/useCityStore';

export function App() {
  const [importOpen, setImportOpen] = useState(false);
  const tickSimulation = useCityStore((s) => s.tickSimulation);
  const viewMode = useCityStore((s) => s.viewMode);

  useEffect(() => {
    const id = window.setInterval(() => {
      tickSimulation();
    }, 950);
    return () => window.clearInterval(id);
  }, [tickSimulation]);

  return (
    <div className="relative min-h-screen w-full bg-[#030712] text-slate-100">
      {/* Persistent 3D Cyber-City Canvas */}
      <CyberCityCanvas />

      {/* Subtle HUD Grid & Scanline Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[5] bg-[radial-gradient(circle_at_center,transparent_58%,rgba(3,7,18,0.55)_100%)]"
      />

      {/* Top Navigation */}
      <TopNav onOpenImport={() => setImportOpen(true)} />

      {/* Scroll-Driven Cinematic Tour Overlay */}
      <ScrollTourOverlay />

      {/* Telemetry & Event Stream */}
      <TelemetryOverlay />

      {/* Selected Building Inspector */}
      <NodeInspectorDrawer />

      {/* Free Mode Hint */}
      {viewMode === 'free' && (
        <div className="pointer-events-none fixed left-1/2 top-20 z-20 hidden -translate-x-1/2 rounded-full border border-slate-800/80 bg-slate-950/70 px-3.5 py-1 font-mono text-[11px] text-slate-400 backdrop-blur-md lg:block">
          Drag to Orbit • Scroll to Zoom • Click any 3D Building to Inspect &amp; Scale
        </div>
      )}

      {/* Bottom Chaos & Traffic Control Bar */}
      <ChaosControlBar />

      {/* Import GitHub / YAML / JSON Modal */}
      <ImportModal open={importOpen} onClose={() => setImportOpen(false)} />
    </div>
  );
}

export default App;
