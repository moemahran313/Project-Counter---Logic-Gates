import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { AcademyLogoMark } from './AcademyLogo';

interface IntroSequence3DProps {
  logoDataUrl: string | null;
  academyNameEn?: string;
  academyNameAr?: string;
  onComplete: () => void;
}

const TOTAL_DURATION_S = 4.8;
const _lookTarget = new THREE.Vector3(0, 0.55, 0);

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/** Detect software WebGL (SwiftShader/llvmpipe/WARP) via renderer string */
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

interface ExtrudeTextOptions {
  text?: string;
  fontSpec?: string;
  customDrawFn?: ((ctx: CanvasRenderingContext2D, w: number, h: number) => void) | null;
  canvasWidth: number;
  canvasHeight: number;
  worldWidth: number;
  extrudeDepth: number;
  bevelSize?: number;
  bevelThickness?: number;
  strokeDilatePx?: number;
  simplifyStep?: number;
}

interface TracedPolygon {
  pts: Array<[number, number]>;
  area: number;
  isHole: boolean;
  holes: Array<Array<[number, number]>>;
}

/**
 * Converts a high-resolution HTML5 Canvas silhouette into genuine 3D Extruded Geometry
 * using Moore-Neighbor contour tracing + Three.js Shape/ExtrudeGeometry.
 */
function createExtrudedTextFromCanvas({
  text = '',
  fontSpec = '',
  customDrawFn = null,
  canvasWidth,
  canvasHeight,
  worldWidth,
  extrudeDepth,
  bevelSize = 0.015,
  bevelThickness = 0.015,
  strokeDilatePx = 0,
  simplifyStep = 2,
}: ExtrudeTextOptions): THREE.ExtrudeGeometry {
  const canvas = document.createElement('canvas');
  canvas.width = canvasWidth;
  canvas.height = canvasHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return new THREE.ExtrudeGeometry(new THREE.Shape(), { depth: extrudeDepth });
  }

  ctx.clearRect(0, 0, canvasWidth, canvasHeight);
  ctx.fillStyle = '#000000';
  ctx.strokeStyle = '#000000';

  if (customDrawFn) {
    customDrawFn(ctx, canvasWidth, canvasHeight);

    if (strokeDilatePx > 0) {
      const baseCanvas = document.createElement('canvas');
      baseCanvas.width = canvasWidth;
      baseCanvas.height = canvasHeight;
      const baseCtx = baseCanvas.getContext('2d');
      if (baseCtx) {
        baseCtx.drawImage(canvas, 0, 0);
        const steps = 16;
        for (let s = 0; s < steps; s++) {
          const angle = (s / steps) * Math.PI * 2;
          const dx = Math.cos(angle) * strokeDilatePx;
          const dy = Math.sin(angle) * strokeDilatePx;
          ctx.drawImage(baseCanvas, dx, dy);
        }
      }
    }
  } else {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = fontSpec;

    if (strokeDilatePx > 0) {
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.lineWidth = strokeDilatePx * 2;
      ctx.strokeText(text, canvasWidth / 2, canvasHeight / 2);
    }
    ctx.fillText(text, canvasWidth / 2, canvasHeight / 2);
  }

  const imgData = ctx.getImageData(0, 0, canvasWidth, canvasHeight).data;
  const w = canvasWidth;
  const h = canvasHeight;
  const grid = new Uint8Array(w * h);

  for (let i = 0; i < w * h; i++) {
    grid[i] = imgData[i * 4 + 3] > 110 ? 1 : 0;
  }

  const polygons: TracedPolygon[] = [];
  const dx = [0, 1, 1, 1, 0, -1, -1, -1];
  const dy = [-1, -1, 0, 1, 1, 1, 0, -1];

  const isFilled = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= w || y >= h) return false;
    return grid[y * w + x] === 1;
  };

  const traceBoundary = (startX: number, startY: number, startBacktrackDir: number): Array<[number, number]> => {
    const pts: Array<[number, number]> = [];
    let cx = startX;
    let cy = startY;
    let dir = startBacktrackDir;
    let safety = 0;
    const maxSteps = w * h;

    do {
      pts.push([cx, cy]);
      let found = false;
      for (let i = 0; i < 8; i++) {
        const checkDir = (dir + i) % 8;
        const nx = cx + dx[checkDir];
        const ny = cy + dy[checkDir];
        if (isFilled(nx, ny)) {
          cx = nx;
          cy = ny;
          dir = (checkDir + 5) % 8;
          found = true;
          break;
        }
      }
      if (!found) break;
      safety++;
    } while ((cx !== startX || cy !== startY) && safety < maxSteps);

    return pts;
  };

  const signedArea = (pts: Array<[number, number]>): number => {
    let area = 0;
    for (let i = 0; i < pts.length; i++) {
      const [x1, y1] = pts[i];
      const [x2, y2] = pts[(i + 1) % pts.length];
      area += x1 * y2 - x2 * y1;
    }
    return area * 0.5;
  };

  const pointInPoly = (px: number, py: number, poly: Array<[number, number]>): boolean => {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0];
      const yi = poly[i][1];
      const xj = poly[j][0];
      const yj = poly[j][1];
      const intersect =
        yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi || 1e-9) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  };

  const seenEdges = new Set<string>();
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (grid[idx] === 1 && grid[idx - 1] === 0) {
        const key = `${x},${y},O`;
        if (!seenEdges.has(key)) {
          const boundary = traceBoundary(x, y, 6);
          if (boundary.length >= 10) {
            for (let k = 0; k < boundary.length; k++) {
              const [bx, by] = boundary[k];
              if (!isFilled(bx - 1, by)) {
                seenEdges.add(`${bx},${by},O`);
              }
            }
            const area = signedArea(boundary);
            if (Math.abs(area) > 25) {
              polygons.push({ pts: boundary, area: Math.abs(area), isHole: false, holes: [] });
            }
          }
        }
      }
      if (grid[idx] === 0 && grid[idx - 1] === 1) {
        const key = `${x - 1},${y},H`;
        if (!seenEdges.has(key)) {
          const boundary = traceBoundary(x - 1, y, 2);
          if (boundary.length >= 8) {
            for (let k = 0; k < boundary.length; k++) {
              const [bx, by] = boundary[k];
              if (!isFilled(bx + 1, by)) {
                seenEdges.add(`${bx},${by},H`);
              }
            }
            const area = Math.abs(signedArea(boundary));
            if (area > 16 && area < 45000) {
              polygons.push({ pts: boundary, area, isHole: true, holes: [] });
            }
          }
        }
      }
    }
  }

  const outers = polygons.filter((p) => !p.isHole).sort((a, b) => b.area - a.area);
  const holes = polygons.filter((p) => p.isHole);

  for (const hole of holes) {
    const samplePt = hole.pts[0];
    let bestOuter: TracedPolygon | null = null;
    for (const outer of outers) {
      if (outer.area > hole.area && pointInPoly(samplePt[0], samplePt[1], outer.pts)) {
        if (!bestOuter || outer.area < bestOuter.area) {
          bestOuter = outer;
        }
      }
    }
    if (bestOuter) {
      bestOuter.holes.push(hole.pts);
    }
  }

  const scale = worldWidth / canvasWidth;
  const halfW = canvasWidth / 2;
  const halfH = canvasHeight / 2;
  const shapes: THREE.Shape[] = [];

  const buildSmoothVectorList = (rawPts: Array<[number, number]>, step: number): THREE.Vector2[] => {
    const vecs: THREE.Vector2[] = [];
    for (let i = 0; i < rawPts.length; i += step) {
      const [px, py] = rawPts[i];
      vecs.push(new THREE.Vector2((px - halfW) * scale, (halfH - py) * scale));
    }
    return vecs;
  };

  for (const outer of outers) {
    const outerVecs = buildSmoothVectorList(outer.pts, simplifyStep);
    if (outerVecs.length < 3) continue;

    const shape = new THREE.Shape(outerVecs);
    for (const holePts of outer.holes) {
      const holeVecs = buildSmoothVectorList(holePts, simplifyStep);
      if (holeVecs.length >= 3) {
        shape.holes.push(new THREE.Path(holeVecs));
      }
    }
    shapes.push(shape);
  }

  const geometry = new THREE.ExtrudeGeometry(shapes, {
    depth: extrudeDepth,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize,
    bevelThickness,
  });
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Draws the interior Modern Academy Maadi seal details:
 * curved serif lettering ("MODERN ACADEMY", "MAADI"), separator dots,
 * and the geometric hand holding a vertical stylus.
 */
