// Entry point of the 3D test room. This file (and everything it imports from Babylon) is loaded LAZILY,
// as its own chunk, only when the player opens the 3D room. The title screen and the 2D game never download it.
//
// How a frame works:
//   1. read the keyboard/mouse state and move the player (or follow the benchmark script),
//   2. animate the Earth and rings,
//   3. point the camera, check what the player is looking at,
//   4. let Babylon draw the scene,
//   5. record the frame time and update the on-screen numbers.

import type { AbstractEngine } from '@babylonjs/core/Engines/abstractEngine';
import { Engine } from '@babylonjs/core/Engines/engine';
import { SceneInstrumentation } from '@babylonjs/core/Instrumentation/sceneInstrumentation';
import { Benchmark, benchmarkPose, formatReport, type BenchmarkResult } from './benchmark';
import { FrameStats } from './frameStats';
import { InteractionSystem } from './interaction';
import { EYE_HEIGHT, type PlayerPose } from './movement';
import { createOverlay } from './overlay';
import { FirstPersonController } from './player';
import { LOW_PRESET, renderScaleForTarget, type QualityPreset } from './quality';
import { LOAD_LEVELS, ROOM_BOUNDS, START_POSE, createSpikeWorld, measureStaticBudget } from './spikeWorld';

export interface Game3DOptions {
  onExit?: (() => void) | undefined;
  /** Start with extra scene load (0, 1 or 2). */
  loadLevel?: number | undefined;
  preset?: QualityPreset | undefined;
  /** Tests can provide a fake engine that does not need a graphics card. */
  engineFactory?: ((canvas: HTMLCanvasElement) => AbstractEngine) | undefined;
  /** Tests can turn off the automatic render loop and call advanceFrame themselves. */
  autoRun?: boolean | undefined;
}

export interface Game3DDebugInfo {
  pose: PlayerPose;
  locked: boolean;
  targetId: string | null;
  activations: number;
  loadLevel: number;
  benchmarkRunning: boolean;
  disposed: boolean;
}

export interface Game3DHandle {
  dispose(): void;
  /** Run one frame of the given length (milliseconds). The render loop does this automatically. */
  advanceFrame(deltaMs: number): void;
  getDebugInfo(): Game3DDebugInfo;
  lastReport(): string | null;
}

function defaultEngineFactory(canvas: HTMLCanvasElement): AbstractEngine {
  // antialias off and no stencil buffer: cheaper on weak graphics cards. adaptToDeviceRatio false: we control the render size.
  return new Engine(canvas, false, { stencil: false, preserveDrawingBuffer: false, adaptToDeviceRatio: false }, false);
}

const degrees = (radians: number) => Math.round((radians * 180) / Math.PI);

