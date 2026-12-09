// Entry point of the 3D game. This file (and everything it imports from Babylon) is loaded LAZILY, as its own chunk,
// only when the player opens the 3D game. The title screen and the 2D game never download it.
//
// It can run two worlds: the "tribunal" (the real courtroom) and the "spike" (the plain Task 4A test room, kept for
// comparing benchmarks). How a frame works:
//   1. work out where the camera is (the opening story, the benchmark script, or the player's walking),
//   2. animate the world,
//   3. let Babylon draw the scene,
//   4. work out what the player is looking at,
//   5. record the frame time and update the on-screen text.

import type { AbstractEngine } from '@babylonjs/core/Engines/abstractEngine';
import { Engine } from '@babylonjs/core/Engines/engine';
import { SceneInstrumentation } from '@babylonjs/core/Instrumentation/sceneInstrumentation';
import { Benchmark, benchmarkPose, formatReport, type BenchmarkResult } from './benchmark';
import { FrameStats } from './frameStats';
import { InteractionSystem } from './interaction';
import { EYE_HEIGHT, type PlayerPose, type RoomBounds } from './movement';
import { createOverlay } from './overlay';
import { FirstPersonController } from './player';
import { LOW_PRESET, renderScaleForTarget, type QualityPreset } from './quality';
import { LOAD_LEVELS, ROOM_BOUNDS, createSpikeWorld, measureStaticBudget } from './spikeWorld';
import { countDrawBatches } from './tribunal/build';
import { TribunalDirector, type DirectorFrame } from './tribunal/director';
import { BENCHMARK_PATH } from './tribunal/layout';
import { inspectableDef, type InspectableId } from './tribunal/state';
import { ARBITER_NAME, DIALOGUE_HINT, START_BUTTON, START_HINT, SUBTITLE, TITLE } from './tribunal/text';
import { TRIBUNAL_LOAD_LEVELS, createTribunalWorld } from './tribunal/world';

export type WorldKind = 'tribunal' | 'spike';

export interface Game3DOptions {
  onExit?: (() => void) | undefined;
  /** Which world to run. The default is the Task 4A test room. */
  world?: WorldKind | undefined;
  /** Start with extra scene load (0, 1 or 2). */
  loadLevel?: number | undefined;
  preset?: QualityPreset | undefined;
  /** Tests can provide a fake engine that does not need a graphics card. */
  engineFactory?: ((canvas: HTMLCanvasElement) => AbstractEngine) | undefined;
  /** Tests can turn off the automatic render loop and call advanceFrame themselves. */
  autoRun?: boolean | undefined;
  /** Force "reduced motion" on or off (the default follows the browser setting). */
  reducedMotion?: boolean | undefined;
}

export interface Game3DDebugInfo {
  pose: PlayerPose;
  locked: boolean;
  targetId: string | null;
  activations: number;
  loadLevel: number;
  benchmarkRunning: boolean;
  disposed: boolean;
  /** Courtroom only: what the director is doing. */
  tribunal: {
    phase: string;
    lineIndex: number | null;
    inspected: InspectableId[];
    objective: string | null;
    light: number;
    fade: number;
    speaking: boolean;
  } | null;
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
const browserPrefersReducedMotion = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

  const world = options.world === 'tribunal' ? createTribunalWorld(engine, options.loadLevel ?? 0) : createSpikeWorld(engine, options.loadLevel ?? 0);
  const spike = world.kind === 'spike' ? world : null;
  const tribunal = world.kind === 'tribunal' ? world : null;
  const director = tribunal ? new TribunalDirector({ reducedMotion: options.reducedMotion ?? browserPrefersReducedMotion() }) : null;
  const loadLevels = tribunal ? TRIBUNAL_LOAD_LEVELS : LOAD_LEVELS;
  const benchmarkPath: RoomBounds = tribunal ? BENCHMARK_PATH : ROOM_BOUNDS;

  const interaction = new InteractionSystem();
  const instrumentation = new SceneInstrumentation(world.scene);
  const benchmark = new Benchmark();
  const recentFrames = new FrameStats(120);
  const listeners = new AbortController();

  let activations = 0;
  let disposed = false;
  let lastReportText: string | null = null;
  let lastReadoutAt = -Infinity;
  let lastFrame: DirectorFrame | null = null;
  let notice: string | null = null; // short messages of our own (courtroom): "mouse not captured", "load level 1"
  let noticeTime = 0;

  /** Show a short message. In the courtroom it shares the screen with the inspection notes, so it is timed here. */
  function say(text: string, seconds = 4): void {
    if (director) {
      notice = text;
      noticeTime = seconds;
    } else {
      overlay.setMessage(text);
    }
  }

  // ---- what can be looked at and activated ----
  if (spike) {
    interaction.register(spike.beacon, {
      id: 'beacon',
      prompt: 'Press E: activate the beacon',
      activate() {
        activations += 1;
        const on = activations % 2 === 1;
        spike.beaconMaterial.emissiveColor.set(on ? 1 : 0.2, on ? 0.8 : 0.5, on ? 0.3 : 0.9);
        return `Beacon ${on ? 'on' : 'off'} (activated ${activations} time${activations === 1 ? '' : 's'})`;
      },
    });
  }
  if (tribunal && director) {
    for (const { mesh, id } of tribunal.interactables) {
      const def = inspectableDef(id);
      interaction.register(mesh, {
        id,
        prompt: def.prompt,
        reach: def.reach,
        activate() {
          activations += 1;
          director.inspect(id); // the director keeps the note on screen for a few seconds
        },
      });
    }
  }