function drawModernAcademyCrestInner(ctx: CanvasRenderingContext2D, canvasWidth: number, canvasHeight: number) {
  ctx.save();
  const cx = canvasWidth / 2;
  const cy = canvasHeight / 2;
  ctx.translate(cx, cy);

  ctx.fillStyle = '#000000';
  ctx.strokeStyle = '#000000';

  const drawArcText = (
    str: string,
    radius: number,
    startAngleRad: number,
    endAngleRad: number,
    isBottom: boolean
  ) => {
    ctx.save();
    ctx.font = "900 48px Georgia, 'Times New Roman', serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const chars = str.split('');
    const step = (endAngleRad - startAngleRad) / Math.max(chars.length - 1, 1);

    chars.forEach((ch, idx) => {
      const theta = startAngleRad + idx * step;
      ctx.save();
      ctx.translate(Math.cos(theta) * radius, Math.sin(theta) * radius);
      ctx.rotate(isBottom ? theta - Math.PI / 2 : theta + Math.PI / 2);
      ctx.fillText(ch, 0, 0);
      ctx.restore();
    });
    ctx.restore();
  };

  drawArcText('MODERN ACADEMY', 202, (-158 * Math.PI) / 180, (-22 * Math.PI) / 180, false);
  drawArcText('MAADI', 202, (124 * Math.PI) / 180, (56 * Math.PI) / 180, true);

  // Left & Right Circular Separator Dots
  ctx.beginPath();
  ctx.arc(-192, 74, 12, 0, Math.PI * 2);
  ctx.arc(192, 74, 12, 0, Math.PI * 2);
  ctx.fill();

  // Central Stylized Geometric Emblem: Hand Gripping Vertical Stylus / Pencil Nib
  ctx.save();
  ctx.lineWidth = 11;
  ctx.lineJoin = 'miter';
  ctx.lineCap = 'square';

  ctx.beginPath();
  ctx.moveTo(-34, -108);
  ctx.lineTo(14, -108);
  ctx.lineTo(14, -56);
  ctx.lineTo(-34, -12);
  ctx.closePath();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-34, 48);
  ctx.lineTo(14, 48);
  ctx.lineTo(14, 72);
  ctx.lineTo(-10, 118);
  ctx.lineTo(-34, 72);
  ctx.closePath();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-34, -44);
  ctx.lineTo(-68, -10);
  ctx.lineTo(-68, 36);
  ctx.lineTo(-34, 68);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-54, 18);
  ctx.lineTo(26, -64);
  ctx.lineTo(84, -64);
  ctx.lineTo(84, 18);
  ctx.lineTo(42, 18);
  ctx.lineTo(42, 48);
  ctx.lineTo(-34, 48);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(14, -6);
  ctx.lineTo(46, -6);
  ctx.moveTo(14, 18);
  ctx.lineTo(42, 18);
  ctx.stroke();

  ctx.restore();
  ctx.restore();
}

/**
 * Draws the flowing calligraphic brush-script rendering of "Modern Academy"
 * with custom Bezier calligraphic loops & trailing swash.
 */
function drawCalligraphicModernAcademy(ctx: CanvasRenderingContext2D, canvasWidth: number, canvasHeight: number) {
  ctx.save();
  const centerX = canvasWidth / 2;
  const centerY = canvasHeight / 2 + 6;

  ctx.translate(centerX, centerY);
  ctx.transform(1, 0, -0.16, 1, 0, 0);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = "400 205px 'Allura', 'Great Vibes', 'Alex Brush', serif";
  ctx.fillText('Modern  Academy', 10, -6);

  // Left entry calligraphic loop sweeping under 'M'
  ctx.beginPath();
  ctx.moveTo(-665, -24);
  ctx.bezierCurveTo(-715, 22, -745, 76, -692, 86);
  ctx.bezierCurveTo(-632, 96, -545, 52, -482, 12);
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Sweeping calligraphic tail flourish from final 'y' underneath "Academy"
  ctx.beginPath();
  ctx.moveTo(648, 34);
  ctx.bezierCurveTo(632, 92, 535, 112, 365, 118);
  ctx.bezierCurveTo(215, 124, 95, 120, 28, 112);
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(28, 112);
  ctx.quadraticCurveTo(-18, 108, -46, 102);
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.restore();
}

/**
 * Build the complete Modern Academy Architectural 3D Logo (exact reconstruction from user reference):
 * - Classical triangular pediment + recessed white tympanum + blue tympanum corners + architrave
 * - Central radial skyline seal ("MODERN ACADEMY • MAADI" + hand holding stylus)
 * - 4 fluted classical columns with rounded capitals, necking rings & bases
 * - Forward 3D calligraphic "Modern Academy" script with white halo backing
 * - Bottom 3D bold Arabic "الاكاديمية الحديثة للهندسة والتكنولوجيا"
 */
