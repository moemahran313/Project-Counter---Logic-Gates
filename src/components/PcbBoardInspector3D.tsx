import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { FlipVertical2, Maximize2, Minimize2, Rotate3d, RotateCcw } from 'lucide-react';
import { CircuitState, DerivedSignals } from '../engine/circuitEngine';
import {
  BOARD_H_MM,
  BOARD_W_MM,
  MOUNTING_HOLES,
  PlacedComponent,
  buildNetTable,
  buildPlacedComponents,
  collectWorldPads,
  getLocalCourtyard,
  routePcbGeometry,
} from '../utils/pcbBoardData';
import {
  ProbeInfo,
  StageBackdrop,
  getComponentDetail,
  getNetDetail,
  getNetSignal,
  getResistorBands,
} from '../utils/pcbProbeHelpers';
import {
  TracedNetState,
  pickNearestNetFeature,
} from '../utils/continuityHelpers';
import type { UiLocale } from '../utils/i18n';

// 1 world unit = 10 mm -> board is 18.0 x 12.5 x 0.16 units
const MM = 0.1;
const BOARD_W = BOARD_W_MM * MM;
const BOARD_H = BOARD_H_MM * MM;
const BOARD_THICKNESS = 1.6 * MM; // 0.16 units = 1.6 mm FR-4
const HALF_T = BOARD_THICKNESS / 2;

const toWorldX = (mmX: number) => (mmX - BOARD_W_MM / 2) * MM;
const toWorldZ = (mmY: number) => (mmY - BOARD_H_MM / 2) * MM;

type CameraPreset = 'iso' | 'front' | 'back' | 'edge';

interface PcbBoardInspector3DProps {
  state: CircuitState;
  signals: DerivedSignals;
  showTraces: boolean;
  showLabels: boolean;
  backdrop: StageBackdrop;
  locale: UiLocale;
  spotlightRefs?: string[];
  continuityMode?: boolean;
  tracedNet?: TracedNetState | null;
  onSelectContinuityNet?: (netName: string | null, sourcePin?: string) => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onProbeChange: (info: ProbeInfo | null) => void;
  onTogglePower: () => void;
  onToggleMode: () => void;
  onToggleDir: () => void;
  onManualStepPress: () => void;
  onManualStepRelease: () => void;
  onResetPress: () => void;
  onResetRelease: () => void;
  onChangeFreq: (hz: number) => void;
}

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _color = new THREE.Color();
const _dummy = new THREE.Object3D();

const SEG_SHAPE_POLYGONS: Array<Array<[number, number]>> = [
  // a: top
  [[1.2, 0.2], [6.8, 0.2], [6.0, 1.65], [2.0, 1.65]],
  // b: upper right
  [[7.1, 0.5], [8.15, 1.45], [7.55, 6.45], [6.55, 7.05], [5.95, 6.25], [6.45, 1.8]],
  // c: lower right
  [[6.5, 7.65], [7.45, 8.3], [6.85, 13.4], [5.9, 14.2], [5.3, 13.15], [5.8, 8.55]],
  // d: bottom
  [[0.95, 14.3], [1.9, 12.9], [5.3, 12.9], [5.95, 14.3]],
  // e: lower left
  [[1.4, 7.65], [2.25, 8.55], [1.75, 12.8], [0.75, 13.95], [0.15, 13.1], [0.7, 8.35]],
  // f: upper left
  [[1.15, 0.5], [2.15, 1.8], [1.65, 6.25], [0.9, 7.05], [0.25, 6.35], [0.75, 1.45]],
  // g: center
  [[1.55, 7.35], [2.45, 6.65], [5.75, 6.65], [6.45, 7.35], [5.6, 8.05], [2.3, 8.05]],
];

function detectSoftwareWebGL(): { supported: boolean; isSoftwareGl: boolean } {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return { supported: false, isSoftwareGl: true };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return {
      supported: true,
      isSoftwareGl: /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu),
    };
  } catch {
    return { supported: false, isSoftwareGl: true };
  }
}

function getBackdropColors(backdrop: StageBackdrop): { bg: number; grid: number; accent: number } {
  switch (backdrop) {
    case 'blueprint':
      return { bg: 0xe6e9ef, grid: 0x94a3b8, accent: 0x334155 };
    case 'esd':
      return { bg: 0x111922, grid: 0x22384b, accent: 0x4b708f };
    case 'obsidian':
      return { bg: 0x0a0d13, grid: 0x1b2230, accent: 0x334155 };
    case 'slate':
    default:
      return { bg: 0x262c3d, grid: 0x3c445c, accent: 0x64748b };
  }
}

function createRoundedBoardGeometry(): THREE.ExtrudeGeometry {
  const hw = BOARD_W / 2;
  const hh = BOARD_H / 2;
  const r = 0.05; // 0.5mm corner radius

  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  // Punch 4 real M3 mounting holes through the FR-4 substrate
  for (const [hx, hy] of MOUNTING_HOLES) {
    const holePath = new THREE.Path();
    // ExtrudeGeometry sits in XY and gets rotated -PI/2 around X, so local +y -> world -z
    holePath.absarc(toWorldX(hx), -toWorldZ(hy), 1.62 * MM, 0, Math.PI * 2, true);
    shape.holes.push(holePath);
  }

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: BOARD_THICKNESS - 0.008,
    bevelEnabled: false,
    curveSegments: 24,
  });
  geom.rotateX(-Math.PI / 2);
  geom.translate(0, -(BOARD_THICKNESS - 0.008) / 2, 0);
  geom.computeVertexNormals();
  return geom;
}