  function handleInteract(): void {
    if (director && director.getPhase() !== 'play') {
      director.advance(); // during the opening, E / click means "continue"
      return;
    }
    const message = interaction.activate();
    if (message) overlay.setMessage(message);
  }

  const controller = new FirstPersonController({
    canvas,
    bounds: world.constraint,
    startPose: world.startPose,
    onLockChange: (locked) => overlay.setLocked(locked),
    onLockError: () => say('The browser did not allow mouse capture. Click the picture again.'),
    onInteract: handleInteract,
  });

  // ---- the courtroom starts with a title card; the click that starts it also captures the mouse ----
  if (director) {
    overlay.setDevVisible(false); // the stats are for developers: F3 shows them
    controller.setEnabled(false);
    overlay.showStartCard({ title: TITLE, subtitle: SUBTITLE, button: START_BUTTON, hint: START_HINT }, () => {
      overlay.hideStartCard();
      director.begin();
      controller.requestLock();
    });
  }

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
      `Babylon ${Engine.Version} · ${preset.name} preset · ${world.kind}`,
      `FPS ${fps}   frame ${frame}`,
      `Draw calls ${drawCalls}   Visible triangles ${triangles.toLocaleString('en-US')}`,
      `Canvas ${engine.getRenderWidth()} x ${engine.getRenderHeight()} (screen ${canvas.clientWidth} x ${canvas.clientHeight}, scale ${scale.toFixed(2)})`,
      `Scene total: ${budget.meshes} meshes, ${budget.materials} materials, ${Math.round(budget.triangles).toLocaleString('en-US')} triangles, up to ${countDrawBatches(world.scene)} draw batches`,
      `Extra load level ${world.loadLevel()} of ${loadLevels - 1}`,
      `Position x ${pose.x.toFixed(1)}  z ${pose.z.toFixed(1)}  yaw ${degrees(pose.yaw)}°  pitch ${degrees(pose.pitch)}°`,
      ...(director ? [`Story phase: ${director.getPhase()}`] : []),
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
      preset: `${preset.name} (${world.kind})`,
      loadLevel: world.loadLevel(),
      dateIso: new Date().toISOString(),
    });
    overlay.setBenchmarkNote(null);
    overlay.showReport(lastReportText);
    controller.releaseLock(); // so the player can use the mouse to copy the text
  }

  function applyDirector(dt: number): DirectorFrame | null {
    if (!director || !tribunal) return null;
    const before = director.getPhase();
    const f = director.update(dt);
    if (before !== 'play' && f.phase === 'play') controller.setPose({ ...tribunal.startPose }); // hand the camera to the player
    controller.setEnabled(f.playerControl && !benchmark.isRunning());
    tribunal.setLightLevel(f.light);
    tribunal.setArbiterSpeaking(f.arbiterSpeaking);
    overlay.setFade(f.fade);
    overlay.setDialogue(f.dialogue ? { speaker: ARBITER_NAME, text: f.dialogue.shownText, hint: DIALOGUE_HINT } : null);
    overlay.setObjective(f.objective);
    if (noticeTime > 0) {
      noticeTime -= dt;
      if (noticeTime <= 0) notice = null;
    }
    overlay.setMessage(notice ?? f.caption);
    return f;
  }

  function frame(deltaMs: number): void {
    if (disposed) return;
    const dt = Math.min(deltaMs / 1000, 0.1);

    lastFrame = applyDirector(dt);
    if (benchmark.isRunning()) controller.setPose(benchmarkPose(benchmark.time(), benchmarkPath));
    else controller.update(dt); // does nothing unless the mouse is captured and the player is in control

    world.update(dt);
    const shot = lastFrame?.shot;
    if (shot) {
      world.camera.position.set(shot.x, shot.y, shot.z);
      world.camera.rotation.set(shot.pitch, shot.yaw, 0);
    } else {
      const pose = controller.pose;
      world.camera.position.set(pose.x, EYE_HEIGHT, pose.z);
      world.camera.rotation.set(pose.pitch, pose.yaw, 0);
    }

    world.scene.render();

    // Check what the player is looking at AFTER drawing, so the camera and meshes are up to date for this frame.
    const inPlay = !director || director.getPhase() === 'play';
    const target = inPlay ? interaction.update(world.scene, world.camera) : (interaction.clear(), null);
    const promptText = target?.prompt;
    overlay.setPrompt(typeof promptText === 'function' ? promptText() : (promptText ?? null));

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

  // Keyboard shortcuts that work whether or not the mouse is captured.
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (director && director.getPhase() === 'opening') {
      if (e.code === 'Enter') director.skip(); // skip the whole opening
      else if (e.code === 'Space' || (e.code === 'KeyE' && !controller.isLocked())) director.advance(); // (when captured, E is handled by the controller)
    }
    if (e.code === 'F3') {
      e.preventDefault();
      overlay.toggleReadout();
    } else if (e.code === 'KeyB') {
      if (benchmark.isRunning()) {
        benchmark.stop();
        overlay.setBenchmarkNote(null);
      } else {
        if (director) {
          director.skipToPlay(); // always measure the finished room at full light, never the title card
          overlay.hideStartCard();
        }
        overlay.showReport(null);
        benchmark.start();
      }
    } else if (e.code === 'KeyL') {
      world.setLoadLevel((world.loadLevel() + 1) % loadLevels);
      say(`Extra scene load level ${world.loadLevel()} of ${loadLevels - 1}`);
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
      tribunal: director
        ? { ...director.debug(), light: lastFrame?.light ?? 0, fade: lastFrame?.fade ?? 0, speaking: lastFrame?.arbiterSpeaking ?? false }
        : null,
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