function buildModernAcademyArchitecturalLogo(): THREE.Group {
  const logoGroup = new THREE.Group();

  // Calibrated PBR finishes tuned so the royal blue shines brightly against dark obsidian studio lighting
  const blueMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x0a5bb5,
    emissive: 0x031838,
    emissiveIntensity: 0.35,
    metalness: 0.34,
    roughness: 0.2,
    clearcoat: 0.72,
    clearcoatRoughness: 0.14,
    envMapIntensity: 1.35,
  });

  const whiteMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    metalness: 0.12,
    roughness: 0.22,
    clearcoat: 0.55,
    clearcoatRoughness: 0.18,
    envMapIntensity: 1.15,
  });

  const accentSilverMaterial = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.65,
    roughness: 0.24,
    envMapIntensity: 1.2,
  });

  // --- A. Classical Pediment, Tympanum, Architrave Beam & Central Crest ---
  const pedimentGroup = new THREE.Group();

  const outerTriangle = new THREE.Shape();
  outerTriangle.moveTo(-7.6, 2.75);
  outerTriangle.lineTo(0, 4.95);
  outerTriangle.lineTo(7.6, 2.75);
  outerTriangle.closePath();

  const innerCutout = new THREE.Path();
  innerCutout.moveTo(-6.2, 2.92);
  innerCutout.lineTo(0, 4.65);
  innerCutout.lineTo(6.2, 2.92);
  innerCutout.closePath();
  outerTriangle.holes.push(innerCutout);

  const pedimentGeo = new THREE.ExtrudeGeometry(outerTriangle, {
    depth: 0.75,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.03,
    bevelThickness: 0.03,
  });
  pedimentGeo.translate(0, 0, -0.375);
  const pedimentMesh = new THREE.Mesh(pedimentGeo, blueMaterial);
  pedimentMesh.castShadow = true;
  pedimentMesh.receiveShadow = true;
  pedimentGroup.add(pedimentMesh);

  // White Recessed Tympanum Backing Plate
  const tympanumBackShape = new THREE.Shape();
  tympanumBackShape.moveTo(-6.35, 2.9);
  tympanumBackShape.lineTo(0, 4.7);
  tympanumBackShape.lineTo(6.35, 2.9);
  tympanumBackShape.closePath();

  const tympanumBackGeo = new THREE.ExtrudeGeometry(tympanumBackShape, {
    depth: 0.45,
    bevelEnabled: false,
  });
  tympanumBackGeo.translate(0, 0, -0.225);
  const tympanumBackMesh = new THREE.Mesh(tympanumBackGeo, whiteMaterial);
  tympanumBackMesh.receiveShadow = true;
  pedimentGroup.add(tympanumBackMesh);

  // Left & Right Inner Blue Tympanum Corner Triangles
  const leftCornerShape = new THREE.Shape();
  leftCornerShape.moveTo(-4.75, 3.16);
  leftCornerShape.lineTo(-1.02, 4.24);
  leftCornerShape.quadraticCurveTo(-1.22, 3.65, -0.98, 3.16);
  leftCornerShape.closePath();

  const rightCornerShape = new THREE.Shape();
  rightCornerShape.moveTo(4.75, 3.16);
  rightCornerShape.lineTo(1.02, 4.24);
  rightCornerShape.quadraticCurveTo(1.22, 3.65, 0.98, 3.16);
  rightCornerShape.closePath();

  const cornerExtrudeSettings = {
    depth: 0.56,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.015,
    bevelThickness: 0.015,
  };

  const leftCornerGeo = new THREE.ExtrudeGeometry(leftCornerShape, cornerExtrudeSettings);
  leftCornerGeo.translate(0, 0, -0.28);
  const leftCornerMesh = new THREE.Mesh(leftCornerGeo, blueMaterial);
  leftCornerMesh.castShadow = true;
  pedimentGroup.add(leftCornerMesh);

  const rightCornerGeo = new THREE.ExtrudeGeometry(rightCornerShape, cornerExtrudeSettings);
  rightCornerGeo.translate(0, 0, -0.28);
  const rightCornerMesh = new THREE.Mesh(rightCornerGeo, blueMaterial);
  rightCornerMesh.castShadow = true;
  pedimentGroup.add(rightCornerMesh);

  // Upper Cornice Bar & Tapered Classical Architrave Entablature
  const upperCorniceGeo = new THREE.BoxGeometry(15.2, 0.16, 0.86);
  const upperCorniceMesh = new THREE.Mesh(upperCorniceGeo, blueMaterial);
  upperCorniceMesh.position.set(0, 2.68, 0);
  upperCorniceMesh.castShadow = true;
  upperCorniceMesh.receiveShadow = true;
  pedimentGroup.add(upperCorniceMesh);

  const architraveShape = new THREE.Shape();
  architraveShape.moveTo(-7.6, 2.6);
  architraveShape.lineTo(7.6, 2.6);
  architraveShape.quadraticCurveTo(6.65, 2.38, 6.45, 2.08);
  architraveShape.lineTo(-6.45, 2.08);
  architraveShape.quadraticCurveTo(-6.65, 2.38, -7.6, 2.6);
  architraveShape.closePath();

  const architraveGeo = new THREE.ExtrudeGeometry(architraveShape, {
    depth: 0.78,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.025,
    bevelThickness: 0.025,
  });
  architraveGeo.translate(0, 0, -0.39);
  const architraveMesh = new THREE.Mesh(architraveGeo, blueMaterial);
  architraveMesh.castShadow = true;
  architraveMesh.receiveShadow = true;
  pedimentGroup.add(architraveMesh);

  // Central Emblem / Crest: "MODERN ACADEMY • MAADI" Circular Seal + Radial Skyline + Hand Holding Stylus
  const crestGroup = new THREE.Group();
  crestGroup.position.set(0, 3.6, 0.23);

  const ringInnerRadius = 0.445;
  const ringOuterBaseRadius = 0.482;

  const ringBaseShape = new THREE.Shape();
  ringBaseShape.absarc(0, 0, ringOuterBaseRadius, 0, Math.PI * 2, false);
  const ringBaseHole = new THREE.Path();
  ringBaseHole.absarc(0, 0, ringInnerRadius, 0, Math.PI * 2, true);
  ringBaseShape.holes.push(ringBaseHole);

  const ringBaseGeo = new THREE.ExtrudeGeometry(ringBaseShape, {
    depth: 0.085,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.004,
    bevelThickness: 0.004,
    curveSegments: 64,
  });
  const ringBaseMesh = new THREE.Mesh(ringBaseGeo, blueMaterial);
  ringBaseMesh.castShadow = true;
  ringBaseMesh.receiveShadow = true;
  crestGroup.add(ringBaseMesh);

  const skylineBlocks = [
    { startDeg: -95, spanDeg: 11, height: 0.21 },
    { startDeg: -82, spanDeg: 9, height: 0.185 },
    { startDeg: -71, spanDeg: 4, height: 0.155 },
    { startDeg: -65, spanDeg: 5, height: 0.125 },
    { startDeg: -58, spanDeg: 11, height: 0.165 },
    { startDeg: -45, spanDeg: 5, height: 0.085 },
    { startDeg: -38, spanDeg: 12, height: 0.15 },
    { startDeg: -24, spanDeg: 5, height: 0.088 },
    { startDeg: -17, spanDeg: 10, height: 0.14 },
    { startDeg: -5, spanDeg: 5, height: 0.08 },
    { startDeg: 2, spanDeg: 11, height: 0.16 },
    { startDeg: 15, spanDeg: 5, height: 0.092 },
    { startDeg: 22, spanDeg: 13, height: 0.175 },
    { startDeg: 37, spanDeg: 5, height: 0.08 },
    { startDeg: 44, spanDeg: 11, height: 0.145 },
    { startDeg: 57, spanDeg: 4, height: 0.068 },
    { startDeg: 63, spanDeg: 12, height: 0.13 },
    { startDeg: 77, spanDeg: 11, height: 0.122 },
    { startDeg: 90, spanDeg: 6, height: 0.072 },
    { startDeg: 98, spanDeg: 13, height: 0.185 },
    { startDeg: 113, spanDeg: 5, height: 0.088 },
    { startDeg: 120, spanDeg: 12, height: 0.155 },
    { startDeg: 134, spanDeg: 6, height: 0.08 },
    { startDeg: 142, spanDeg: 11, height: 0.14 },
    { startDeg: 155, spanDeg: 5, height: 0.072 },
    { startDeg: 162, spanDeg: 12, height: 0.13 },
    { startDeg: 176, spanDeg: 5, height: 0.08 },
    { startDeg: 183, spanDeg: 12, height: 0.148 },
    { startDeg: 197, spanDeg: 5, height: 0.084 },
    { startDeg: 204, spanDeg: 11, height: 0.138 },
    { startDeg: 217, spanDeg: 5, height: 0.088 },
    { startDeg: 224, spanDeg: 12, height: 0.16 },
    { startDeg: 238, spanDeg: 5, height: 0.098 },
    { startDeg: 245, spanDeg: 10, height: 0.175 },
    { startDeg: 257, spanDeg: 6, height: 0.122 },
  ];

  const blockShapes = skylineBlocks.map((blk) => {
    const a1 = (-blk.startDeg * Math.PI) / 180;
    const a2 = (-(blk.startDeg + blk.spanDeg) * Math.PI) / 180;
    const rIn = ringOuterBaseRadius - 0.008;
    const rOut = ringOuterBaseRadius + blk.height;

    const s = new THREE.Shape();
    s.absarc(0, 0, rOut, a2, a1, false);
    s.absarc(0, 0, rIn, a1, a2, true);
    s.closePath();
    return s;
  });

  const skylineGeo = new THREE.ExtrudeGeometry(blockShapes, {
    depth: 0.085,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: 0.003,
    bevelThickness: 0.003,
    curveSegments: 12,
  });
  const skylineMesh = new THREE.Mesh(skylineGeo, blueMaterial);
  skylineMesh.castShadow = true;
  skylineMesh.receiveShadow = true;
  crestGroup.add(skylineMesh);

  const innerCrestGeo = createExtrudedTextFromCanvas({
    customDrawFn: drawModernAcademyCrestInner,
    canvasWidth: 900,
    canvasHeight: 900,
    worldWidth: 1.56,
    extrudeDepth: 0.075,
    bevelSize: 0.0025,
    bevelThickness: 0.0025,
    strokeDilatePx: 0,
    simplifyStep: 1,
  });
  const innerCrestMesh = new THREE.Mesh(innerCrestGeo, blueMaterial);
  innerCrestMesh.castShadow = true;
  innerCrestMesh.receiveShadow = true;
  crestGroup.add(innerCrestMesh);

  pedimentGroup.add(crestGroup);
  logoGroup.add(pedimentGroup);

  // --- B. Four Classical Fluted Columns with Capitals, Necking Rings & Bases ---
  const columnsGroup = new THREE.Group();
  const columnXPositions = [-5.55, -1.85, 1.85, 5.55];

  const capCapsuleGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.24, 32);
  const capRimGeo = new THREE.TorusGeometry(0.56, 0.11, 16, 36);
  capRimGeo.rotateX(Math.PI / 2);
  const ring1Geo = new THREE.TorusGeometry(0.42, 0.036, 12, 32);
  ring1Geo.rotateX(Math.PI / 2);
  const ring2Geo = new THREE.TorusGeometry(0.44, 0.036, 12, 32);
  ring2Geo.rotateX(Math.PI / 2);
  const shaftGeo = new THREE.CylinderGeometry(0.39, 0.42, 3.7, 36);
  const fluteGeo = new THREE.CylinderGeometry(0.022, 0.024, 3.52, 8);
  const baseTorusGeo = new THREE.TorusGeometry(0.45, 0.055, 12, 32);
  baseTorusGeo.rotateX(Math.PI / 2);
  const plinthGeo = new THREE.CylinderGeometry(0.52, 0.54, 0.14, 32);

  columnXPositions.forEach((xPos) => {
    const col = new THREE.Group();
    col.position.set(xPos, 0, -0.22);

    const capCapsuleMesh = new THREE.Mesh(capCapsuleGeo, blueMaterial);
    capCapsuleMesh.position.y = 1.88;
    capCapsuleMesh.castShadow = true;
    capCapsuleMesh.receiveShadow = true;
    col.add(capCapsuleMesh);

    const capRimMesh = new THREE.Mesh(capRimGeo, blueMaterial);
    capRimMesh.position.y = 1.88;
    col.add(capRimMesh);

    const ring1Mesh = new THREE.Mesh(ring1Geo, blueMaterial);
    ring1Mesh.position.y = 1.68;
    col.add(ring1Mesh);

    const ring2Mesh = new THREE.Mesh(ring2Geo, blueMaterial);
    ring2Mesh.position.y = 1.56;
    col.add(ring2Mesh);

    const shaftMesh = new THREE.Mesh(shaftGeo, blueMaterial);
    shaftMesh.position.y = -0.35;
    shaftMesh.castShadow = true;
    shaftMesh.receiveShadow = true;
    col.add(shaftMesh);

    const fluteCount = 12;
    for (let f = 0; f < fluteCount; f++) {
      const angle = (f / fluteCount) * Math.PI * 2;
      const fluteMesh = new THREE.Mesh(fluteGeo, accentSilverMaterial);
      fluteMesh.position.set(Math.cos(angle) * 0.402, -0.35, Math.sin(angle) * 0.402);
      col.add(fluteMesh);
    }

    const baseTorusMesh = new THREE.Mesh(baseTorusGeo, blueMaterial);
    baseTorusMesh.position.y = -2.22;
    col.add(baseTorusMesh);

    const plinthMesh = new THREE.Mesh(plinthGeo, blueMaterial);
    plinthMesh.position.y = -2.31;
    plinthMesh.castShadow = true;
    plinthMesh.receiveShadow = true;
    col.add(plinthMesh);

    columnsGroup.add(col);
  });

  logoGroup.add(columnsGroup);

  // --- C. 3D Calligraphic "Modern Academy" + White Halo + Bold Arabic Subtitle ---
  const typoGroup = new THREE.Group();

  const scriptHaloGeo = createExtrudedTextFromCanvas({
    customDrawFn: drawCalligraphicModernAcademy,
    canvasWidth: 1650,
    canvasHeight: 420,
    worldWidth: 16.6,
    extrudeDepth: 0.16,
    bevelSize: 0.015,
    bevelThickness: 0.015,
    strokeDilatePx: 11,
    simplifyStep: 2,
  });
  const scriptHaloMesh = new THREE.Mesh(scriptHaloGeo, whiteMaterial);
  scriptHaloMesh.position.set(0.05, -0.06, 0.22);
  scriptHaloMesh.rotation.z = 0.032;
  scriptHaloMesh.castShadow = true;
  scriptHaloMesh.receiveShadow = true;
  typoGroup.add(scriptHaloMesh);

  const scriptFrontGeo = createExtrudedTextFromCanvas({
    customDrawFn: drawCalligraphicModernAcademy,
    canvasWidth: 1650,
    canvasHeight: 420,
    worldWidth: 16.6,
    extrudeDepth: 0.22,
    bevelSize: 0.016,
    bevelThickness: 0.016,
    strokeDilatePx: 1.5,
    simplifyStep: 2,
  });
  const scriptFrontMesh = new THREE.Mesh(scriptFrontGeo, blueMaterial);
  scriptFrontMesh.position.set(0.05, -0.06, 0.34);
  scriptFrontMesh.rotation.z = 0.032;
  scriptFrontMesh.castShadow = true;
  scriptFrontMesh.receiveShadow = true;
  typoGroup.add(scriptFrontMesh);

  const arabicGeo = createExtrudedTextFromCanvas({
    text: 'الاكاديمية الحديثة للهندسة والتكنولوجيا',
    fontSpec: "900 78px 'Cairo', 'Tajawal', sans-serif",
    canvasWidth: 1750,
    canvasHeight: 210,
    worldWidth: 15.8,
    extrudeDepth: 0.42,
    bevelSize: 0.015,
    bevelThickness: 0.015,
    strokeDilatePx: 1.4,
    simplifyStep: 2,
  });
  const arabicMesh = new THREE.Mesh(arabicGeo, whiteMaterial);
  arabicMesh.position.set(0, -3.02, -0.21);
  arabicMesh.castShadow = true;
  arabicMesh.receiveShadow = true;
  typoGroup.add(arabicMesh);

  logoGroup.add(typoGroup);

  return logoGroup;
}