/** High-resolution procedural Top & Bottom PCB solder mask + copper relief + silkscreen textures */
function createPcbMaskTexture(
  side: 'top' | 'bottom',
  components: PlacedComponent[],
  segments: ReturnType<typeof routePcbGeometry>['segments'],
  jumpers: ReturnType<typeof routePcbGeometry>['jumpers'],
  showLabels: boolean,
  maxAnisotropy: number,
  textureWidth = 2048
): THREE.CanvasTexture {
  const W = textureWidth;
  const H = Math.round((W * BOARD_H_MM) / BOARD_W_MM);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const sx = W / BOARD_W_MM;
  const sy = H / BOARD_H_MM;

  ctx.save();
  if (side === 'bottom') {
    // Bottom PlaneGeometry has rotateX(+PI/2): canvasY=0 maps to +z (pcbY=125), canvasY=H maps to -z (pcbY=0)
    ctx.translate(0, H);
    ctx.scale(1, -1);
  }

  // 1. Base FR-4 + LPI solder mask fill
  const baseGrad = ctx.createLinearGradient(0, 0, W, H);
  if (side === 'top') {
    baseGrad.addColorStop(0, '#224227');
    baseGrad.addColorStop(0.55, '#1B3720');
    baseGrad.addColorStop(1, '#152B19');
  } else {
    // Bottom B.Cu continuous GND pour relief beneath green solder mask
    baseGrad.addColorStop(0, '#1D3C23');
    baseGrad.addColorStop(0.55, '#18331D');
    baseGrad.addColorStop(1, '#132817');
  }
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle fiberglass weave micro-texture
  ctx.strokeStyle = 'rgba(130, 195, 140, 0.035)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx < W; gx += 12) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H);
    ctx.stroke();
  }
  for (let gy = 0; gy < H; gy += 12) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }

  if (side === 'bottom') {
    // B.Cu continuous copper ground pour zone (inset 1.5mm from board edge)
    const inset = 1.5 * sx;
    ctx.fillStyle = 'rgba(42, 92, 50, 0.55)';
    ctx.fillRect(inset, inset, W - inset * 2, H - inset * 2);
    ctx.strokeStyle = 'rgba(70, 130, 82, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(inset, inset, W - inset * 2, H - inset * 2);

    // Clearances around B.Cu signal traces (>= 0.60mm isolation = traceWidth + 1.20mm)
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const seg of segments) {
      if (seg.layer !== 'B.Cu') continue;
      ctx.strokeStyle = '#122616';
      ctx.lineWidth = (seg.width + 1.2) * sx;
      ctx.beginPath();
      ctx.moveTo(seg.x1 * sx, seg.y1 * sy);
      ctx.lineTo(seg.x2 * sx, seg.y2 * sy);
      ctx.stroke();
    }

    // Clearances around non-GND pads and wire jumper B.Cu pads in B.Cu ground pour (>= 0.60mm)
    const nets = buildNetTable(components);
    const allPads = collectWorldPads(components, nets);
    for (const p of allPads) {
      if (p.net === 'GND') {
        // Thermal relief spokes connecting GND pad to B.Cu pour
        ctx.strokeStyle = '#2B5B34';
        ctx.lineWidth = 0.45 * sx;
        ctx.beginPath();
        ctx.moveTo((p.x - 1.45) * sx, p.y * sy);
        ctx.lineTo((p.x + 1.45) * sx, p.y * sy);
        ctx.moveTo(p.x * sx, (p.y - 1.45) * sy);
        ctx.lineTo(p.x * sx, (p.y + 1.45) * sy);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#122616';
        ctx.beginPath();
        ctx.arc(p.x * sx, p.y * sy, (p.size / 2 + 0.6) * sx, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (const j of jumpers) {
      for (const [jx, jy] of [
        [j.x1, j.y1],
        [j.x2, j.y2],
      ]) {
        if (j.netName === 'GND') {
          ctx.strokeStyle = '#2B5B34';
          ctx.lineWidth = 0.45 * sx;
          ctx.beginPath();
          ctx.moveTo((jx - 1.4) * sx, jy * sy);
          ctx.lineTo((jx + 1.4) * sx, jy * sy);
          ctx.moveTo(jx * sx, (jy - 1.4) * sy);
          ctx.lineTo(jx * sx, (jy + 1.4) * sy);
          ctx.stroke();
        } else {
          ctx.fillStyle = '#122616';
          ctx.beginPath();
          ctx.arc(jx * sx, jy * sy, (0.8 + 0.6) * sx, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  // Subtle under-mask copper trace impression on B.Cu ONLY (1-layer bottom-only PCB)
  if (side === 'bottom') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const seg of segments) {
      if (seg.layer !== 'B.Cu') continue;
      ctx.strokeStyle = '#31643A';
      ctx.lineWidth = (seg.width + 0.1) * sx;
      ctx.beginPath();
      ctx.moveTo(seg.x1 * sx, seg.y1 * sy);
      ctx.lineTo(seg.x2 * sx, seg.y2 * sy);
      ctx.stroke();
    }
  }

  // Crisp White Silkscreen (F.SilkS / B.SilkS)
  ctx.fillStyle = 'rgba(241, 245, 249, 0.9)';
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.72)';

  if (side === 'top') {
    ctx.font = `600 ${Math.round(2.15 * sy)}px "IBM Plex Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      '0/100 BCD UP/DOWN COUNTER · MUHAMMAD MAHRAN (TH-3/4260005)',
      (BOARD_W_MM / 2) * sx,
      5.1 * sy
    );

    // Top Wire Jumper silkscreen placement lines & end-bore rings (F.SilkS)
    ctx.save();
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 3]);
    for (const j of jumpers) {
      ctx.beginPath();
      ctx.moveTo(j.x1 * sx, j.y1 * sy);
      ctx.lineTo(j.x2 * sx, j.y2 * sy);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.55)';
    ctx.lineWidth = 1.1;
    for (const j of jumpers) {
      for (const [jx, jy] of [
        [j.x1, j.y1],
        [j.x2, j.y2],
      ]) {
        ctx.beginPath();
        ctx.arc(jx * sx, jy * sy, 0.65 * sx, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Component silkscreen courtyard outlines & optional ref designators
    for (const comp of components) {
      const [minX, minY, maxX, maxY] = getLocalCourtyard(comp.kind);
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = 'rgba(241, 245, 249, 0.32)';
      ctx.strokeRect(
        (comp.x + minX) * sx,
        (comp.y + minY) * sy,
        (maxX - minX) * sx,
        (maxY - minY) * sy
      );
      if (showLabels) {
        ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
        ctx.font = `600 ${Math.round(1.6 * sy)}px "IBM Plex Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.fillText(comp.ref, ((comp.x + (minX + maxX) / 2) * sx), (comp.y + minY - 1.1) * sy);
      }
    }
  } else {
    // Bottom silkscreen text rendered non-mirrored when viewed from the underside!
    const drawBottomText = (text: string, mmX: number, mmY: number, pxSize: number, alpha = 0.85) => {
      ctx.save();
      ctx.translate(mmX * sx, mmY * sy);
      ctx.scale(-1, -1); // upright when looking at -Y side with right=-X, down=+Z
      ctx.fillStyle = `rgba(241, 245, 249, ${alpha})`;
      ctx.font = `600 ${Math.round(pxSize)}px "IBM Plex Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 0, 0);
      ctx.restore();
    };

    drawBottomText(
      'BOTTOM SOLDER SIDE · B.Cu (>=0.60mm) + WIRE JUMPERS · 1-LAYER NON-PTH',
      BOARD_W_MM / 2,
      5.5,
      2.05 * sy,
      0.88
    );
    drawBottomText(
      '0/100 BCD COUNTER · MODERN ACADEMY · MUHAMMAD MAHRAN TH-3/4260005 · REV C-1L',
      BOARD_W_MM / 2,
      BOARD_H_MM - 5.2,
      1.85 * sy,
      0.72
    );

    if (showLabels) {
      for (const comp of components) {
        if (comp.kind === 'res_v' || comp.kind === 'cap_cer') continue;
        drawBottomText(comp.ref, comp.x + 2.5, comp.y, 1.55 * sy, 0.78);
      }
    }
  }

  // Punch 4 circular mounting holes completely transparent (with alphaTest: 0.5)
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = '#000000';
  for (const [hx, hy] of MOUNTING_HOLES) {
    ctx.beginPath();
    ctx.arc(hx * sx, hy * sy, 1.62 * sx, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

function createChipLabelTexture(ref: string, value: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#2A2E36';
  ctx.fillRect(0, 0, 256, 128);

  // Subtle epoxy texture & top highlight
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(0, 0, 256, 8);

  // Laser-etched markings
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '700 28px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(value, 128, 56);

  ctx.fillStyle = 'rgba(203,213,225,0.65)';
  ctx.font = '600 18px "IBM Plex Mono", monospace';
  ctx.fillText(ref, 128, 92);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createResistorBodyGeometry(): THREE.LatheGeometry {
  // Axial peanut profile rotated along X axis
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, -0.32),
    new THREE.Vector2(0.095, -0.31),
    new THREE.Vector2(0.125, -0.25),
    new THREE.Vector2(0.102, -0.15),
    new THREE.Vector2(0.102, 0.15),
    new THREE.Vector2(0.125, 0.25),
    new THREE.Vector2(0.095, 0.31),
    new THREE.Vector2(0.0, 0.32),
  ];
  const geom = new THREE.LatheGeometry(pts, 18);
  geom.rotateZ(-Math.PI / 2);
  geom.computeVertexNormals();
  return geom;
}

function createSolderFilletGeometry(): THREE.LatheGeometry {
  // Authentic concave solder meniscus volcano cone extending downward (-Y)
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.056, -0.012),
    new THREE.Vector2(0.036, -0.032),
    new THREE.Vector2(0.022, -0.062),
    new THREE.Vector2(0.016, -0.072),
    new THREE.Vector2(0.0, -0.072),
  ];
  const geom = new THREE.LatheGeometry(pts, 16);
  geom.computeVertexNormals();
  return geom;
}

function createLedDomeGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.275, 0.0),
    new THREE.Vector2(0.275, 0.09),
    new THREE.Vector2(0.245, 0.09),
    new THREE.Vector2(0.245, 0.44),
  ];
  for (let i = 1; i <= 10; i++) {
    const a = (i / 10) * (Math.PI / 2);
    pts.push(new THREE.Vector2(Math.cos(a) * 0.245, 0.44 + Math.sin(a) * 0.245));
  }
  const geom = new THREE.LatheGeometry(pts, 24);
  geom.computeVertexNormals();
  return geom;
}

export const PcbBoardInspector3D: React.FC<PcbBoardInspector3DProps> = React.memo(({
  state,
  signals,
  showTraces,
  showLabels,
  backdrop,
  locale,
  spotlightRefs,
  continuityMode = false,
  tracedNet = null,
  onSelectContinuityNet,
  isFullscreen = false,
  onToggleFullscreen,
  onProbeChange,
  onTogglePower,
  onToggleMode,
  onToggleDir,
  onManualStepPress,
  onManualStepRelease,
  onResetPress,
  onResetRelease,
  onChangeFreq,
}) => {
  const isAr = locale === 'ar';
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [activePreset, setActivePreset] = useState<CameraPreset>('iso');
  const [autoSpin, setAutoSpin] = useState<boolean>(false);

  const components = useMemo(() => buildPlacedComponents(), []);
  const routeGeom = useMemo(() => routePcbGeometry(), []);
  const allPads = useMemo(() => {
    const nets = buildNetTable(components);
    return collectWorldPads(components, nets);
  }, [components]);

  // Keep latest callbacks & props in refs so WebGL lifecycle never tears down on state changes
  const propsRef = useRef({
    state,
    signals,
    showTraces,
    showLabels,
    backdrop,
    spotlightRefs,
    continuityMode,
    tracedNet,
    onSelectContinuityNet,
    onProbeChange,
    onTogglePower,
    onToggleMode,
    onToggleDir,
    onManualStepPress,
    onManualStepRelease,
    onResetPress,
    onResetRelease,
    onChangeFreq,
  });
  propsRef.current = {
    state,
    signals,
    showTraces,
    showLabels,
    backdrop,
    spotlightRefs,
    continuityMode,
    tracedNet,
    onSelectContinuityNet,
    onProbeChange,
    onTogglePower,
    onToggleMode,
    onToggleDir,
    onManualStepPress,
    onManualStepRelease,
    onResetPress,
    onResetRelease,
    onChangeFreq,
  };

  // Live handles for zero-rebuild state updates inside the existing 3D scene
  const sceneHandlesRef = useRef<{
    requestRender: () => void;
    setPreset: (preset: CameraPreset) => void;
    setAutoSpin: (enabled: boolean) => void;
    updateMaterialsAndTraces: () => void;
    updateBoardTextures: (showLbl: boolean) => void;
    updateBackdrop: (bg: StageBackdrop) => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const { supported, isSoftwareGl } = detectSoftwareWebGL();
    if (!supported) {
      setWebglError('WebGL is unavailable in this browser context. Switch back to 2D Photo view.');
      return;
    }

    const isMobileGpu =
      window.innerWidth < 768 ||
      Boolean(window.matchMedia?.('(pointer: coarse)').matches);
    const maskTexWidth = isMobileGpu ? 1024 : 2048;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: isMobileGpu ? 'default' : 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(
      isSoftwareGl
        ? 1
        : isMobileGpu
          ? Math.min(window.devicePixelRatio, 1.25)
          : Math.min(window.devicePixelRatio, 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl && !isMobileGpu;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(res: T): T => {
      disposables.push(res);
      return res;
    };

    const scene = new THREE.Scene();
    const initialBg = getBackdropColors(propsRef.current.backdrop);
    scene.background = new THREE.Color(initialBg.bg);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTex = track(pmremGenerator.fromScene(roomEnv, 0.04).texture);
    scene.environment = envTex;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 200);
    camera.position.set(10.8, 12.6, 12.8);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4.5;
    controls.maxDistance = 38;
    // Full 360-degree polar orbit so user can smoothly rotate underneath to inspect solder side!
    controls.minPolarAngle = 0;
    controls.maxPolarAngle = Math.PI;
    controls.target.set(0, 0, 0);

    // 3-Point + Underside Studio Lighting Rig (so back solder points & vias are well-lit)
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x334155, 0.65);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.85);
    keyLight.position.set(12, 18, 10);
    if (!isSoftwareGl && !isMobileGpu) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -12;
      keyLight.shadow.camera.right = 12;
      keyLight.shadow.camera.top = 12;
      keyLight.shadow.camera.bottom = -12;
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 42;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.85);
    rimLight.position.set(-14, 10, -12);
    scene.add(rimLight);

    // Dedicated underside inspection light illuminating solder joints, clipped leads, vias & B.Cu routing
    const backInspectLight = new THREE.DirectionalLight(0xfef3c7, 1.55);
    backInspectLight.position.set(-6, -16, -8);
    scene.add(backInspectLight);

    const backFillLight = new THREE.DirectionalLight(0xe0f2fe, 0.75);
    backFillLight.position.set(8, -14, 8);
    scene.add(backFillLight);

    // Subtle spatial reference grid beneath board (far enough so it never obscures underside orbit)
    const gridHelper = new THREE.GridHelper(32, 32, initialBg.accent, initialBg.grid);
    gridHelper.position.y = -4.2;
    (gridHelper.material as THREE.Material).transparent = true;
    (gridHelper.material as THREE.Material).opacity = 0.28;
    scene.add(gridHelper);

    const boardRoot = new THREE.Group();
    scene.add(boardRoot);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // ==================== 1. FR-4 SUBSTRATE + FRONT/BACK SOLDER MASK ====================
    const fr4Geom = track(createRoundedBoardGeometry());
    const fr4Mat = track(
      new THREE.MeshStandardMaterial({
        color: 0x8b9670, // authentic pale fiberglass FR-4 core edge
        roughness: 0.68,
        metalness: 0.04,
      })
    );
    const fr4Mesh = new THREE.Mesh(fr4Geom, fr4Mat);
    fr4Mesh.castShadow = true;
    fr4Mesh.receiveShadow = true;
    boardRoot.add(fr4Mesh);

    const topPlaneGeom = track(new THREE.PlaneGeometry(BOARD_W, BOARD_H));
    topPlaneGeom.rotateX(-Math.PI / 2);
    let topMaskTex = track(
      createPcbMaskTexture('top', components, routeGeom.segments, routeGeom.jumpers, propsRef.current.showLabels, maxAniso, maskTexWidth)
    );
    const topMaskMat = track(
      new THREE.MeshPhysicalMaterial({
        map: topMaskTex,
        roughness: 0.36,
        metalness: 0.06,
        clearcoat: 0.24,
        clearcoatRoughness: 0.32,
        alphaTest: 0.5,
      })
    );
    const topMaskMesh = new THREE.Mesh(topPlaneGeom, topMaskMat);
    topMaskMesh.position.y = HALF_T;
    topMaskMesh.receiveShadow = true;
    boardRoot.add(topMaskMesh);

    const botPlaneGeom = track(new THREE.PlaneGeometry(BOARD_W, BOARD_H));
    botPlaneGeom.rotateX(Math.PI / 2);
    let botMaskTex = track(
      createPcbMaskTexture('bottom', components, routeGeom.segments, routeGeom.jumpers, propsRef.current.showLabels, maxAniso, maskTexWidth)
    );
    const botMaskMat = track(
      new THREE.MeshPhysicalMaterial({
        map: botMaskTex,
        roughness: 0.36,
        metalness: 0.08,
        clearcoat: 0.24,
        clearcoatRoughness: 0.32,
        alphaTest: 0.5,
      })
    );
    const botMaskMesh = new THREE.Mesh(botPlaneGeom, botMaskMat);
    botMaskMesh.position.y = -HALF_T;
    boardRoot.add(botMaskMesh);

    // ==================== 2. 3D COPPER TRACES (B.Cu ONLY >=0.60mm) & TOP WIRE JUMPERS ====================
    const traceSegs = routeGeom.segments;
    const unitBoxGeom = track(new THREE.BoxGeometry(1, 1, 1));
    const traceMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        metalness: 0.65,
        roughness: 0.26,
      })
    );
    const traceInstanced = new THREE.InstancedMesh(unitBoxGeom, traceMat, traceSegs.length);
    traceInstanced.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(traceSegs.length * 3), 3);

    const traceJointGeom = track(new THREE.CylinderGeometry(0.5, 0.5, 1, 10));
    const traceJointInstanced = new THREE.InstancedMesh(traceJointGeom, traceMat, traceSegs.length * 2);
    traceJointInstanced.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(traceSegs.length * 6), 3);

    for (let i = 0; i < traceSegs.length; i++) {
      const seg = traceSegs[i];
      const x1 = toWorldX(seg.x1);
      const z1 = toWorldZ(seg.y1);
      const x2 = toWorldX(seg.x2);
      const z2 = toWorldZ(seg.y2);
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.max(0.005, Math.hypot(dx, dz));
      const w = Math.max(0.055, seg.width * MM);
      const yPos = -(HALF_T + 0.005);

      _dummy.position.set((x1 + x2) / 2, yPos, (z1 + z2) / 2);
      _dummy.rotation.set(0, -Math.atan2(dz, dx), 0);
      _dummy.scale.set(len, 0.008, w);
      _dummy.updateMatrix();
      traceInstanced.setMatrixAt(i, _dummy.matrix);

      // End-cap rounds so corners look like continuous PCB copper traces
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(w, 0.008, w);
      _dummy.position.set(x1, yPos, z1);
      _dummy.updateMatrix();
      traceJointInstanced.setMatrixAt(i * 2, _dummy.matrix);
      _dummy.position.set(x2, yPos, z2);
      _dummy.updateMatrix();
      traceJointInstanced.setMatrixAt(i * 2 + 1, _dummy.matrix);
    }
    traceInstanced.instanceMatrix.needsUpdate = true;
    traceInstanced.computeBoundingSphere();
    traceJointInstanced.instanceMatrix.needsUpdate = true;
    traceJointInstanced.computeBoundingSphere();
    boardRoot.add(traceInstanced);
    boardRoot.add(traceJointInstanced);

    // ==================== 3. NON-PTH B.Cu PADS, BACK SOLDER FILLETS, CLIPPED LEADS & TOP WIRE JUMPERS ====================
    const pinPads = allPads.filter((p) => !p.ref.startsWith('H'));
    const goldPadMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xeab308,
        metalness: 0.9,
        roughness: 0.22,
      })
    );
    const solderMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0, // glossy Sn96.5Ag3.0Cu0.5 solder alloy
        metalness: 0.94,
        roughness: 0.14,
      })
    );
    const leadMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xd1d5db,
        metalness: 0.9,
        roughness: 0.24,
      })
    );
    const barrelDarkMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        metalness: 0.4,
        roughness: 0.65,
      })
    );

    // Bottom-only non-PTH annular pad discs (1 per pin on B.Cu; zero F.Cu pads)
    const padDiscGeom = track(new THREE.CylinderGeometry(0.5, 0.5, 0.01, 16));
    const padDiscsMesh = new THREE.InstancedMesh(padDiscGeom, goldPadMat, pinPads.length);

    // Back-side glossy solder fillets (1 per THT pin)
    const solderFilletGeom = track(createSolderFilletGeometry());
    const solderFilletsMesh = new THREE.InstancedMesh(solderFilletGeom, solderMat, pinPads.length);

    // Back-side protruding clipped component leads (1 per THT pin)
    const clippedLeadGeom = track(new THREE.CylinderGeometry(0.015, 0.013, 0.135, 10));
    const clippedLeadsMesh = new THREE.InstancedMesh(clippedLeadGeom, leadMat, pinPads.length);

    // Unplated top drill holes entering FR-4 (no top copper ring)
    const drillHoleGeom = track(new THREE.CylinderGeometry(0.5, 0.5, 0.014, 12));
    const drillHolesMesh = new THREE.InstancedMesh(drillHoleGeom, barrelDarkMat, pinPads.length);

    pinPads.forEach((pad, idx) => {
      const wx = toWorldX(pad.x);
      const wz = toWorldZ(pad.y);
      const padDia = pad.size * MM;
      const drillDia = pad.drill * MM;

      // Bottom B.Cu solderable pad ONLY
      _dummy.position.set(wx, -(HALF_T + 0.006), wz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(padDia * 1.05, 1, padDia * 1.05);
      _dummy.updateMatrix();
      padDiscsMesh.setMatrixAt(idx, _dummy.matrix);

      // Solder fillet on back (-Y)
      const filletScale = Math.max(0.85, Math.min(1.45, pad.size / 1.5));
      _dummy.position.set(wx, -(HALF_T + 0.008), wz);
      _dummy.scale.set(filletScale, filletScale, filletScale);
      _dummy.updateMatrix();
      solderFilletsMesh.setMatrixAt(idx, _dummy.matrix);

      // Clipped component lead protruding below solder fillet
      _dummy.position.set(wx, -(HALF_T + 0.075), wz);
      _dummy.scale.set(Math.min(1.5, pad.drill / 0.8), 1, Math.min(1.5, pad.drill / 0.8));
      _dummy.updateMatrix();
      clippedLeadsMesh.setMatrixAt(idx, _dummy.matrix);

      // Top dark bore hole (unplated non-PTH hole)
      _dummy.position.set(wx, HALF_T + 0.008, wz);
      _dummy.scale.set(drillDia, 1, drillDia);
      _dummy.updateMatrix();
      drillHolesMesh.setMatrixAt(idx, _dummy.matrix);
    });
    padDiscsMesh.instanceMatrix.needsUpdate = true;
    padDiscsMesh.computeBoundingSphere();
    solderFilletsMesh.instanceMatrix.needsUpdate = true;
    solderFilletsMesh.computeBoundingSphere();
    clippedLeadsMesh.instanceMatrix.needsUpdate = true;
    clippedLeadsMesh.computeBoundingSphere();
    drillHolesMesh.instanceMatrix.needsUpdate = true;
    drillHolesMesh.computeBoundingSphere();
    boardRoot.add(padDiscsMesh, solderFilletsMesh, clippedLeadsMesh, drillHolesMesh);

    // 4 Corner M3 Bottom-Only Mounting Copper Pads (non-PTH: bottom ring only, raw FR-4 wall)
    const m3RingGeom = track(new THREE.RingGeometry(1.62 * MM, 3.05 * MM, 32));
    const m3BotGeom = track(m3RingGeom.clone());
    m3BotGeom.rotateX(Math.PI / 2);
    for (const [hx, hy] of MOUNTING_HOLES) {
      const wx = toWorldX(hx);
      const wz = toWorldZ(hy);
      const botRing = new THREE.Mesh(m3BotGeom, goldPadMat);
      botRing.position.set(wx, -(HALF_T + 0.007), wz);
      boardRoot.add(botRing);
    }

    // 3D Top Insulated Wire Jumpers (JMP1..JMPN) + Bottom 1.60mm Non-PTH Solder Pads
    const jumpers = routeGeom.jumpers;
    const jumperSpanGeom = track(new THREE.CylinderGeometry(0.5, 0.5, 1, 8));
    jumperSpanGeom.rotateZ(Math.PI / 2);
    const jumperSpanMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.42,
        metalness: 0.18,
      })
    );
    const jumperSpanInstanced = new THREE.InstancedMesh(jumperSpanGeom, jumperSpanMat, Math.max(1, jumpers.length));
    jumperSpanInstanced.instanceColor = new THREE.InstancedBufferAttribute(
      new Float32Array(Math.max(1, jumpers.length) * 3),
      3
    );

    const jumperDropGeom = track(new THREE.CylinderGeometry(0.02, 0.02, 0.11, 8));
    const jumperDropInstanced = new THREE.InstancedMesh(jumperDropGeom, leadMat, Math.max(1, jumpers.length * 2));
    const jumperPadInstanced = new THREE.InstancedMesh(padDiscGeom, goldPadMat, Math.max(1, jumpers.length * 2));
    const jumperFilletInstanced = new THREE.InstancedMesh(solderFilletGeom, solderMat, Math.max(1, jumpers.length * 2));
    const jumperLeadInstanced = new THREE.InstancedMesh(clippedLeadGeom, leadMat, Math.max(1, jumpers.length * 2));
    const jumperBoreInstanced = new THREE.InstancedMesh(drillHoleGeom, barrelDarkMat, Math.max(1, jumpers.length * 2));

    if (jumpers.length > 0) {
      jumpers.forEach((jmp, idx) => {
        const x1 = toWorldX(jmp.x1);
        const z1 = toWorldZ(jmp.y1);
        const x2 = toWorldX(jmp.x2);
        const z2 = toWorldZ(jmp.y2);
        const dx = x2 - x1;
        const dz = z2 - z1;
        const len = Math.max(0.02, Math.hypot(dx, dz));
        const wireDia = 0.044; // 0.44mm 22AWG jumper wire

        _dummy.position.set((x1 + x2) / 2, HALF_T + 0.095, (z1 + z2) / 2);
        _dummy.rotation.set(0, -Math.atan2(dz, dx), 0);
        _dummy.scale.set(len, wireDia, wireDia);
        _dummy.updateMatrix();
        jumperSpanInstanced.setMatrixAt(idx, _dummy.matrix);

        const padDia = 1.6 * MM;
        const drillDia = 0.85 * MM;
        const endPts: Array<[number, number]> = [
          [x1, z1],
          [x2, z2],
        ];
        endPts.forEach(([ex, ez], eIdx) => {
          const outIdx = idx * 2 + eIdx;

          // Vertical jumper leg drop on top
          _dummy.rotation.set(0, 0, 0);
          _dummy.scale.set(1, 1, 1);
          _dummy.position.set(ex, HALF_T + 0.048, ez);
          _dummy.updateMatrix();
          jumperDropInstanced.setMatrixAt(outIdx, _dummy.matrix);

          // Bottom B.Cu 1.60mm pad ONLY
          _dummy.position.set(ex, -(HALF_T + 0.006), ez);
          _dummy.scale.set(padDia, 1, padDia);
          _dummy.updateMatrix();
          jumperPadInstanced.setMatrixAt(outIdx, _dummy.matrix);

          // Bottom solder fillet
          _dummy.position.set(ex, -(HALF_T + 0.008), ez);
          _dummy.scale.set(1.02, 1.02, 1.02);
          _dummy.updateMatrix();
          jumperFilletInstanced.setMatrixAt(outIdx, _dummy.matrix);

          // Bottom clipped jumper wire tail
          _dummy.position.set(ex, -(HALF_T + 0.072), ez);
          _dummy.scale.set(0.95, 1, 0.95);
          _dummy.updateMatrix();
          jumperLeadInstanced.setMatrixAt(outIdx, _dummy.matrix);

          // Top unplated 0.85mm bore hole
          _dummy.position.set(ex, HALF_T + 0.008, ez);
          _dummy.scale.set(drillDia, 1, drillDia);
          _dummy.updateMatrix();
          jumperBoreInstanced.setMatrixAt(outIdx, _dummy.matrix);
        });
      });

      jumperSpanInstanced.instanceMatrix.needsUpdate = true;
      jumperSpanInstanced.computeBoundingSphere();
      jumperDropInstanced.instanceMatrix.needsUpdate = true;
      jumperDropInstanced.computeBoundingSphere();
      jumperPadInstanced.instanceMatrix.needsUpdate = true;
      jumperPadInstanced.computeBoundingSphere();
      jumperFilletInstanced.instanceMatrix.needsUpdate = true;
      jumperFilletInstanced.computeBoundingSphere();
      jumperLeadInstanced.instanceMatrix.needsUpdate = true;
      jumperLeadInstanced.computeBoundingSphere();
      jumperBoreInstanced.instanceMatrix.needsUpdate = true;
      jumperBoreInstanced.computeBoundingSphere();
      boardRoot.add(
        jumperSpanInstanced,
        jumperDropInstanced,
        jumperPadInstanced,
        jumperFilletInstanced,
        jumperLeadInstanced,
        jumperBoreInstanced
      );
    }

    // ==================== 4. 85 TOP-SIDE 3D THT COMPONENTS ====================
    const icBodyMat = track(new THREE.MeshStandardMaterial({ color: 0x25282f, roughness: 0.55, metalness: 0.08 }));
    const whiteHousingMat = track(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.38, metalness: 0.04 }));
    const darkFaceMat = track(new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.65, metalness: 0.05 }));
    const resBodyMat = track(new THREE.MeshStandardMaterial({ color: 0xdcc088, roughness: 0.42, metalness: 0.04 }));
    const cerBodyMat = track(new THREE.MeshStandardMaterial({ color: 0xb95922, roughness: 0.35, metalness: 0.05 }));
    const elecBlueMat = track(new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.3, metalness: 0.12 }));
    const metalHousingMat = track(new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.25, metalness: 0.85 }));
    const blackPlasticMat = track(new THREE.MeshStandardMaterial({ color: 0x16191f, roughness: 0.48, metalness: 0.08 }));
    const blueTrimmerMat = track(new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.35, metalness: 0.06 }));
    const glassDiodeMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        roughness: 0.14,
        metalness: 0.05,
        transparent: true,
        opacity: isSoftwareGl ? 0.65 : 0.78,
      })
    );

    const seg7Materials: Record<'DS1' | 'DS2' | 'DS3', THREE.MeshStandardMaterial[]> = {
      DS1: [],
      DS2: [],
      DS3: [],
    };
    const seg7GlowMeshes: Record<'DS1' | 'DS2' | 'DS3', THREE.Mesh[]> = {
      DS1: [],
      DS2: [],
      DS3: [],
    };
    const seg7GlowMatRed = track(
      new THREE.MeshBasicMaterial({
        color: 0xff2a2a,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      })
    );
    const seg7GlowMatGreen = track(
      new THREE.MeshBasicMaterial({
        color: 0x16f568,
        transparent: true,
        opacity: 0.32,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      })
    );
    const seg7FaceMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x0b0e14,
        roughness: 0.92,
        metalness: 0.02,
      })
    );
    const ledMaterials: Record<'LED1' | 'LED2' | 'LED3' | 'LED4', THREE.MeshStandardMaterial> = {} as Record<
      'LED1' | 'LED2' | 'LED3' | 'LED4',
      THREE.MeshStandardMaterial
    >;
    const switchNubs: Record<'SW1' | 'SW2' | 'SW3', THREE.Mesh> = {} as Record<'SW1' | 'SW2' | 'SW3', THREE.Mesh>;
    const btnPlungers: Record<'BTN_CLK' | 'BTN_RST', THREE.Mesh> = {} as Record<'BTN_CLK' | 'BTN_RST', THREE.Mesh>;
    let rv1Rotor: THREE.Group | null = null;

    // Shared geometries for repeated component parts
    const resGeom = track(createResistorBodyGeometry());
    const bandCylGeom = track(new THREE.CylinderGeometry(0.108, 0.108, 0.058, 16));
    bandCylGeom.rotateZ(-Math.PI / 2);
    const bandCylEndGeom = track(new THREE.CylinderGeometry(0.128, 0.128, 0.055, 16));
    bandCylEndGeom.rotateZ(-Math.PI / 2);
    const ledDomeGeom = track(createLedDomeGeometry());
    const legVertGeom = track(new THREE.CylinderGeometry(0.018, 0.018, 0.22, 8));
    const dipLegGeom = track(new THREE.BoxGeometry(0.055, 0.34, 0.03));

    // Raycast proxy hitboxes on Layer 1 for zero-lag hover/click inspection
    const hitProxies: THREE.Mesh[] = [];
    const hitProxyMat = track(new THREE.MeshBasicMaterial({ visible: false }));

    const addComponentProxy = (comp: PlacedComponent, heightUnits: number, isInteractive = false) => {
      const [minX, minY, maxX, maxY] = getLocalCourtyard(comp.kind);
      const pw = Math.max(0.35, (maxX - minX) * MM);
      const pd = Math.max(0.35, (maxY - minY) * MM);
      const cx = toWorldX(comp.x + (minX + maxX) / 2);
      const cz = toWorldZ(comp.y + (minY + maxY) / 2);
      const geom = track(new THREE.BoxGeometry(pw, heightUnits, pd));
      const proxy = new THREE.Mesh(geom, hitProxyMat);
      proxy.position.set(cx, HALF_T + heightUnits / 2, cz);
      proxy.layers.set(1);
      proxy.userData = { comp, isInteractive };
      boardRoot.add(proxy);
      hitProxies.push(proxy);
    };

    // Board front & underside proxies for millimeter-accurate pin/via/trace continuity picking
    const topBoardProxyGeom = track(new THREE.BoxGeometry(BOARD_W, 0.02, BOARD_H));
    const topBoardProxy = new THREE.Mesh(topBoardProxyGeom, hitProxyMat);
    topBoardProxy.position.set(0, HALF_T + 0.02, 0);
    topBoardProxy.layers.set(1);
    topBoardProxy.userData = { isTopBoard: true };
    boardRoot.add(topBoardProxy);

    const backBoardProxyGeom = track(new THREE.BoxGeometry(BOARD_W, 0.02, BOARD_H));
    const backBoardProxy = new THREE.Mesh(backBoardProxyGeom, hitProxyMat);
    backBoardProxy.position.set(0, -HALF_T - 0.02, 0);
    backBoardProxy.layers.set(1);
    backBoardProxy.userData = { isBackBoard: true };
    boardRoot.add(backBoardProxy);
    hitProxies.push(backBoardProxy);

    const boardFaceProxies: THREE.Mesh[] = [topBoardProxy, backBoardProxy];

    for (const comp of components) {
      // A) 7-Segment Displays (DS1, DS2, DS3)
      if (comp.kind === 'seg7') {
        const g = new THREE.Group();
        const cx = toWorldX(comp.x + 5.08);
        const cz = toWorldZ(comp.y);
        g.position.set(cx, HALF_T, cz);

        // White body 12.8 x 19.1 x 7.5 mm
        const bodyGeom = track(new THREE.BoxGeometry(1.28, 0.72, 1.91));
        const body = new THREE.Mesh(bodyGeom, whiteHousingMat);
        body.position.y = 0.38;
        body.castShadow = true;
        g.add(body);

        // Deep matte black optical lens window for >20:1 digit contrast
        const faceGeom = track(new THREE.BoxGeometry(1.14, 0.03, 1.74));
        const face = new THREE.Mesh(faceGeom, seg7FaceMat);
        face.position.y = 0.735;
        g.add(face);

        // 7 individual 3D beveled LED segment meshes + additive glow halos
        const dsKey = comp.ref as 'DS1' | 'DS2' | 'DS3';
        const segMats: THREE.MeshStandardMaterial[] = [];
        const glowMeshes: THREE.Mesh[] = [];
        for (let s = 0; s < 7; s++) {
          const poly = SEG_SHAPE_POLYGONS[s];
          const segShape = new THREE.Shape();
          let sumX = 0;
          let sumZ = 0;
          poly.forEach(([px, py], i) => {
            // Mirror SVG skew(-7.5deg) around digit window
            const skewX = px - py * 0.13 + 1.0;
            const localX = (skewX - 5.08 + 1.1) * MM;
            const localZ = (py - 7.25) * MM;
            sumX += localX;
            sumZ += localZ;
            if (i === 0) segShape.moveTo(localX, -localZ);
            else segShape.lineTo(localX, -localZ);
          });
          segShape.closePath();
          const sGeom = track(
            new THREE.ExtrudeGeometry(segShape, {
              depth: 0.026,
              bevelEnabled: true,
              bevelThickness: 0.005,
              bevelSize: 0.004,
              bevelSegments: 2,
            })
          );
          sGeom.rotateX(-Math.PI / 2);
          // toneMapped: false keeps LED red pure crimson (never orange/peach) & dark OFF bars invisible against black face
          const sMat = track(
            new THREE.MeshStandardMaterial({
              color: 0x1c2028,
              emissive: 0x000000,
              emissiveIntensity: 0,
              roughness: 0.82,
              metalness: 0.02,
              toneMapped: false,
            })
          );
          segMats.push(sMat);
          const sMesh = new THREE.Mesh(sGeom, sMat);
          sMesh.position.y = 0.742;
          g.add(sMesh);

          // Slightly expanded additive glow halo sitting just above each lit segment
          const cxSeg = sumX / poly.length;
          const czSeg = sumZ / poly.length;
          const glowGeom = track(new THREE.ShapeGeometry(segShape));
          glowGeom.rotateX(-Math.PI / 2);
          glowGeom.translate(-cxSeg, 0, -czSeg);
          glowGeom.scale(1.24, 1, 1.24);
          glowGeom.translate(cxSeg, 0, czSeg);
          const gMesh = new THREE.Mesh(glowGeom, seg7GlowMatRed);
          gMesh.position.y = 0.774;
          gMesh.visible = false;
          g.add(gMesh);
          glowMeshes.push(gMesh);
        }
        seg7Materials[dsKey] = segMats;
        seg7GlowMeshes[dsKey] = glowMeshes;

        // Subtle recessed unlit decimal point (never creates bright white dot distraction)
        const dpGeom = track(new THREE.CylinderGeometry(0.062, 0.062, 0.018, 14));
        const dpMat = track(new THREE.MeshStandardMaterial({ color: 0x1c2028, roughness: 0.85 }));
        const dpMesh = new THREE.Mesh(dpGeom, dpMat);
        dpMesh.position.set(0.36, 0.748, 0.64);
        g.add(dpMesh);

        // 10 bottom pins
        for (let i = 0; i < 5; i++) {
          const px = (i - 2) * 2.54 * MM;
          for (const pz of [-7.62 * MM, 7.62 * MM]) {
            const pin = new THREE.Mesh(legVertGeom, leadMat);
            pin.position.set(px, 0.05, pz);
            g.add(pin);
          }
        }

        boardRoot.add(g);
        addComponentProxy(comp, 0.85);
        continue;
      }

      // B) DIP ICs (U1..U12)
      if (comp.kind === 'dip8' || comp.kind === 'dip14' || comp.kind === 'dip16') {
        const count = comp.kind === 'dip8' ? 8 : comp.kind === 'dip14' ? 14 : 16;
        const half = count / 2;
        const spanX = (half - 1) * 2.54 + 2.5;
        const centerMmX = comp.x + ((half - 1) * 2.54) / 2;

        const g = new THREE.Group();
        g.position.set(toWorldX(centerMmX), HALF_T, toWorldZ(comp.y));

        const bodyW = spanX * MM;
        const bodyH = 0.34;
        const bodyD = 0.64;

        const labelTex = track(createChipLabelTexture(comp.ref, comp.value));
        const topMat = track(new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.48, metalness: 0.06 }));
        const boxGeom = track(new THREE.BoxGeometry(bodyW, bodyH, bodyD));
        const icMesh = new THREE.Mesh(boxGeom, [icBodyMat, icBodyMat, topMat, icBodyMat, icBodyMat, icBodyMat]);
        icMesh.position.y = 0.24;
        icMesh.castShadow = true;
        g.add(icMesh);

        // Pin-1 semicircular notch dimple
        const notchGeom = track(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 14));
        const notch = new THREE.Mesh(notchGeom, darkFaceMat);
        notch.position.set(-bodyW / 2 + 0.14, 0.405, 0);
        g.add(notch);

        // Silver DIP legs on top and bottom rows
        for (let i = 0; i < half; i++) {
          const lx = (i - (half - 1) / 2) * 2.54 * MM;
          for (const lz of [-3.81 * MM, 3.81 * MM]) {
            const leg = new THREE.Mesh(dipLegGeom, leadMat);
            leg.position.set(lx, 0.16, lz);
            g.add(leg);
          }
        }

        boardRoot.add(g);
        addComponentProxy(comp, 0.5);
        continue;
      }

      // C) Axial 1/4W Resistors (35 parts)
      if (comp.kind === 'res_h' || comp.kind === 'res_v') {
        const vert = comp.kind === 'res_v';
        const g = new THREE.Group();
        const cx = vert ? toWorldX(comp.x) : toWorldX(comp.x + 5.08);
        const cz = vert ? toWorldZ(comp.y + 5.08) : toWorldZ(comp.y);
        g.position.set(cx, HALF_T, cz);
        if (vert) g.rotation.y = -Math.PI / 2;

        // Horizontal wire span + 2 vertical leads entering pads
        const spanWireGeom = track(new THREE.CylinderGeometry(0.022, 0.022, 1.016, 8));
        spanWireGeom.rotateZ(Math.PI / 2);
        const wireMesh = new THREE.Mesh(spanWireGeom, leadMat);
        wireMesh.position.y = 0.17;
        g.add(wireMesh);

        for (const lx of [-0.508, 0.508]) {
          const drop = new THREE.Mesh(legVertGeom, leadMat);
          drop.position.set(lx, 0.08, 0);
          g.add(drop);
        }

        const bodyMesh = new THREE.Mesh(resGeom, resBodyMat);
        bodyMesh.position.y = 0.17;
        bodyMesh.castShadow = true;
        g.add(bodyMesh);

        // 4 EIA Color Bands
        const bands = getResistorBands(comp.value);
        const bandOffsets = [-0.24, -0.1, 0.02, 0.23];
        bands.forEach((hex, bIdx) => {
          const bMat = track(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.35 }));
          const bGeom = bIdx === 0 || bIdx === 3 ? bandCylEndGeom : bandCylGeom;
          const bMesh = new THREE.Mesh(bGeom, bMat);
          bMesh.position.set(bandOffsets[bIdx], 0.17, 0);
          g.add(bMesh);
        });

        boardRoot.add(g);
        addComponentProxy(comp, 0.36);
        continue;
      }

      // D) 5mm Domed LEDs (LED1..LED4)
      if (comp.kind === 'led') {
        const g = new THREE.Group();
        g.position.set(toWorldX(comp.x + 1.27), HALF_T, toWorldZ(comp.y));

        const ledKey = comp.ref as 'LED1' | 'LED2' | 'LED3' | 'LED4';
        const baseColor =
          ledKey === 'LED1' ? 0x16a34a : ledKey === 'LED2' ? 0xca8a04 : ledKey === 'LED3' ? 0x2563eb : 0xdc2626;
        const lMat = track(
          new THREE.MeshStandardMaterial({
            color: baseColor,
            emissive: baseColor,
            emissiveIntensity: 0.15,
            roughness: 0.18,
            metalness: 0.05,
            transparent: true,
            opacity: 0.92,
            toneMapped: false,
          })
        );
        ledMaterials[ledKey] = lMat;
        const dome = new THREE.Mesh(ledDomeGeom, lMat);
        dome.position.y = 0.08;
        dome.castShadow = true;
        g.add(dome);

        for (const lx of [-0.127, 0.127]) {
          const pin = new THREE.Mesh(legVertGeom, leadMat);
          pin.position.set(lx, 0.05, 0);
          g.add(pin);
        }

        boardRoot.add(g);
        addComponentProxy(comp, 0.85);
        continue;
      }

      // E) Interactive SPDT Slide Switches (SW1, SW2, SW3)
      if (comp.kind === 'sw3') {
        const g = new THREE.Group();
        g.position.set(toWorldX(comp.x + 2.54), HALF_T, toWorldZ(comp.y));

        const housingGeom = track(new THREE.BoxGeometry(0.84, 0.32, 0.46));
        const housing = new THREE.Mesh(housingGeom, metalHousingMat);
        housing.position.y = 0.17;
        housing.castShadow = true;
        g.add(housing);

        const slotGeom = track(new THREE.BoxGeometry(0.5, 0.04, 0.22));
        const slot = new THREE.Mesh(slotGeom, darkFaceMat);
        slot.position.y = 0.325;
        g.add(slot);

        const nubGeom = track(new THREE.BoxGeometry(0.22, 0.22, 0.22));
        const nub = new THREE.Mesh(nubGeom, blackPlasticMat);
        nub.position.set(0, 0.43, 0);
        nub.castShadow = true;
        g.add(nub);
        switchNubs[comp.ref as 'SW1' | 'SW2' | 'SW3'] = nub;

        boardRoot.add(g);
        addComponentProxy(comp, 0.62, true);
        continue;
      }

      // F) Interactive 6x6mm Tactile Push Buttons (BTN_CLK, BTN_RST)
      if (comp.kind === 'btn4') {
        const g = new THREE.Group();
        g.position.set(toWorldX(comp.x + 3.175), HALF_T, toWorldZ(comp.y + 2.54));

        const baseGeom = track(new THREE.BoxGeometry(0.62, 0.34, 0.62));
        const base = new THREE.Mesh(baseGeom, blackPlasticMat);
        base.position.y = 0.17;
        base.castShadow = true;
        g.add(base);

        const capPlateGeom = track(new THREE.BoxGeometry(0.63, 0.06, 0.63));
        const capPlate = new THREE.Mesh(capPlateGeom, metalHousingMat);
        capPlate.position.y = 0.36;
        g.add(capPlate);

        const plungerGeom = track(new THREE.CylinderGeometry(0.175, 0.175, 0.16, 18));
        const plunger = new THREE.Mesh(plungerGeom, blackPlasticMat);
        plunger.position.y = 0.45;
        plunger.castShadow = true;
        g.add(plunger);
        btnPlungers[comp.ref as 'BTN_CLK' | 'BTN_RST'] = plunger;

        boardRoot.add(g);
        addComponentProxy(comp, 0.62, true);
        continue;
      }

      // G) Interactive Bourns 3362P Blue Trimmer (RV1)
      if (comp.kind === 'pot3') {
        const g = new THREE.Group();
        g.position.set(toWorldX(comp.x + 2.54), HALF_T, toWorldZ(comp.y - 0.3));

        const bodyGeom = track(new THREE.BoxGeometry(0.76, 0.48, 0.62));
        const body = new THREE.Mesh(bodyGeom, blueTrimmerMat);
        body.position.y = 0.25;
        body.castShadow = true;
        g.add(body);

        const rotorGroup = new THREE.Group();
        rotorGroup.position.set(0, 0.495, 0);
        const rotorDiscGeom = track(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 18));
        const rotorDisc = new THREE.Mesh(rotorDiscGeom, whiteHousingMat);
        rotorGroup.add(rotorDisc);

        const slotBarGeom = track(new THREE.BoxGeometry(0.06, 0.05, 0.28));
        const slotBar = new THREE.Mesh(slotBarGeom, darkFaceMat);
        rotorGroup.add(slotBar);
        const crossBarGeom = track(new THREE.BoxGeometry(0.24, 0.05, 0.05));
        const crossBar = new THREE.Mesh(crossBarGeom, darkFaceMat);
        rotorGroup.add(crossBar);

        g.add(rotorGroup);
        rv1Rotor = rotorGroup;

        boardRoot.add(g);
        addComponentProxy(comp, 0.6, true);
        continue;
      }

      // H) PJ-002A Horizontal Barrel Jack (J1)
      if (comp.kind === 'barrel') {
        const g = new THREE.Group();
        g.position.set(toWorldX(comp.x - 8.5), HALF_T, toWorldZ(comp.y));

        const mainBoxGeom = track(new THREE.BoxGeometry(1.45, 0.96, 0.9));
        const mainBox = new THREE.Mesh(mainBoxGeom, blackPlasticMat);
        mainBox.position.set(0.1, 0.48, 0);
        mainBox.castShadow = true;
        g.add(mainBox);

        const collarGeom = track(new THREE.CylinderGeometry(0.38, 0.38, 0.32, 20));
        collarGeom.rotateZ(Math.PI / 2);
        const collar = new THREE.Mesh(collarGeom, blackPlasticMat);
        collar.position.set(-0.76, 0.5, 0);
        g.add(collar);

        const boreGeom = track(new THREE.CylinderGeometry(0.26, 0.26, 0.1, 16));
        boreGeom.rotateZ(Math.PI / 2);
        const bore = new THREE.Mesh(boreGeom, darkFaceMat);
        bore.position.set(-0.88, 0.5, 0);
        g.add(bore);

        const centerPinGeom = track(new THREE.CylinderGeometry(0.07, 0.07, 0.22, 12));
        centerPinGeom.rotateZ(Math.PI / 2);
        const centerPin = new THREE.Mesh(centerPinGeom, leadMat);
        centerPin.position.set(-0.8, 0.5, 0);
        g.add(centerPin);

        boardRoot.add(g);
        addComponentProxy(comp, 1.05);
        continue;
      }

      // I) Electrolytic Capacitors (C1, C3)
      if (comp.kind === 'cap_elec') {
        const g = new THREE.Group();
        g.position.set(toWorldX(comp.x + 1.27), HALF_T, toWorldZ(comp.y));

        const canGeom = track(new THREE.CylinderGeometry(0.26, 0.26, 0.92, 20));
        const can = new THREE.Mesh(canGeom, elecBlueMat);
        can.position.y = 0.5;
        can.castShadow = true;
        g.add(can);

        const ventGeom = track(new THREE.CylinderGeometry(0.21, 0.21, 0.025, 20));
        const vent = new THREE.Mesh(ventGeom, metalHousingMat);
        vent.position.y = 0.965;
        g.add(vent);

        boardRoot.add(g);
        addComponentProxy(comp, 1.0);
        continue;
      }

      // J) Ceramic Disc Capacitors & PPTC Polyfuse (C2, C4..C20, F1)
      if (comp.kind === 'cap_cer' || comp.kind === 'fuse') {
        const g = new THREE.Group();
        const span = comp.kind === 'fuse' ? 2.54 : 1.27;
        g.position.set(toWorldX(comp.x + span), HALF_T, toWorldZ(comp.y));

        const r = comp.kind === 'fuse' ? 0.34 : 0.22;
        const discGeom = track(new THREE.CylinderGeometry(r, r, 0.16, 18));
        discGeom.rotateX(Math.PI / 2);
        const disc = new THREE.Mesh(discGeom, cerBodyMat);
        disc.position.y = r + 0.12;
        disc.castShadow = true;
        g.add(disc);

        for (const lx of [-span * MM, span * MM]) {
          const leg = new THREE.Mesh(legVertGeom, leadMat);
          leg.position.set(lx, 0.1, 0);
          g.add(leg);
        }

        boardRoot.add(g);
        addComponentProxy(comp, 0.56);
        continue;
      }

      // K) Diodes (D3 horizontal DO-41, D1/D2 vertical DO-35 glass)
      if (comp.kind === 'diode_h' || comp.kind === 'diode_v') {
        const vert = comp.kind === 'diode_v';
        const g = new THREE.Group();
        const cx = vert ? toWorldX(comp.x) : toWorldX(comp.x + 3.81);
        const cz = vert ? toWorldZ(comp.y + 3.81) : toWorldZ(comp.y);
        g.position.set(cx, HALF_T, cz);
        if (vert) g.rotation.y = -Math.PI / 2;

        const spanWireGeom = track(new THREE.CylinderGeometry(0.022, 0.022, 0.762, 8));
        spanWireGeom.rotateZ(Math.PI / 2);
        g.add(
          (() => {
            const m = new THREE.Mesh(spanWireGeom, leadMat);
            m.position.y = 0.16;
            return m;
          })()
        );
        for (const lx of [-0.381, 0.381]) {
          const drop = new THREE.Mesh(legVertGeom, leadMat);
          drop.position.set(lx, 0.07, 0);
          g.add(drop);
        }

        const bodyGeom = track(new THREE.CylinderGeometry(0.11, 0.11, 0.44, 14));
        bodyGeom.rotateZ(Math.PI / 2);
        const body = new THREE.Mesh(bodyGeom, vert ? glassDiodeMat : blackPlasticMat);
        body.position.y = 0.16;
        body.castShadow = true;
        g.add(body);

        const cathodeBandGeom = track(new THREE.CylinderGeometry(0.114, 0.114, 0.07, 14));
        cathodeBandGeom.rotateZ(Math.PI / 2);
        const band = new THREE.Mesh(cathodeBandGeom, vert ? blackPlasticMat : metalHousingMat);
        band.position.set(-0.14, 0.16, 0);
        g.add(band);

        boardRoot.add(g);
        addComponentProxy(comp, 0.34);
      }
    }

    // ==================== 5. SPOTLIGHT WIREFRAME RETICLES ====================
    const spotlightGroup = new THREE.Group();
    boardRoot.add(spotlightGroup);
    const spotlightMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.25,
        depthWrite: false,
      })
    );
    const spotlightLineMat = track(new THREE.LineBasicMaterial({ color: 0xfbbf24 }));

    const syncSpotlights = () => {
      while (spotlightGroup.children.length > 0) {
        const child = spotlightGroup.children[0] as THREE.Mesh | THREE.LineSegments;
        if ('geometry' in child && child.geometry) {
          child.geometry.dispose();
        }
        spotlightGroup.remove(child);
      }
      const refs = new Set(propsRef.current.spotlightRefs ?? []);
      if (refs.size === 0) return;
      for (const comp of components) {
        if (!refs.has(comp.ref)) continue;
        const [minX, minY, maxX, maxY] = getLocalCourtyard(comp.kind);
        const pw = (maxX - minX + 2.0) * MM;
        const pd = (maxY - minY + 2.0) * MM;
        const cx = toWorldX(comp.x + (minX + maxX) / 2);
        const cz = toWorldZ(comp.y + (minY + maxY) / 2);
        const box = new THREE.BoxGeometry(pw, 0.55, pd);
        const fill = new THREE.Mesh(box, spotlightMat);
        fill.position.set(cx, HALF_T + 0.28, cz);
        const edges = new THREE.EdgesGeometry(box);
        const wire = new THREE.LineSegments(edges, spotlightLineMat);
        wire.position.copy(fill.position);
        spotlightGroup.add(fill, wire);
      }
    };

    // ==================== 5B. 3D NET CONTINUITY OVERLAY & HOVER RETICLE ====================
    const continuityGroup = new THREE.Group();
    boardRoot.add(continuityGroup);

    const contFcuMat = track(
      new THREE.MeshBasicMaterial({ color: 0x22d3ee, toneMapped: false })
    );
    const contBcuMat = track(
      new THREE.MeshBasicMaterial({ color: 0x60a5fa, toneMapped: false })
    );
    const contViaMat = track(
      new THREE.MeshBasicMaterial({ color: 0x67e8f9, toneMapped: false })
    );
    const contPadMat = track(
      new THREE.MeshBasicMaterial({ color: 0x22d3ee, side: THREE.DoubleSide, toneMapped: false })
    );
    const contSourceMat = track(
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide, toneMapped: false })
    );
    const contHaloMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      })
    );
    const contSourceHaloMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      })
    );

    // Shared reusable geometries for continuity beacons & hover reticle
    const contRingGeom = track(new THREE.RingGeometry(0.085, 0.145, 20));
    contRingGeom.rotateX(-Math.PI / 2);
    const contHaloGeom = track(new THREE.RingGeometry(0.145, 0.22, 20));
    contHaloGeom.rotateX(-Math.PI / 2);
    const contPinBarrelGeom = track(new THREE.CylinderGeometry(0.042, 0.042, BOARD_THICKNESS + 0.18, 12));
    const contFilletGlowGeom = track(new THREE.ConeGeometry(0.095, 0.11, 14));
    contFilletGlowGeom.rotateX(Math.PI); // apex pointing downward (-Y) along clipped lead
    const contViaBarrelGeom = track(new THREE.CylinderGeometry(0.045, 0.045, BOARD_THICKNESS + 0.055, 12));
    const contViaRingGeom = track(new THREE.RingGeometry(0.045, 0.095, 16));
    contViaRingGeom.rotateX(-Math.PI / 2);
    const contTraceCapGeom = track(new THREE.CylinderGeometry(0.5, 0.5, 1, 10));

    // Dynamic hover pad reticle (snaps to hovered pad/via in continuity mode)
    const hoverReticleGroup = new THREE.Group();
    hoverReticleGroup.visible = false;
    const hoverReticleMat = track(
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide, toneMapped: false })
    );
    const hoverTopRing = new THREE.Mesh(contRingGeom, hoverReticleMat);
    hoverTopRing.position.y = HALF_T + 0.026;
    const hoverBotRing = new THREE.Mesh(contRingGeom, hoverReticleMat);
    hoverBotRing.position.y = -(HALF_T + 0.026);
    const hoverShaft = new THREE.Mesh(contPinBarrelGeom, hoverReticleMat);
    hoverShaft.scale.set(0.55, 1, 0.55);
    hoverReticleGroup.add(hoverTopRing, hoverBotRing, hoverShaft);
    boardRoot.add(hoverReticleGroup);

    let lastSyncedTracedKey = '';
    const clearContinuityOverlay = () => {
      while (continuityGroup.children.length > 0) {
        const child = continuityGroup.children[0];
        continuityGroup.remove(child);
        if (child instanceof THREE.InstancedMesh) {
          child.dispose();
        }
      }
    };

    const syncContinuityOverlay = () => {
      const tn = propsRef.current.tracedNet;
      const key = tn ? `${tn.netName}::${tn.sourcePin ?? ''}` : '';
      if (key === lastSyncedTracedKey) return;
      lastSyncedTracedKey = key;

      clearContinuityOverlay();
      if (!tn || !tn.netName) return;

      const targetNet = tn.netName;

      // 1. Highlighted B.Cu trace ribbons (raised proud of bottom solder mask)
      const bcuSegs = traceSegs.filter((s) => s.netName === targetNet && s.layer === 'B.Cu');

      const addTraceInstanced = (segs: typeof traceSegs, mat: THREE.Material, yPos: number) => {
        if (segs.length === 0) return;
        const barMesh = new THREE.InstancedMesh(unitBoxGeom, mat, segs.length);
        const capMesh = new THREE.InstancedMesh(contTraceCapGeom, mat, segs.length * 2);
        for (let i = 0; i < segs.length; i++) {
          const seg = segs[i];
          const x1 = toWorldX(seg.x1);
          const z1 = toWorldZ(seg.y1);
          const x2 = toWorldX(seg.x2);
          const z2 = toWorldZ(seg.y2);
          const dx = x2 - x1;
          const dz = z2 - z1;
          const len = Math.max(0.006, Math.hypot(dx, dz));
          const w = Math.max(0.068, seg.width * MM * 1.45);

          _dummy.position.set((x1 + x2) / 2, yPos, (z1 + z2) / 2);
          _dummy.rotation.set(0, -Math.atan2(dz, dx), 0);
          _dummy.scale.set(len, 0.016, w);
          _dummy.updateMatrix();
          barMesh.setMatrixAt(i, _dummy.matrix);

          _dummy.rotation.set(0, 0, 0);
          _dummy.scale.set(w, 0.016, w);
          _dummy.position.set(x1, yPos, z1);
          _dummy.updateMatrix();
          capMesh.setMatrixAt(i * 2, _dummy.matrix);
          _dummy.position.set(x2, yPos, z2);
          _dummy.updateMatrix();
          capMesh.setMatrixAt(i * 2 + 1, _dummy.matrix);
        }
        barMesh.instanceMatrix.needsUpdate = true;
        capMesh.instanceMatrix.needsUpdate = true;
        continuityGroup.add(barMesh, capMesh);
      };

      addTraceInstanced(bcuSegs, contBcuMat, -(HALF_T + 0.015));

      // 2. Highlighted 3D Top Wire Jumpers (JMPx) on the traced net
      const netJumpers = jumpers.filter((j) => j.netName === targetNet);
      if (netJumpers.length > 0) {
        const jmpSpanInst = new THREE.InstancedMesh(jumperSpanGeom, contFcuMat, netJumpers.length);
        const jmpBarrelInst = new THREE.InstancedMesh(contViaBarrelGeom, contViaMat, netJumpers.length * 2);
        const jmpBotRingInst = new THREE.InstancedMesh(contViaRingGeom, contViaMat, netJumpers.length * 2);
        const jmpFilletInst = new THREE.InstancedMesh(contFilletGlowGeom, contViaMat, netJumpers.length * 2);
        netJumpers.forEach((j, idx) => {
          const x1 = toWorldX(j.x1);
          const z1 = toWorldZ(j.y1);
          const x2 = toWorldX(j.x2);
          const z2 = toWorldZ(j.y2);
          const dx = x2 - x1;
          const dz = z2 - z1;
          const len = Math.max(0.02, Math.hypot(dx, dz));
          _dummy.position.set((x1 + x2) / 2, HALF_T + 0.095, (z1 + z2) / 2);
          _dummy.rotation.set(0, -Math.atan2(dz, dx), 0);
          _dummy.scale.set(len, 0.072, 0.072);
          _dummy.updateMatrix();
          jmpSpanInst.setMatrixAt(idx, _dummy.matrix);

          const endPts: Array<[number, number]> = [
            [x1, z1],
            [x2, z2],
          ];
          endPts.forEach(([ex, ez], eIdx) => {
            const outIdx = idx * 2 + eIdx;
            _dummy.rotation.set(0, 0, 0);
            _dummy.scale.set(1, 1, 1);
            _dummy.position.set(ex, 0.02, ez);
            _dummy.updateMatrix();
            jmpBarrelInst.setMatrixAt(outIdx, _dummy.matrix);

            _dummy.position.set(ex, -(HALF_T + 0.022), ez);
            _dummy.scale.set(1.3, 1, 1.3);
            _dummy.updateMatrix();
            jmpBotRingInst.setMatrixAt(outIdx, _dummy.matrix);

            _dummy.position.set(ex, -(HALF_T + 0.052), ez);
            _dummy.scale.set(1.05, 1.05, 1.05);
            _dummy.updateMatrix();
            jmpFilletInst.setMatrixAt(outIdx, _dummy.matrix);
          });
        });
        jmpSpanInst.instanceMatrix.needsUpdate = true;
        jmpBarrelInst.instanceMatrix.needsUpdate = true;
        jmpBotRingInst.instanceMatrix.needsUpdate = true;
        jmpFilletInst.instanceMatrix.needsUpdate = true;
        continuityGroup.add(jmpSpanInst, jmpBarrelInst, jmpBotRingInst, jmpFilletInst);
      }

      // 3. Connected THT pads (top & bottom glowing rings, through-board pin barrels, back solder cones)
      const netPads = pinPads.filter((p) => p.net === targetNet);
      if (netPads.length > 0) {
        const normalPads = netPads.filter((p) => `${p.ref}:${p.pin}` !== tn.sourcePin);
        const sourcePads = netPads.filter((p) => `${p.ref}:${p.pin}` === tn.sourcePin);

        const addPadBeacons = (
          list: typeof netPads,
          ringMat: THREE.Material,
          haloMat: THREE.Material,
          scaleMul: number
        ) => {
          if (list.length === 0) return;
          const topRings = new THREE.InstancedMesh(contRingGeom, ringMat, list.length);
          const botRings = new THREE.InstancedMesh(contRingGeom, ringMat, list.length);
          const topHalos = new THREE.InstancedMesh(contHaloGeom, haloMat, list.length);
          const botHalos = new THREE.InstancedMesh(contHaloGeom, haloMat, list.length);
          const barrels = new THREE.InstancedMesh(contPinBarrelGeom, ringMat, list.length);
          const fillets = new THREE.InstancedMesh(contFilletGlowGeom, ringMat, list.length);

          list.forEach((p, idx) => {
            const wx = toWorldX(p.x);
            const wz = toWorldZ(p.y);
            const rScale = Math.max(0.85, (p.size / 1.55) * scaleMul);

            _dummy.rotation.set(0, 0, 0);
            _dummy.scale.set(rScale, 1, rScale);
            _dummy.position.set(wx, HALF_T + 0.022, wz);
            _dummy.updateMatrix();
            topRings.setMatrixAt(idx, _dummy.matrix);
            topHalos.setMatrixAt(idx, _dummy.matrix);

            _dummy.position.set(wx, -(HALF_T + 0.022), wz);
            _dummy.updateMatrix();
            botRings.setMatrixAt(idx, _dummy.matrix);
            botHalos.setMatrixAt(idx, _dummy.matrix);

            _dummy.scale.set(scaleMul, 1, scaleMul);
            _dummy.position.set(wx, -0.02, wz);
            _dummy.updateMatrix();
            barrels.setMatrixAt(idx, _dummy.matrix);

            _dummy.position.set(wx, -(HALF_T + 0.052), wz);
            _dummy.updateMatrix();
            fillets.setMatrixAt(idx, _dummy.matrix);
          });

          topRings.instanceMatrix.needsUpdate = true;
          botRings.instanceMatrix.needsUpdate = true;
          topHalos.instanceMatrix.needsUpdate = true;
          botHalos.instanceMatrix.needsUpdate = true;
          barrels.instanceMatrix.needsUpdate = true;
          fillets.instanceMatrix.needsUpdate = true;
          continuityGroup.add(topRings, botRings, topHalos, botHalos, barrels, fillets);
        };

        addPadBeacons(normalPads, contPadMat, contHaloMat, 1.0);
        addPadBeacons(sourcePads, contSourceMat, contSourceHaloMat, 1.24);
      }

      // 4. For GND, subtly frame the bottom continuous B.Cu GND copper pour border
      if (targetNet === 'GND') {
        const insetW = BOARD_W - 0.3;
        const insetH = BOARD_H - 0.3;
        const borderMesh = new THREE.InstancedMesh(unitBoxGeom, contBcuMat, 4);
        const yBot = -(HALF_T + 0.013);
        const edgeW = 0.04;
        const edges: Array<[number, number, number, number]> = [
          [0, -insetH / 2, insetW, edgeW],
          [0, insetH / 2, insetW, edgeW],
          [-insetW / 2, 0, edgeW, insetH],
          [insetW / 2, 0, edgeW, insetH],
        ];
        edges.forEach(([ex, ez, sx, sz], idx) => {
          _dummy.rotation.set(0, 0, 0);
          _dummy.position.set(ex, yBot, ez);
          _dummy.scale.set(sx, 0.012, sz);
          _dummy.updateMatrix();
          borderMesh.setMatrixAt(idx, _dummy.matrix);
        });
        borderMesh.instanceMatrix.needsUpdate = true;
        continuityGroup.add(borderMesh);
      }
    };

    // ==================== 6. LIVE STATE & TRACE SYNCHRONIZATION ====================
    const updateMaterialsAndTraces = () => {
      const { state: st, signals: sig, showTraces: trOn, tracedNet: tn } = propsRef.current;

      // Update live 3D B.Cu copper traces (1-layer bottom-only)
      for (let i = 0; i < traceSegs.length; i++) {
        const seg = traceSegs[i];
        if (tn && tn.netName) {
          if (seg.netName === tn.netName) {
            _color.setHex(0x60a5fa);
          } else {
            _color.setHex(0x142618);
          }
        } else if (!trOn) {
          _color.setHex(0x26522e);
        } else {
          const s = getNetSignal(seg.netName, st, sig);
          if (s === 'HIGH') _color.setHex(0xdc2626);
          else if (s === 'LOW') _color.setHex(0x2563eb);
          else if (s === 'CLK') _color.setHex(0xfacc15);
          else _color.setHex(0x475569);
        }
        traceInstanced.setColorAt(i, _color);
        traceJointInstanced.setColorAt(i * 2, _color);
        traceJointInstanced.setColorAt(i * 2 + 1, _color);
      }
      if (traceInstanced.instanceColor) traceInstanced.instanceColor.needsUpdate = true;
      if (traceJointInstanced.instanceColor) traceJointInstanced.instanceColor.needsUpdate = true;

      // Update live 3D Top Wire Jumpers (JMP1..JMPN)
      if (jumpers.length > 0) {
        for (let i = 0; i < jumpers.length; i++) {
          const jmp = jumpers[i];
          if (tn && tn.netName) {
            _color.setHex(jmp.netName === tn.netName ? 0x22d3ee : 0x334155);
          } else if (!trOn) {
            _color.setHex(0xcbd5e1);
          } else {
            const s = getNetSignal(jmp.netName, st, sig);
            if (s === 'HIGH') _color.setHex(0xef4444);
            else if (s === 'LOW') _color.setHex(0x3b82f6);
            else if (s === 'CLK') _color.setHex(0xfacc15);
            else _color.setHex(0x94a3b8);
          }
          jumperSpanInstanced.setColorAt(i, _color);
        }
        if (jumperSpanInstanced.instanceColor) jumperSpanInstanced.instanceColor.needsUpdate = true;
      }
      syncContinuityOverlay();

      // Update 7-Segment displays DS1, DS2, DS3 (pure vivid red/green when ON, deep charcoal when OFF)
      const isRed = st.displayColor === 'red';
      const onColorHex = isRed ? 0xff3b3b : 0x22ff77;
      const onEmissiveHex = isRed ? 0xff1111 : 0x0ce85a;
      const offHex = 0x1a1e26;
      const activeGlowMat = isRed ? seg7GlowMatRed : seg7GlowMatGreen;
      const segMap: Array<{ key: 'DS1' | 'DS2' | 'DS3'; arr: boolean[] }> = [
        { key: 'DS1', arr: sig.hSegs },
        { key: 'DS2', arr: sig.tSegs },
        { key: 'DS3', arr: sig.uSegs },
      ];
      for (const { key, arr } of segMap) {
        const mats = seg7Materials[key];
        const glows = seg7GlowMeshes[key];
        mats.forEach((m, idx) => {
          const lit = st.powerOn && arr[idx];
          m.color.setHex(lit ? onColorHex : offHex);
          m.emissive.setHex(lit ? onEmissiveHex : 0x000000);
          m.emissiveIntensity = lit ? 1.15 : 0;
          m.roughness = lit ? 0.25 : 0.85;
          const gm = glows[idx];
          if (gm) {
            gm.visible = lit;
            gm.material = activeGlowMat;
          }
        });
      }

      // Update Status LEDs
      const ledStateMap: Array<{ key: 'LED1' | 'LED2' | 'LED3' | 'LED4'; lit: boolean; onColor: number; offColor: number }> = [
        { key: 'LED1', lit: sig.ledPwr, onColor: 0x22e564, offColor: 0x123820 },
        { key: 'LED2', lit: sig.ledMode, onColor: 0xfacc15, offColor: 0x4b3d0f },
        { key: 'LED3', lit: sig.ledClk, onColor: 0x3b82f6, offColor: 0x152754 },
        { key: 'LED4', lit: sig.ledDir, onColor: 0xff2828, offColor: 0x4d1414 },
      ];
      for (const { key, lit, onColor, offColor } of ledStateMap) {
        const mat = ledMaterials[key];
        if (!mat) continue;
        mat.color.setHex(lit ? onColor : offColor);
        mat.emissive.setHex(lit ? onColor : 0x000000);
        mat.emissiveIntensity = lit ? 1.05 : 0;
      }

      // Sync Slide Switches SW1, SW2, SW3 nubs
      if (switchNubs.SW1) switchNubs.SW1.position.x = st.powerOn ? 0.14 : -0.14;
      if (switchNubs.SW2) switchNubs.SW2.position.x = st.modeAuto ? 0.14 : -0.14;
      if (switchNubs.SW3) switchNubs.SW3.position.x = st.dirUp ? 0.14 : -0.14;

      // Sync Push Buttons
      if (btnPlungers.BTN_CLK) btnPlungers.BTN_CLK.position.y = st.btnClkPressed ? 0.39 : 0.45;
      if (btnPlungers.BTN_RST) btnPlungers.BTN_RST.position.y = st.btnRstPressed ? 0.39 : 0.45;

      // Sync Trimmer Potentiometer RV1 rotation
      if (rv1Rotor) {
        const deg = -135 + ((st.freqHz - 0.5) / 9.5) * 270;
        rv1Rotor.rotation.y = -THREE.MathUtils.degToRad(deg);
      }

      syncSpotlights();
    };
    updateMaterialsAndTraces();

    // ==================== 7. ON-DEMAND RENDER LOOP & CAMERA PRESET DAMPING ====================
    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let activeSpin = false;
    let camTransition: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = window.requestAnimationFrame((now) => {
        if (disposed) return;
        renderDirty = false;
        const delta = Math.min(0.1, (now - lastTime) / 1000);
        lastTime = now;

        let needsMore = false;

        if (camTransition) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, camTransition.pos.x, 7, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, camTransition.pos.y, 7, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, camTransition.pos.z, 7, delta);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, camTransition.target.x, 7, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, camTransition.target.y, 7, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, camTransition.target.z, 7, delta);

          const dist =
            camera.position.distanceTo(camTransition.pos) +
            controls.target.distanceTo(camTransition.target);
          if (dist < 0.04) {
            camera.position.copy(camTransition.pos);
            controls.target.copy(camTransition.target);
            camTransition = null;
          } else {
            needsMore = true;
          }
        }

        if (activeSpin && !isSoftwareGl) {
          controls.autoRotate = true;
          controls.autoRotateSpeed = 1.6;
          needsMore = true;
        } else {
          controls.autoRotate = false;
        }

        const ctrlMoved = controls.update();
        if (ctrlMoved && controls.enableDamping) {
          needsMore = true;
        }

        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty || needsMore) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    const handleControlStart = () => {
      // Cancel automated transitions or auto-spin immediately when user interacts
      camTransition = null;
      if (activeSpin) {
        activeSpin = false;
        setAutoSpin(false);
      }
    };
    const handleControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', handleControlStart);
    controls.addEventListener('change', handleControlChange);

    // ==================== 8. INTERACTIVE 3D RAYCASTING (HOVER PROBE & CLICKS) ====================
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const mouse = new THREE.Vector2();
    let pointerDownPos: { x: number; y: number } | null = null;
    let activePressBtn: 'BTN_CLK' | 'BTN_RST' | null = null;
    let lastHoverTs = 0;

    const updateMouseFromEvent = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    };

    const pickAtPointer = (e: PointerEvent) => {
      updateMouseFromEvent(e);
      raycaster.setFromCamera(mouse, camera);
      return raycaster.intersectObjects(hitProxies, false);
    };

    const pickBoardFaceAtPointer = (e: PointerEvent) => {
      updateMouseFromEvent(e);
      raycaster.setFromCamera(mouse, camera);
      return raycaster.intersectObjects(boardFaceProxies, false);
    };

    const setHoverReticlePos = (mmX: number | null, mmY: number | null) => {
      if (mmX === null || mmY === null) {
        if (hoverReticleGroup.visible) {
          hoverReticleGroup.visible = false;
          requestRender();
        }
        return;
      }
      const wx = toWorldX(mmX);
      const wz = toWorldZ(mmY);
      if (
        !hoverReticleGroup.visible ||
        Math.abs(hoverReticleGroup.position.x - wx) > 0.001 ||
        Math.abs(hoverReticleGroup.position.z - wz) > 0.001
      ) {
        hoverReticleGroup.position.set(wx, 0, wz);
        hoverReticleGroup.visible = true;
        requestRender();
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverTs < 36) return; // throttle hover raycasts
      lastHoverTs = now;

      // Dedicated Continuity Mode: surgical pin / pad / via / trace picking on BOTH front & back faces
      if (propsRef.current.continuityMode) {
        const faceHits = pickBoardFaceAtPointer(e);
        if (faceHits.length === 0) {
          setHoverReticlePos(null, null);
          renderer.domElement.style.cursor = 'grab';
          propsRef.current.onProbeChange(null);
          return;
        }
        const faceHit = faceHits[0];
        const isBack = Boolean((faceHit.object.userData as { isBackBoard?: boolean }).isBackBoard);
        const hitMmX = faceHit.point.x / MM + BOARD_W_MM / 2;
        const hitMmY = faceHit.point.z / MM + BOARD_H_MM / 2;
        const feat = pickNearestNetFeature(
          hitMmX,
          hitMmY,
          pinPads,
          routeGeom.vias,
          routeGeom.segments,
          isBack ? 'B.Cu' : 'F.Cu',
          routeGeom.jumpers
        );

        if (feat) {
          renderer.domElement.style.cursor = 'crosshair';
          if (feat.pad) {
            setHoverReticlePos(feat.pad.x, feat.pad.y);
            const sig = feat.netName
              ? getNetSignal(feat.netName, propsRef.current.state, propsRef.current.signals)
              : 'OFF';
            propsRef.current.onProbeChange({
              net: `${feat.pad.ref}:${feat.pad.pin} (${feat.netName || 'NC'})`,
              signal: sig,
              detail: feat.netName
                ? `Click to trace net · ${getNetDetail(feat.netName, propsRef.current.state)}`
                : 'Unconnected (NC) pin · Click to verify open circuit',
            });
          } else if (feat.jumper) {
            const j = feat.jumper;
            const d1 = Math.hypot(j.x1 - hitMmX, j.y1 - hitMmY);
            const d2 = Math.hypot(j.x2 - hitMmX, j.y2 - hitMmY);
            setHoverReticlePos(d1 <= d2 ? j.x1 : j.x2, d1 <= d2 ? j.y1 : j.y2);
            propsRef.current.onProbeChange({
              net: `${j.id} · ${feat.netName} (Top Wire Jumper)`,
              signal: getNetSignal(feat.netName, propsRef.current.state, propsRef.current.signals),
              detail: `Click to trace net · 22AWG insulated wire bridge · ${getNetDetail(feat.netName, propsRef.current.state)}`,
            });
          } else {
            setHoverReticlePos(null, null);
            propsRef.current.onProbeChange({
              net: `${feat.netName} (B.Cu)`,
              signal: getNetSignal(feat.netName, propsRef.current.state, propsRef.current.signals),
              detail: `Click to trace net · ${getNetDetail(feat.netName, propsRef.current.state)}`,
            });
          }
        } else {
          setHoverReticlePos(null, null);
          renderer.domElement.style.cursor = 'crosshair';
          propsRef.current.onProbeChange({
            net: isBack ? 'B.Cu (Continuity Probe)' : 'Top Component & Jumper Side',
            signal: propsRef.current.state.powerOn ? 'LOW' : 'OFF',
            detail: `Hover any IC pin, B.Cu pad, jumper, or trace to probe · X=${hitMmX.toFixed(1)}mm, Y=${hitMmY.toFixed(1)}mm`,
          });
        }
        return;
      }

      const hits = pickAtPointer(e);
      if (hits.length === 0) {
        setHoverReticlePos(null, null);
        renderer.domElement.style.cursor = 'grab';
        propsRef.current.onProbeChange(null);
        return;
      }

      const first = hits[0];
      const data = first.object.userData as {
        comp?: PlacedComponent;
        isInteractive?: boolean;
        isBackBoard?: boolean;
      };

      if (data.comp) {
        setHoverReticlePos(null, null);
        renderer.domElement.style.cursor = data.isInteractive ? 'pointer' : 'crosshair';
        propsRef.current.onProbeChange(
          getComponentDetail(data.comp, propsRef.current.state, propsRef.current.signals)
        );
      } else if (data.isBackBoard) {
        // Convert world hit point back to PCB mm coordinates to find nearest B.Cu trace, jumper pad, or solder fillet
        const hitMmX = first.point.x / MM + BOARD_W_MM / 2;
        const hitMmY = first.point.z / MM + BOARD_H_MM / 2;
        const feat = pickNearestNetFeature(hitMmX, hitMmY, pinPads, routeGeom.vias, routeGeom.segments, 'B.Cu', routeGeom.jumpers);

        if (feat?.jumper) {
          const j = feat.jumper;
          const d1 = Math.hypot(j.x1 - hitMmX, j.y1 - hitMmY);
          const d2 = Math.hypot(j.x2 - hitMmX, j.y2 - hitMmY);
          setHoverReticlePos(d1 <= d2 ? j.x1 : j.x2, d1 <= d2 ? j.y1 : j.y2);
          renderer.domElement.style.cursor = 'pointer';
          propsRef.current.onProbeChange({
            net: `${j.id} · ${feat.netName} (Jumper Pad)`,
            signal: getNetSignal(feat.netName, propsRef.current.state, propsRef.current.signals),
            detail: `Click to trace · 1.60mm non-PTH jumper solder pad · ${getNetDetail(feat.netName, propsRef.current.state)}`,
          });
          return;
        }

        if (feat?.pad) {
          setHoverReticlePos(feat.pad.x, feat.pad.y);
          renderer.domElement.style.cursor = 'pointer';
          const sig = getNetSignal(feat.pad.net || 'GND', propsRef.current.state, propsRef.current.signals);
          propsRef.current.onProbeChange({
            net: `${feat.pad.ref}:${feat.pad.pin} (${feat.pad.net || 'NC'})`,
            signal: sig,
            detail: `Click to trace · Back solder fillet · ${getNetDetail(feat.pad.net || 'GND', propsRef.current.state)}`,
          });
          return;
        }

        if (feat?.kind === 'trace') {
          setHoverReticlePos(null, null);
          renderer.domElement.style.cursor = 'pointer';
          propsRef.current.onProbeChange({
            net: `${feat.netName} (B.Cu)`,
            signal: getNetSignal(feat.netName, propsRef.current.state, propsRef.current.signals),
            detail: `Click to trace · ${getNetDetail(feat.netName, propsRef.current.state)}`,
          });
          return;
        }

        setHoverReticlePos(null, null);
        renderer.domElement.style.cursor = 'grab';
        propsRef.current.onProbeChange({
          net: 'B.Cu (Bottom Solder Side)',
          signal: propsRef.current.state.powerOn ? 'LOW' : 'OFF',
          detail: `GND copper pour & B.Cu routing (>=0.60mm) at X=${hitMmX.toFixed(1)}mm, Y=${hitMmY.toFixed(1)}mm`,
        });
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      pointerDownPos = { x: e.clientX, y: e.clientY };
      if (propsRef.current.continuityMode) return;
      const hits = pickAtPointer(e);
      if (hits.length > 0) {
        const comp = hits[0].object.userData.comp as PlacedComponent | undefined;
        if (comp && (comp.ref === 'BTN_CLK' || comp.ref === 'BTN_RST')) {
          activePressBtn = comp.ref;
          if (comp.ref === 'BTN_CLK') propsRef.current.onManualStepPress();
          else propsRef.current.onResetPress();
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (activePressBtn) {
        if (activePressBtn === 'BTN_CLK') propsRef.current.onManualStepRelease();
        else propsRef.current.onResetRelease();
        activePressBtn = null;
      }
      if (!pointerDownPos || e.button !== 0) return;
      const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      pointerDownPos = null;
      if (moved > 5) return; // orbit drag, not a click

      // Continuity Mode click: trace any clicked pad, via, or trace on Front or Back
      if (propsRef.current.continuityMode) {
        const faceHits = pickBoardFaceAtPointer(e);
        if (faceHits.length === 0) {
          propsRef.current.onSelectContinuityNet?.(null);
          return;
        }
        const faceHit = faceHits[0];
        const isBack = Boolean((faceHit.object.userData as { isBackBoard?: boolean }).isBackBoard);
        const hitMmX = faceHit.point.x / MM + BOARD_W_MM / 2;
        const hitMmY = faceHit.point.z / MM + BOARD_H_MM / 2;
        const feat = pickNearestNetFeature(
          hitMmX,
          hitMmY,
          pinPads,
          routeGeom.vias,
          routeGeom.segments,
          isBack ? 'B.Cu' : 'F.Cu',
          routeGeom.jumpers
        );
        if (feat) {
          if (feat.netName) {
            propsRef.current.onSelectContinuityNet?.(feat.netName, feat.sourcePin);
          } else if (feat.kind === 'pad') {
            propsRef.current.onSelectContinuityNet?.('__NC__', feat.sourcePin);
          }
        } else {
          propsRef.current.onSelectContinuityNet?.(null);
        }
        return;
      }

      const hits = pickAtPointer(e);
      if (hits.length === 0) {
        if (propsRef.current.tracedNet) {
          propsRef.current.onSelectContinuityNet?.(null);
        }
        return;
      }

      const first = hits[0];
      const data = first.object.userData as {
        comp?: PlacedComponent;
        isBackBoard?: boolean;
      };

      if (data.comp) {
        const comp = data.comp;
        if (comp.ref === 'SW1') {
          propsRef.current.onTogglePower();
          return;
        }
        if (comp.ref === 'SW2') {
          propsRef.current.onToggleMode();
          return;
        }
        if (comp.ref === 'SW3') {
          propsRef.current.onToggleDir();
          return;
        }
        if (comp.ref === 'RV1') {
          const presets = [0.5, 1.0, 2.0, 5.0, 10.0];
          const next = presets.find((p) => p > propsRef.current.state.freqHz + 0.15) ?? presets[0];
          propsRef.current.onChangeFreq(next);
          return;
        }
        if (comp.ref === 'BTN_CLK' || comp.ref === 'BTN_RST') return;

        // Clicking a non-interactive IC/part pin in normal 3D view also traces the clicked pin if close to a pad!
        const faceHits = pickBoardFaceAtPointer(e);
        if (faceHits.length > 0) {
          const hitMmX = faceHits[0].point.x / MM + BOARD_W_MM / 2;
          const hitMmY = faceHits[0].point.z / MM + BOARD_H_MM / 2;
          const feat = pickNearestNetFeature(hitMmX, hitMmY, pinPads, routeGeom.vias, routeGeom.segments, 'F.Cu', routeGeom.jumpers);
          if (feat?.netName) {
            propsRef.current.onSelectContinuityNet?.(feat.netName, feat.sourcePin);
            return;
          }
        }
        return;
      }

      if (data.isBackBoard) {
        const hitMmX = first.point.x / MM + BOARD_W_MM / 2;
        const hitMmY = first.point.z / MM + BOARD_H_MM / 2;
        const feat = pickNearestNetFeature(hitMmX, hitMmY, pinPads, routeGeom.vias, routeGeom.segments, 'B.Cu', routeGeom.jumpers);
        if (feat?.netName) {
          propsRef.current.onSelectContinuityNet?.(feat.netName, feat.sourcePin);
        } else if (feat?.kind === 'pad') {
          propsRef.current.onSelectContinuityNet?.('__NC__', feat.sourcePin);
        } else if (propsRef.current.tracedNet) {
          propsRef.current.onSelectContinuityNet?.(null);
        }
      }
    };

    const onPointerLeave = () => {
      setHoverReticlePos(null, null);
      propsRef.current.onProbeChange(null);
      if (activePressBtn) {
        if (activePressBtn === 'BTN_CLK') propsRef.current.onManualStepRelease();
        else propsRef.current.onResetRelease();
        activePressBtn = null;
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      setWebglError('WebGL context lost. Switch to 2D Photo or reload to restore 3D.');
    };
    const onContextRestored = () => {
      setWebglError(null);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // ResizeObserver for crisp responsive viewport
    const ro = new ResizeObserver(() => {
      if (disposed) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    ro.observe(container);

    // Pre-compile shaders on hardware GPUs
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    sceneHandlesRef.current = {
      requestRender,
      setPreset: (preset: CameraPreset) => {
        setActivePreset(preset);
        if (preset === 'front') {
          camTransition = { pos: new THREE.Vector3(0, 19.5, 2.6), target: new THREE.Vector3(0, 0, 0) };
        } else if (preset === 'back') {
          // Smoothly orbit underneath to inspect back soldering points, clipped leads, vias & B.Cu routing
          camTransition = { pos: new THREE.Vector3(0, -18.5, -3.2), target: new THREE.Vector3(0, 0, 0) };
        } else if (preset === 'edge') {
          camTransition = { pos: new THREE.Vector3(14.5, 2.4, 12.2), target: new THREE.Vector3(0, 0, 0) };
        } else {
          camTransition = { pos: new THREE.Vector3(10.8, 12.6, 12.8), target: new THREE.Vector3(0, 0, 0) };
        }
        requestRender();
      },
      setAutoSpin: (enabled: boolean) => {
        activeSpin = enabled && !isSoftwareGl;
        setAutoSpin(activeSpin);
        if (activeSpin) camTransition = null;
        requestRender();
      },
      updateMaterialsAndTraces: () => {
        updateMaterialsAndTraces();
        requestRender();
      },
      updateBoardTextures: (showLbl: boolean) => {
        const nextTop = createPcbMaskTexture('top', components, routeGeom.segments, routeGeom.jumpers, showLbl, maxAniso, maskTexWidth);
        const nextBot = createPcbMaskTexture('bottom', components, routeGeom.segments, routeGeom.jumpers, showLbl, maxAniso, maskTexWidth);
        topMaskMat.map = nextTop;
        topMaskMat.needsUpdate = true;
        botMaskMat.map = nextBot;
        botMaskMat.needsUpdate = true;
        topMaskTex.dispose();
        botMaskTex.dispose();
        topMaskTex = nextTop;
        botMaskTex = nextBot;
        disposables.push(nextTop, nextBot);
        requestRender();
      },
      updateBackdrop: (bgMode: StageBackdrop) => {
        const cols = getBackdropColors(bgMode);
        (scene.background as THREE.Color).setHex(cols.bg);
        requestRender();
      },
    };

    requestRender();

    return () => {
      disposed = true;
      sceneHandlesRef.current = null;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      ro.disconnect();
      controls.removeEventListener('start', handleControlStart);
      controls.removeEventListener('change', handleControlChange);
      controls.dispose();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      while (spotlightGroup.children.length > 0) {
        const child = spotlightGroup.children[0] as THREE.Mesh | THREE.LineSegments;
        if ('geometry' in child && child.geometry) {
          child.geometry.dispose();
        }
        spotlightGroup.remove(child);
      }
      clearContinuityOverlay();
      for (const res of disposables) {
        res.dispose();
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [allPads, components, routeGeom]);

  // Sync dynamic circuit state / traces / spotlights / continuity net to live 3D scene without rebuilding WebGL
  useEffect(() => {
    sceneHandlesRef.current?.updateMaterialsAndTraces();
  }, [state, signals, showTraces, spotlightRefs, tracedNet, continuityMode]);

  // Sync silkscreen labels toggle
  useEffect(() => {
    sceneHandlesRef.current?.updateBoardTextures(showLabels);
  }, [showLabels]);

  // Sync stage backdrop color
  useEffect(() => {
    sceneHandlesRef.current?.updateBackdrop(backdrop);
  }, [backdrop]);

  const handleSelectPreset = useCallback((preset: CameraPreset) => {
    sceneHandlesRef.current?.setPreset(preset);
  }, []);

  const handleToggleSpin = useCallback(() => {
    setAutoSpin((prev) => {
      const next = !prev;
      sceneHandlesRef.current?.setAutoSpin(next);
      return next;
    });
  }, []);

  // Keyboard shortcut '0' to reset to default 3D angle
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === '0') {
        handleSelectPreset('iso');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleSelectPreset]);

  const isLightStage = backdrop === 'blueprint';

  const presetItems: Array<{ id: CameraPreset; labelEn: string; shortEn: string; labelAr: string; shortAr: string }> = [
    { id: 'front', labelEn: 'Top (Jumpers)', shortEn: 'Top', labelAr: 'الأعلى (الوصلات)', shortAr: 'الأعلى' },
    { id: 'back', labelEn: 'Back (B.Cu & Solder)', shortEn: 'Back', labelAr: 'الخلف (النحاس)', shortAr: 'الخلف' },
    { id: 'iso', labelEn: 'Iso 45°', shortEn: 'Iso', labelAr: 'منظور 45°', shortAr: 'منظور' },
    { id: 'edge', labelEn: 'FR-4 Edge', shortEn: 'Edge', labelAr: 'الحافة', shortAr: 'الحافة' },
  ];

  return (
    <div dir="ltr" className="relative w-full h-full overflow-hidden select-none">
      {/* Isolated WebGL canvas container (no sibling React nodes inside) */}
      <div ref={mountRef} className="w-full h-full" />

      {webglError && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0B0E14] text-slate-300 text-xs font-mono p-6 text-center">
          {webglError}
        </div>
      )}

      {/* Minimal Top-Left Navigation Hint (desktop only; replaced by Continuity HUD when active) */}
      {!(continuityMode || tracedNet) && (
        <div
          className={`hidden sm:block pointer-events-none absolute top-3 left-3 z-10 px-2.5 py-1 rounded-[3px] border text-[11px] font-mono ${
            isLightStage
              ? 'bg-white/95 border-slate-300 text-slate-700'
              : 'bg-[#0E121B]/92 border-white/[0.10] text-slate-300'
          }`}
        >
          {isAr
            ? 'اسحب للتدوير 360° · عجلة الفأرة للتكبير · انقر الخلف لفحص مسارات B.Cu ونقاط اللحام'
            : 'Drag to orbit 360° · Scroll to zoom · Right-drag to pan · Flip Back to inspect B.Cu & solder fillets'}
        </div>
      )}

      {/* Unified Sleek Bottom-Center 3D Inspector Dock (No backdrop-blur over WebGL, touch-friendly on mobile) */}
      <div
        className={`absolute bottom-2 sm:bottom-3 left-1/2 -translate-x-1/2 z-10 inline-flex items-center gap-0.5 sm:gap-1 p-1 rounded-[3px] border max-w-[calc(100%-12px)] sm:max-w-[96vw] overflow-x-auto no-scrollbar ${
          isLightStage
            ? 'bg-white/95 border-slate-300 text-slate-800 shadow-[0_2px_10px_rgba(15,23,42,0.14)]'
            : 'bg-[#0E121B]/95 border-white/[0.12] text-slate-200 shadow-[0_4px_16px_rgba(0,0,0,0.55)]'
        }`}
      >
        {presetItems.map((p) => {
          const active = activePreset === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => handleSelectPreset(p.id)}
              className={`h-8 sm:h-7 px-2 sm:px-2.5 rounded-[2px] inline-flex items-center gap-1 sm:gap-1.5 font-mono text-[11px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? isLightStage
                    ? 'bg-amber-500/15 text-amber-800 border border-amber-500/50 font-semibold'
                    : 'bg-amber-500/20 text-amber-300 border border-amber-500/50 font-semibold'
                  : isLightStage
                    ? 'text-slate-700 hover:bg-slate-100 border border-transparent'
                    : 'text-slate-300 hover:bg-white/[0.08] border border-transparent'
              }`}
            >
              {p.id === 'back' && <FlipVertical2 className="w-3 h-3 shrink-0" />}
              <span className="sm:hidden">{isAr ? p.shortAr : p.shortEn}</span>
              <span className="hidden sm:inline">{isAr ? p.labelAr : p.labelEn}</span>
            </button>
          );
        })}

        <span
          className={`h-4 w-[1px] mx-0.5 shrink-0 ${isLightStage ? 'bg-slate-300' : 'bg-white/[0.12]'}`}
          aria-hidden="true"
        />

        <button
          type="button"
          onClick={handleToggleSpin}
          aria-pressed={autoSpin}
          title={isAr ? 'تدوير تلقائي' : 'Toggle Auto-Orbit'}
          className={`h-8 sm:h-7 px-2 rounded-[2px] inline-flex items-center gap-1 font-mono text-[11px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            autoSpin
              ? isLightStage
                ? 'bg-amber-500/15 text-amber-800 border border-amber-500/50 font-semibold'
                : 'bg-amber-500/20 text-amber-300 border border-amber-500/50 font-semibold'
              : isLightStage
                ? 'text-slate-700 hover:bg-slate-100 border border-transparent'
                : 'text-slate-300 hover:bg-white/[0.08] border border-transparent'
          }`}
        >
          <Rotate3d className="w-3.5 h-3.5 sm:w-3 sm:h-3 shrink-0" />
          <span className="hidden sm:inline">{isAr ? 'دوران' : 'Orbit'}</span>
        </button>

        <button
          type="button"
          onClick={() => handleSelectPreset('iso')}
          title={isAr ? 'إعادة ضبط الكاميرا [0]' : 'Reset View [0]'}
          className={`h-8 sm:h-7 px-2 rounded-[2px] inline-flex items-center gap-1 font-mono text-[11px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            isLightStage ? 'text-slate-700 hover:bg-slate-100' : 'text-slate-300 hover:bg-white/[0.08]'
          }`}
        >
          <RotateCcw className="w-3.5 h-3.5 sm:w-3 sm:h-3 shrink-0" />
          <span className="hidden sm:inline">[0]</span>
        </button>

        {onToggleFullscreen && (
          <>
            <span
              className={`h-4 w-[1px] mx-0.5 shrink-0 ${isLightStage ? 'bg-slate-300' : 'bg-white/[0.12]'}`}
              aria-hidden="true"
            />
            <button
              type="button"
              onClick={onToggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen workbench'}
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Workbench'}
              className={`h-8 w-8 sm:h-7 sm:w-7 inline-flex items-center justify-center rounded-[2px] transition-colors shrink-0 cursor-pointer ${
                isLightStage ? 'text-slate-700 hover:bg-slate-100' : 'text-slate-300 hover:bg-white/[0.08]'
              }`}
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          </>
        )}
      </div>
    </div>
  );
});
PcbBoardInspector3D.displayName = 'PcbBoardInspector3D';
