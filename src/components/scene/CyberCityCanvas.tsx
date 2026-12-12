import { OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { SCROLL_CHAPTERS } from '../../data/presets';
import { useCityStore } from '../../store/useCityStore';
import { BuildingNode } from './BuildingNode';
import { CyberEnvironment } from './CyberEnvironment';
import { TrafficHighways } from './TrafficHighways';

function CameraRig() {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const viewMode = useCityStore((s) => s.viewMode);
  const selectedNodeId = useCityStore((s) => s.selectedNodeId);

  const desiredPos = useMemo(() => new THREE.Vector3(26, 20, 28), []);
  const desiredTarget = useMemo(() => new THREE.Vector3(0, 2.5, 0), []);
  const currentLook = useMemo(() => new THREE.Vector3(0, 2.5, 0), []);
  const isFocusingNode = useRef(false);

  // Trigger smooth focus fly when selecting a node in free mode
  useEffect(() => {
    if (viewMode === 'free' && selectedNodeId) {
      const node = useCityStore.getState().topology.nodes.find((n) => n.id === selectedNodeId);
      if (node) {
        desiredPos.set(node.position[0] + 7.5, node.height + 4.8, node.position[2] + 8.5);
        desiredTarget.set(node.position[0], node.height * 0.55, node.position[2]);
        isFocusingNode.current = true;
        const timer = setTimeout(() => {
          isFocusingNode.current = false;
        }, 1200);
        return () => clearTimeout(timer);
      }
    }
  }, [selectedNodeId, viewMode, desiredPos, desiredTarget]);

  useFrame((_, delta) => {
    const state = useCityStore.getState();

    if (state.viewMode === 'tour') {
      const progress = state.scrollProgress;
      const totalSegments = SCROLL_CHAPTERS.length - 1;
      const scaled = progress * totalSegments;
      const idx = Math.min(totalSegments - 1, Math.floor(scaled));
      const localT = scaled - idx;

      const chA = SCROLL_CHAPTERS[idx];
      const chB = SCROLL_CHAPTERS[idx + 1] || chA;

      // Smoothstep easing for cinematic camera glide
      const smooth = localT * localT * (3 - 2 * localT);

      desiredPos.set(
        THREE.MathUtils.lerp(chA.cameraPos[0], chB.cameraPos[0], smooth),
        THREE.MathUtils.lerp(chA.cameraPos[1], chB.cameraPos[1], smooth),
        THREE.MathUtils.lerp(chA.cameraPos[2], chB.cameraPos[2], smooth),
      );
      desiredTarget.set(
        THREE.MathUtils.lerp(chA.cameraTarget[0], chB.cameraTarget[0], smooth),
        THREE.MathUtils.lerp(chA.cameraTarget[1], chB.cameraTarget[1], smooth),
        THREE.MathUtils.lerp(chA.cameraTarget[2], chB.cameraTarget[2], smooth),
      );

      const lerpAmt = 1 - Math.exp(-delta * 4.5);
      camera.position.lerp(desiredPos, lerpAmt);
      currentLook.lerp(desiredTarget, lerpAmt);
      camera.lookAt(currentLook);
    } else if (isFocusingNode.current && controlsRef.current) {
      const lerpAmt = 1 - Math.exp(-delta * 5);
      camera.position.lerp(desiredPos, lerpAmt);
      controlsRef.current.target.lerp(desiredTarget, lerpAmt);
      controlsRef.current.update();
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enabled={viewMode === 'free'}
      enableDamping
      dampingFactor={0.06}
      maxPolarAngle={Math.PI / 2 - 0.05}
      minDistance={5}
      maxDistance={55}
    />
  );
}

export function CyberCityCanvas() {
  const nodes = useCityStore((s) => s.topology.nodes);
  const selectNode = useCityStore((s) => s.selectNode);

  return (
    <div className="fixed inset-0 z-0 h-screen w-screen bg-[#030712]">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [26, 20, 28], fov: 44, near: 0.1, far: 180 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.1 }}
        onPointerMissed={() => selectNode(null)}
      >
        <color attach="background" args={['#030712']} />
        <fog attach="fog" args={['#030712', 28, 82]} />

        {/* Atmospheric Cyberpunk Lighting */}
        <ambientLight intensity={0.42} color="#94a3b8" />
        <directionalLight position={[18, 28, 16]} intensity={1.15} color="#38bdf8" castShadow />
        <pointLight position={[-15, 14, -12]} intensity={1.8} color="#c084fc" distance={50} />
        <pointLight position={[14, 10, 14]} intensity={1.4} color="#00f0ff" distance={45} />

        <CyberEnvironment />
        <TrafficHighways />
        {nodes.map((node) => (
          <BuildingNode key={node.id} node={node} />
        ))}

        <CameraRig />

        <EffectComposer>
          <Bloom
            mipmapBlur
            luminanceThreshold={0.62}
            luminanceSmoothing={0.25}
            intensity={1.1}
          />
          <Vignette eskil={false} offset={0.18} darkness={0.62} />
        </EffectComposer>
      </Canvas>
    </div>
  );
}