/** Create procedural radial glow texture for floor grounding */
function createFloorGlowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0.0, 'rgba(37, 99, 235, 0.24)');
    grad.addColorStop(0.35, 'rgba(16, 185, 129, 0.14)');
    grad.addColorStop(0.7, 'rgba(14, 116, 144, 0.05)');
    grad.addColorStop(1.0, 'rgba(6, 9, 15, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Create a crisp circular soft particle texture */
function createParticleTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.45, 'rgba(147, 197, 253, 0.65)');
    grad.addColorStop(1, 'rgba(147, 197, 253, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Build Manhattan + 45-degree PCB circuit trace lines on the dark obsidian floor */
function buildFloorCircuitTraces(): {
  lineGroup: THREE.Group;
  traceLines: Array<{ line: THREE.Line; totalVerts: number }>;
  viaMat: THREE.MeshBasicMaterial;
} {
  const lineGroup = new THREE.Group();
  const traceLines: Array<{ line: THREE.Line; totalVerts: number }> = [];

  const emeraldLineMat = new THREE.LineBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.42,
  });
  const blueLineMat = new THREE.LineBasicMaterial({
    color: 0x3b82f6,
    transparent: true,
    opacity: 0.36,
  });
  const viaMat = new THREE.MeshBasicMaterial({
    color: 0xe6b84c,
    transparent: true,
    opacity: 0,
  });
  const viaGeo = new THREE.RingGeometry(0.032, 0.056, 16);
  viaGeo.rotateX(-Math.PI / 2);

  const rays = 24;
  for (let i = 0; i < rays; i++) {
    const angle = (i / rays) * Math.PI * 2 + 0.12;
    const isBlue = i % 3 === 0;
    const r0 = 1.2 + (i % 3) * 0.25;
    const r1 = 2.6 + (i % 4) * 0.55;
    const r2 = 4.2 + (i % 5) * 0.65;
    const r3 = 6.2 + (i % 3) * 0.9;

    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const jogAngle = angle + (i % 2 === 0 ? 0.22 : -0.22);
    const jc = Math.cos(jogAngle);
    const js = Math.sin(jogAngle);

    const pts = [
      new THREE.Vector3(c * r0, 0, s * r0),
      new THREE.Vector3(c * r1, 0, s * r1),
      new THREE.Vector3(jc * r2, 0, js * r2),
      new THREE.Vector3(jc * r3, 0, js * r3),
    ];

    const sampled: THREE.Vector3[] = [];
    const subPerSeg = 14;
    for (let k = 0; k < pts.length - 1; k++) {
      for (let m = 0; m <= subPerSeg; m++) {
        if (k > 0 && m === 0) continue;
        sampled.push(new THREE.Vector3().lerpVectors(pts[k], pts[k + 1], m / subPerSeg));
      }
    }

    const geo = new THREE.BufferGeometry().setFromPoints(sampled);
    geo.setDrawRange(0, 0);
    const line = new THREE.Line(geo, isBlue ? blueLineMat : emeraldLineMat);
    lineGroup.add(line);
    traceLines.push({ line, totalVerts: sampled.length });

    const endPt = pts[pts.length - 1];
    const via = new THREE.Mesh(viaGeo, viaMat);
    via.position.set(endPt.x, 0.004, endPt.z);
    lineGroup.add(via);
  }

  lineGroup.position.y = -1.61;
  return { lineGroup, traceLines, viaMat };
}