export function startGame3D(container: HTMLElement, options: Game3DOptions = {}): Game3DHandle {
  container.replaceChildren();
  const preset = options.preset ?? LOW_PRESET;
  const overlay = createOverlay(container, options.onExit);
  const canvas = overlay.canvas;

  let engine: AbstractEngine;
  try {
    engine = (options.engineFactory ?? defaultEngineFactory)(canvas);
  } catch (error) {
    container.replaceChildren(); // leave nothing half-built behind; the caller shows the fallback message
    throw error;
  }

  const world = createSpikeWorld(engine, options.loadLevel ?? 0);
  const interaction = new InteractionSystem();
  const instrumentation = new SceneInstrumentation(world.scene);
  const benchmark = new Benchmark();
  const recentFrames = new FrameStats(120);
  const listeners = new AbortController();

  let activations = 0;
  let disposed = false;
  let lastReportText: string | null = null;
  let lastReadoutAt = -Infinity;

  // The one thing in the room you can activate.
  interaction.register(world.beacon, {
    id: 'beacon',
    prompt: 'Press E: activate the beacon',
    activate() {
      activations += 1;
      const on = activations % 2 === 1;
      world.beaconMaterial.emissiveColor.set(on ? 1 : 0.2, on ? 0.8 : 0.5, on ? 0.3 : 0.9);
      return `Beacon ${on ? 'on' : 'off'} (activated ${activations} time${activations === 1 ? '' : 's'})`;
    },
  });

  const controller = new FirstPersonController({
    canvas,
    bounds: ROOM_BOUNDS,
    startPose: START_POSE,
    onLockChange: (locked) => overlay.setLocked(locked),
    onLockError: () => overlay.setMessage('The browser did not allow mouse capture. Click the picture again.'),
    onInteract: () => {
      const message = interaction.activate();
      if (message) overlay.setMessage(message);
    },
  });

  function glInfo(): string {
    try {
      // Only the real WebGL engine knows the graphics card name; a fake test engine does not.
      const withInfo = engine as AbstractEngine & { getGlInfo?: () => { renderer: string } };
      return withInfo.getGlInfo?.().renderer || 'unknown';
    } catch {
      return 'unknown';
    }
  }

  function applyRenderScale(): void {
    engine.setHardwareScalingLevel(renderScaleForTarget(canvas.clientWidth, canvas.clientHeight, preset));
    engine.resize();
  }
  applyRenderScale();
  window.addEventListener('resize', applyRenderScale, { signal: listeners.signal });

  function readoutText(): string {
    const s = recentFrames.summary();
    const fps = s ? s.avgFps.toFixed(1) : '--';
    const frame = s ? `${s.avgMs.toFixed(1)} ms (slowest 5%: ${s.p95Ms.toFixed(1)} ms)` : '--';
    const budget = measureStaticBudget(world.scene);
    const drawCalls = instrumentation.drawCallsCounter.current;
    const triangles = Math.round(world.scene.getActiveIndices() / 3);
    const scale = renderScaleForTarget(canvas.clientWidth, canvas.clientHeight, preset);
    const pose = controller.pose;
    return [
      `Babylon ${Engine.Version} · ${preset.name} preset`,
      `FPS ${fps}   frame ${frame}`,
      `Draw calls ${drawCalls}   Visible triangles ${triangles.toLocaleString('en-US')}`,
      `Canvas ${engine.getRenderWidth()} x ${engine.getRenderHeight()} (screen ${canvas.clientWidth} x ${canvas.clientHeight}, scale ${scale.toFixed(2)})`,
      `Scene total: ${budget.meshes} meshes, ${budget.materials} materials, ${Math.round(budget.triangles).toLocaleString('en-US')} triangles`,
      `Extra load level ${world.loadLevel()} of ${LOAD_LEVELS - 1}`,
      `Position x ${pose.x.toFixed(1)}  z ${pose.z.toFixed(1)}  yaw ${degrees(pose.yaw)}°  pitch ${degrees(pose.pitch)}°`,
      `Looking at: ${interaction.target()?.id ?? 'nothing'}`,
      `Mouse: ${controller.isLocked() ? 'captured' : 'free'}`,
      `Graphics: ${glInfo()}`,
    ].join('\n');
  }

  function finishBenchmark(result: BenchmarkResult): void {
    lastReportText = formatReport(result, {
      babylonVersion: Engine.Version,
      renderer: glInfo(),
      userAgent: navigator.userAgent,
      resolution: `${engine.getRenderWidth()} x ${engine.getRenderHeight()}`,
      preset: preset.name,
      loadLevel: world.loadLevel(),
      dateIso: new Date().toISOString(),
    });
    overlay.setBenchmarkNote(null);
    overlay.showReport(lastReportText);
    controller.releaseLock(); // so the player can use the mouse to copy the text
  }

  function frame(deltaMs: number): void {
    if (disposed) return;
    const dt = Math.min(deltaMs / 1000, 0.1);

    if (benchmark.isRunning()) controller.setPose(benchmarkPose(benchmark.time(), ROOM_BOUNDS));
    else controller.update(dt);

    world.update(dt);
    const pose = controller.pose;
    world.camera.position.set(pose.x, EYE_HEIGHT, pose.z);
    world.camera.rotation.set(pose.pitch, pose.yaw, 0);

    world.scene.render();

    // Check what the player is looking at AFTER drawing, so the camera and meshes are up to date for this frame.
    const target = interaction.update(world.scene, world.camera);
    overlay.setPrompt(target?.prompt ?? null);

    recentFrames.push(deltaMs);
    const result = benchmark.onFrame(deltaMs, instrumentation.drawCallsCounter.current, world.scene.getActiveIndices() / 3);
    if (benchmark.isRunning()) {
      overlay.setBenchmarkNote(`Benchmark running: ${Math.max(0, Math.ceil(15 * (1 - benchmark.progress())))} s left`);
    }
    if (result) finishBenchmark(result);

    const now = performance.now();
    if (now - lastReadoutAt > 250) {
      lastReadoutAt = now;
      overlay.setReadout(readoutText());
    }
  }

  // Developer shortcuts.
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.code === 'F3') {
      e.preventDefault();
      overlay.toggleReadout();
    } else if (e.code === 'KeyB') {
      if (benchmark.isRunning()) {
        benchmark.stop();
        overlay.setBenchmarkNote(null);
      } else {
        overlay.showReport(null);
        benchmark.start();
      }
    } else if (e.code === 'KeyL') {
      world.setLoadLevel((world.loadLevel() + 1) % LOAD_LEVELS);
      overlay.setMessage(`Extra scene load level ${world.loadLevel()} of ${LOAD_LEVELS - 1}`);
    }
  }, { signal: listeners.signal });

  if (options.autoRun !== false) engine.runRenderLoop(() => frame(engine.getDeltaTime()));

  return {
    advanceFrame: frame,
    lastReport: () => lastReportText,
    getDebugInfo: () => ({
      pose: { ...controller.pose },
      locked: controller.isLocked(),
      targetId: interaction.target()?.id ?? null,
      activations,
      loadLevel: world.loadLevel(),
      benchmarkRunning: benchmark.isRunning(),
      disposed,
    }),
    dispose(): void {
      if (disposed) return; // safe to call twice
      disposed = true;
      listeners.abort(); // removes the resize and shortcut listeners
      controller.dispose(); // removes keyboard/mouse listeners and releases the mouse
      engine.stopRenderLoop();
      instrumentation.dispose();
      world.dispose();
      engine.dispose();
      container.replaceChildren();
    },
  };
}