/** Build the stylized 180 x 125 mm PCB wireframe silhouette (exact 1.44:1 ratio) */
function buildPcbSilhouette180x125(): {
  group: THREE.Group;
  edgeMat: THREE.LineBasicMaterial;
  detailMat: THREE.LineBasicMaterial;
  substrateMat: THREE.MeshBasicMaterial;
} {
  const group = new THREE.Group();
  const boardW = 5.4;
  const boardH = 3.75;
  const boardD = 0.055;

  const edgeMat = new THREE.LineBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0,
  });
  const detailMat = new THREE.LineBasicMaterial({
    color: 0xe6b84c,
    transparent: true,
    opacity: 0,
  });
  const substrateMat = new THREE.MeshBasicMaterial({
    color: 0x0f2618,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });

  const boardBox = new THREE.BoxGeometry(boardW, boardH, boardD);
  const slabMesh = new THREE.Mesh(boardBox, substrateMat);
  group.add(slabMesh);

  const outlineGeo = new THREE.EdgesGeometry(boardBox);
  const outline = new THREE.LineSegments(outlineGeo, edgeMat);
  group.add(outline);

  const holeCoords = [
    [-boardW / 2 + 0.19, boardH / 2 - 0.19],
    [boardW / 2 - 0.19, boardH / 2 - 0.19],
    [-boardW / 2 + 0.19, -boardH / 2 + 0.19],
    [boardW / 2 - 0.19, -boardH / 2 + 0.19],
  ];
  const circlePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    circlePts.push(new THREE.Vector3(Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0.035));
  }
  const holeLoopGeo = new THREE.BufferGeometry().setFromPoints(circlePts);
  for (const [hx, hy] of holeCoords) {
    const loop = new THREE.Line(holeLoopGeo, detailMat);
    loop.position.set(hx, hy, 0);
    group.add(loop);
  }

  const segRectGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(0.46, 0.62, 0.06));
  for (const dx of [0.22, 1.05, 1.88]) {
    const seg = new THREE.LineSegments(segRectGeo, detailMat);
    seg.position.set(dx, 1.15, 0.05);
    group.add(seg);
  }

  const icRectGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(0.62, 0.28, 0.05));
  for (const rowY of [0.15, -0.58, -1.24]) {
    for (const colX of [0.22, 1.05, 1.88]) {
      const ic = new THREE.LineSegments(icRectGeo, edgeMat);
      ic.position.set(colX, rowY, 0.045);
      group.add(ic);
    }
  }

  const leftBlocks: Array<[number, number, number, number]> = [
    [-2.05, 1.05, 0.42, 0.28],
    [-1.78, 0.28, 0.34, 0.26],
    [-1.12, 0.3, 0.56, 0.26],
    [-1.15, -0.55, 0.52, 0.26],
  ];
  for (const [bx, by, bw, bh] of leftBlocks) {
    const bg = new THREE.EdgesGeometry(new THREE.BoxGeometry(bw, bh, 0.05));
    const bm = new THREE.LineSegments(bg, edgeMat);
    bm.position.set(bx, by, 0.045);
    group.add(bm);
  }

  const busPoints = [
    new THREE.Vector3(-2.35, 1.56, 0.032),
    new THREE.Vector3(2.35, 1.56, 0.032),
    new THREE.Vector3(-2.35, -1.56, 0.032),
    new THREE.Vector3(2.35, -1.56, 0.032),
  ];
  const busGeo = new THREE.BufferGeometry().setFromPoints(busPoints);
  const busSegs = new THREE.LineSegments(busGeo, detailMat);
  group.add(busSegs);

  return { group, edgeMat, detailMat, substrateMat };
}

export const IntroSequence3D: React.FC<IntroSequence3DProps> = ({
  logoDataUrl,
  onComplete,
}) => {
  const [prefersReducedMotion] = useState<boolean>(() => {
    try {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  });
  const [webglFallback, setWebglFallback] = useState<boolean>(false);
  const [phase, setPhase] = useState<'traces' | 'typography' | 'pcb' | 'dissolve'>('traces');
  const [skipping, setSkipping] = useState<boolean>(false);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  const finishedRef = useRef(false);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const triggerExit = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setSkipping(true);
    window.setTimeout(() => {
      onCompleteRef.current();
    }, 260);
  }, []);

  // Keyboard shortcuts: Escape / Enter / Space immediately skip intro
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        triggerExit();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [triggerExit]);

  // Sleek 1.2-second static fade-in card when prefers-reduced-motion or WebGL unavailable
  useEffect(() => {
    if (!prefersReducedMotion && !webglFallback) return;
    const tFade = window.setTimeout(() => setPhase('dissolve'), 950);
    const tDone = window.setTimeout(() => {
      if (!finishedRef.current) {
        finishedRef.current = true;
        onCompleteRef.current();
      }
    }, 1250);
    return () => {
      window.clearTimeout(tFade);
      window.clearTimeout(tDone);
    };
  }, [prefersReducedMotion, webglFallback]);

  // Main Three.js WebGL Hardware Launch Sequence using the Modern Academy 3D Architectural Logo
  useEffect(() => {
    if (prefersReducedMotion || webglFallback) return;
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const { supported, isSoftwareGl } = detectSoftwareWebGL();
    if (!supported) {
      setWebglFallback(true);
      return;
    }

    let cancelled = false;
    let disposed = false;
    let frameId = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let scene: THREE.Scene | null = null;
    let envRT: THREE.WebGLRenderTarget | null = null;
    let floorGlowTex: THREE.CanvasTexture | null = null;
    let particleTex: THREE.CanvasTexture | null = null;
    let contextLostHandler: ((e: Event) => void) | null = null;
    let resizeHandler: (() => void) | null = null;

    async function bootScene() {
      // Load Allura, Great Vibes & Cairo fonts first so 3D calligraphic & Arabic contours are razor-sharp
      try {
        if (document.fonts) {
          await Promise.race([
            Promise.all([
              document.fonts.load("400 205px 'Allura'"),
              document.fonts.load("400 205px 'Great Vibes'"),
              document.fonts.load("900 78px 'Cairo'"),
            ]),
            new Promise((resolve) => window.setTimeout(resolve, 1100)),
          ]);
        }
      } catch {
        // Proceed with fallback fonts if font check rejects
      }

      if (cancelled || !mountEl) return;

      try {
        renderer = new THREE.WebGLRenderer({
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
          alpha: false,
        });
      } catch {
        setWebglFallback(true);
        return;
      }

      const width = mountEl.clientWidth || window.innerWidth;
      const height = mountEl.clientHeight || window.innerHeight;

      renderer.setSize(width, height);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.18;
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      mountEl.appendChild(renderer.domElement);

      contextLostHandler = (e: Event) => {
        e.preventDefault();
        setWebglFallback(true);
      };
      renderer.domElement.addEventListener('webglcontextlost', contextLostHandler, false);

      scene = new THREE.Scene();
      scene.background = new THREE.Color(0x06090f);
      scene.fog = new THREE.FogExp2(0x06090f, 0.042);

      const camera = new THREE.PerspectiveCamera(40, width / Math.max(1, height), 0.1, 120);
      camera.position.set(0.65, 0.85, 8.6);
      camera.lookAt(_lookTarget);

      // Zero-network Procedural Studio Reflection Environment (PMREMGenerator + RoomEnvironment)
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const roomEnvironment = new RoomEnvironment();
      envRT = pmremGenerator.fromScene(roomEnvironment, 0.04);
      scene.environment = envRT.texture;
      pmremGenerator.dispose();
      roomEnvironment.dispose();

      // Studio Three-Point + Softbox Lighting Rig
      const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x0b1220, 0.9);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xfff5e4, 2.5);
      keyLight.position.set(-5.0, 5.2, 6.5);
      if (!isSoftwareGl) {
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.width = 1024;
        keyLight.shadow.mapSize.height = 1024;
        keyLight.shadow.camera.near = 1;
        keyLight.shadow.camera.far = 25;
        keyLight.shadow.camera.left = -5;
        keyLight.shadow.camera.right = 5;
        keyLight.shadow.camera.top = 5;
        keyLight.shadow.camera.bottom = -5;
        keyLight.shadow.bias = -0.0005;
        keyLight.shadow.normalBias = 0.02;
      }
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0x93c5fd, 1.85);
      rimLight.position.set(-4.5, 3.2, -5.0);
      scene.add(rimLight);

      const emeraldBackLight = new THREE.PointLight(0x10b981, 1.65, 14, 2);
      emeraldBackLight.position.set(0, 0.5, -2.0);
      scene.add(emeraldBackLight);

      if (!isSoftwareGl) {
        RectAreaLightUniformsLib.init();
        const softbox = new THREE.RectAreaLight(0xffffff, 2.4, 7.0, 2.8);
        softbox.position.set(0, 4.8, 3.2);
        softbox.lookAt(0, 0.4, 0);
        scene.add(softbox);
      }

      // Dark Reflective Glass Floor Plane
      const floorGeo = new THREE.PlaneGeometry(36, 36);
      floorGeo.rotateX(-Math.PI / 2);
      const floorMat = new THREE.MeshStandardMaterial({
        color: 0x070b12,
        roughness: 0.18,
        metalness: 0.72,
        envMapIntensity: 0.85,
      });
      const floorMesh = new THREE.Mesh(floorGeo, floorMat);
      floorMesh.position.y = -1.65;
      floorMesh.receiveShadow = true;
      scene.add(floorMesh);

      // Subtle Volumetric Radial Floor Glow beneath architectural logo
      floorGlowTex = createFloorGlowTexture();
      const floorGlowGeo = new THREE.PlaneGeometry(9.5, 9.5);
      floorGlowGeo.rotateX(-Math.PI / 2);
      const floorGlowMat = new THREE.MeshBasicMaterial({
        map: floorGlowTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const floorGlowMesh = new THREE.Mesh(floorGlowGeo, floorGlowMat);
      floorGlowMesh.position.y = -1.63;
      scene.add(floorGlowMesh);

      // Animated Floor Circuit Trace Lines
      const { lineGroup, traceLines, viaMat } = buildFloorCircuitTraces();
      scene.add(lineGroup);

      // User's Modern Academy Architectural 3D Logo (scaled to fit hero frame with classical depth)
      const logoGroup = buildModernAcademyArchitecturalLogo();
      logoGroup.scale.setScalar(0.255);
      logoGroup.position.set(0, 0.72, 0);
      scene.add(logoGroup);

      // Stylized 180 x 125 mm PCB Wireframe Silhouette behind architectural logo (3.0s - 4.2s)
      const {
        group: pcbGroup,
        edgeMat: pcbEdgeMat,
        detailMat: pcbDetailMat,
        substrateMat: pcbSubMat,
      } = buildPcbSilhouette180x125();
      pcbGroup.position.set(0, 0.68, -2.2);
      pcbGroup.rotation.x = -0.68;
      scene.add(pcbGroup);

      // Fine Floating Metallic Dust Particles
      const particleCount = 220;
      const pPositions = new Float32Array(particleCount * 3);
      const pColors = new Float32Array(particleCount * 3);
      const blueTint = new THREE.Color(0x60a5fa);
      const coolColor = new THREE.Color(0x94a3b8);
      const emeraldColor = new THREE.Color(0x34d399);

      for (let i = 0; i < particleCount; i++) {
        pPositions[i * 3] = (Math.random() - 0.5) * 14;
        pPositions[i * 3 + 1] = (Math.random() - 0.5) * 6.5 + 0.4;
        pPositions[i * 3 + 2] = (Math.random() - 0.5) * 9 - 1.0;

        const c = i % 5 === 0 ? blueTint : i % 7 === 0 ? emeraldColor : coolColor;
        pColors[i * 3] = c.r;
        pColors[i * 3 + 1] = c.g;
        pColors[i * 3 + 2] = c.b;
      }

      const particleGeo = new THREE.BufferGeometry();
      particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
      particleGeo.setAttribute('color', new THREE.BufferAttribute(pColors, 3));

      particleTex = createParticleTexture();
      const particleMat = new THREE.PointsMaterial({
        size: 0.065,
        map: particleTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const particles = new THREE.Points(particleGeo, particleMat);
      scene.add(particles);

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      resizeHandler = () => {
        if (!mountEl || !renderer) return;
        const w = mountEl.clientWidth || window.innerWidth;
        const h = mountEl.clientHeight || window.innerHeight;
        camera.aspect = w / Math.max(1, h);
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener('resize', resizeHandler);

      let currentPhase: 'traces' | 'typography' | 'pcb' | 'dissolve' = 'traces';
      const startTimeMs = performance.now();

      const afterDraw = (cb: () => void) => {
        if (disposed || !renderer) return;
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (gl && typeof gl.fenceSync === 'function') {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (disposed) {
              if (sync) gl.deleteSync(sync);
              return;
            }
            const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
            if (status === gl.UNSIGNALED) {
              frameId = window.setTimeout(poll, 5);
            } else {
              if (sync) gl.deleteSync(sync);
              frameId = window.setTimeout(cb, 80);
            }
          };
          frameId = window.setTimeout(poll, 5);
        } else {
          frameId = window.setTimeout(cb, 80);
        }
      };

      const tick = () => {
        if (disposed || !renderer || !scene) return;

        const t = (performance.now() - startTimeMs) / 1000;

        const nextPhase =
          t >= 4.2 ? 'dissolve' : t >= 3.0 ? 'pcb' : t >= 1.4 ? 'typography' : 'traces';
        if (nextPhase !== currentPhase) {
          currentPhase = nextPhase;
          setPhase(nextPhase);
        }

        // 0.0s – 1.4s: Circuit traces illuminate on glass floor + Modern Academy 3D architectural logo pivots into 3/4 hero angle
        const traceProgress = easeOutCubic(t / 1.35);
        for (let i = 0; i < traceLines.length; i++) {
          const item = traceLines[i];
          item.line.geometry.setDrawRange(0, Math.floor(item.totalVerts * traceProgress));
        }
        viaMat.opacity = easeOutCubic((t - 0.55) / 0.75) * 0.72;
        floorGlowMat.opacity = easeOutCubic(t / 1.2) * 0.92;

        // Specular light sweep across columns, pediment bevels, and calligraphic halo
        const lightSweep = easeInOutCubic(t / 2.6);
        keyLight.position.x = THREE.MathUtils.lerp(-5.2, 4.8, lightSweep);
        keyLight.position.y = THREE.MathUtils.lerp(5.2, 3.4, lightSweep);

        const introRotProgress = easeOutCubic(t / 1.5);
        const baseRotY = THREE.MathUtils.lerp(-0.56, -0.14, introRotProgress);
        const gentleSwayY = t > 1.4 ? Math.sin((t - 1.4) * 0.7) * 0.14 : 0;
        logoGroup.rotation.y = baseRotY + gentleSwayY;
        logoGroup.rotation.x = THREE.MathUtils.lerp(0.18, 0.04, introRotProgress);

        particles.rotation.y = t * 0.035;
        particles.position.y = Math.sin(t * 0.6) * 0.08;

        // 3.0s – 4.2s: 180x125mm PCB wireframe aligns horizontally behind the Modern Academy logo + Z-axis push
        const pcbPhase = easeInOutCubic((t - 3.0) / 1.15);
        pcbEdgeMat.opacity = pcbPhase * 0.72;
        pcbDetailMat.opacity = pcbPhase * 0.55;
        pcbSubMat.opacity = pcbPhase * 0.26;
        pcbGroup.rotation.x = THREE.MathUtils.lerp(-0.62, 0.0, pcbPhase);
        pcbGroup.position.z = THREE.MathUtils.lerp(-2.4, -1.15, pcbPhase);

        const introZoom = easeOutCubic(t / 1.6);
        const finalPush = easeInOutCubic((t - 3.0) / 1.75);
        camera.position.x = THREE.MathUtils.lerp(0.65, 0.0, introZoom);
        camera.position.y = THREE.MathUtils.lerp(0.95, 0.58, introZoom) - finalPush * 0.06;
        camera.position.z = THREE.MathUtils.lerp(8.5, 6.7, introZoom) - finalPush * 2.05;
        camera.lookAt(_lookTarget);

        logoGroup.position.y = 0.72 + Math.sin(t * 1.3) * 0.02 + finalPush * 0.1;

        renderer.render(scene, camera);

        if (t >= TOTAL_DURATION_S) {
          if (!finishedRef.current) {
            finishedRef.current = true;
            onCompleteRef.current();
          }
          return;
        }

        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = window.requestAnimationFrame(tick);
        }
      };

      tick();
    }

    void bootScene();

    return () => {
      cancelled = true;
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      if (resizeHandler) window.removeEventListener('resize', resizeHandler);
      if (renderer && contextLostHandler) {
        renderer.domElement.removeEventListener('webglcontextlost', contextLostHandler, false);
      }

      if (scene) {
        scene.traverse((obj) => {
          if (
            obj instanceof THREE.Mesh ||
            obj instanceof THREE.Line ||
            obj instanceof THREE.LineSegments ||
            obj instanceof THREE.Points
          ) {
            obj.geometry?.dispose();
            const mat = obj.material;
            if (Array.isArray(mat)) {
              mat.forEach((m) => {
                if ('map' in m && m.map instanceof THREE.Texture) m.map.dispose();
                m.dispose();
              });
            } else if (mat) {
              if ('map' in mat && mat.map instanceof THREE.Texture) mat.map.dispose();
              mat.dispose();
            }
          }
        });
        scene.environment = null;
      }

      floorGlowTex?.dispose();
      particleTex?.dispose();
      envRT?.dispose();
      if (renderer) {
        renderer.dispose();
        if (renderer.domElement.parentNode === mountEl) {
          mountEl.removeChild(renderer.domElement);
        }
      }
    };
  }, [prefersReducedMotion, webglFallback]);

  const showTypography =
    phase === 'typography' || phase === 'pcb' || phase === 'dissolve' || prefersReducedMotion || webglFallback;
  const isDissolving = phase === 'dissolve' || skipping;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Modern Academy 0-100 BCD Up/Down Counter 3D Launch Sequence"
      className={`fixed inset-0 z-50 overflow-hidden bg-[#06090F] text-slate-100 select-none transition-all duration-500 ease-out ${
        isDissolving ? 'opacity-0 scale-[1.03] pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Isolated WebGL canvas container */}
      {!prefersReducedMotion && !webglFallback ? (
        <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#06090F]">
          <div className="mb-6">
            <AcademyLogoMark logoDataUrl={logoDataUrl} size="lg" alt="Modern Academy Emblem" />
          </div>
        </div>
      )}

      {/* Top-Right Skip Intro [ESC] button */}
      <div className="absolute top-5 right-6 z-20 flex items-center gap-3" dir="ltr">
        <button
          type="button"
          onClick={triggerExit}
          className="px-3 py-1.5 rounded-[2px] bg-[#0C111B]/90 border border-white/[0.14] font-mono text-[11px] uppercase tracking-[0.12em] text-slate-200 hover:text-amber-300 hover:border-amber-400/50 transition-colors cursor-pointer"
        >
          Skip Intro <span className="text-slate-500 ms-1">[ESC]</span>
        </button>
      </div>

      {/* Subtle Top-Left Hardware Spec Stamp */}
      <div
        dir="ltr"
        className="absolute top-6 left-6 z-20 hidden sm:flex items-center gap-2.5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-slate-400"
      >
        <span className="text-amber-400/90">FR-4 · 180 × 125 mm</span>
        <span className="hairline-sep" aria-hidden="true" />
        <span>85 THT PARTS</span>
        <span className="hairline-sep" aria-hidden="true" />
        <span>5.00V CMOS/TTL</span>
      </div>

      {/* Choreographed Editorial Typography Overlay */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[6.5vh] z-10 flex flex-col items-center text-center px-6">
        <div className="max-w-3xl w-full flex flex-col items-center">
          <p
            dir="ltr"
            className={`font-mono text-[10.5px] sm:text-[11px] uppercase text-amber-400/95 transition-all duration-700 ease-out ${
              showTypography
                ? 'opacity-100 translate-y-0 tracking-[0.18em]'
                : 'opacity-0 translate-y-3 tracking-[0.28em]'
            }`}
          >
            MODERN ACADEMY FOR ENGINEERING &amp; TECHNOLOGY · ELECTRICAL ENGINEERING DEPARTMENT
          </p>

          <p
            dir="rtl"
            className={`mt-1.5 font-arabic text-sm sm:text-base font-medium text-slate-300 transition-all duration-700 delay-150 ease-out ${
              showTypography ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
            }`}
          >
            الأكاديمية الحديثة للهندسة والتكنولوجيا — قسم الهندسة الكهربائية
          </p>

          <div
            aria-hidden="true"
            className={`my-3 h-[1px] bg-gradient-to-r from-transparent via-amber-400/60 to-transparent transition-all duration-700 delay-200 ease-out ${
              showTypography ? 'w-44 opacity-100' : 'w-8 opacity-0'
            }`}
          />

          <h1
            dir="ltr"
            className={`font-display text-2xl sm:text-4xl md:text-[42px] font-bold text-slate-50 leading-tight transition-all duration-700 delay-300 ease-out ${
              showTypography
                ? 'opacity-100 translate-y-0 tracking-[-0.02em]'
                : 'opacity-0 translate-y-4 tracking-[0.04em]'
            }`}
          >
            0–100 BCD UP/DOWN COUNTER
          </h1>

          <p
            dir="ltr"
            className={`mt-2 font-mono text-xs sm:text-[13px] uppercase text-slate-300 tracking-[0.08em] tabular-nums transition-all duration-700 delay-[420ms] ease-out ${
              showTypography ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
            }`}
          >
            DESIGNED BY{' '}
            <span className="text-amber-300 font-semibold">MUHAMMAD MAHRAN</span>{' '}
            <span className="text-slate-200">(TH-3/4260005)</span>
          </p>
        </div>
      </div>

      {/* Slim bottom timeline progress hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-white/[0.06] z-20"
      >
        <div
          className={`h-full bg-gradient-to-r from-emerald-500/80 via-amber-400 to-amber-300 transition-all ease-linear ${
            prefersReducedMotion || webglFallback ? 'duration-[1200ms]' : 'duration-[4800ms]'
          }`}
          style={{ width: phase === 'traces' ? '28%' : phase === 'typography' ? '64%' : phase === 'pcb' ? '92%' : '100%' }}
        />
      </div>
    </div>
  );
};
