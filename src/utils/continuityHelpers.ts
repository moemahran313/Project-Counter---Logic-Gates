import type { RoutedSegment, RoutedVia, WorldPad } from './pcbBoardData';

export interface TracedNetState {
  netName: string;
  sourcePin?: string;
}

export interface NetContinuityInfo {
  netName: string;
  pads: WorldPad[];
  vias: RoutedVia[];
  fcuCount: number;
  bcuCount: number;
  layerSummary: string;
}

export interface PickedNetFeature {
  kind: 'pad' | 'via' | 'trace';
  netName: string;
  sourcePin?: string;
  pad?: WorldPad;
  via?: RoutedVia;
  layer?: 'F.Cu' | 'B.Cu';
}

function getRefSortRank(ref: string): number {
  if (ref.startsWith('U')) return 1;
  if (ref.startsWith('DS')) return 2;
  if (ref.startsWith('SW') || ref.startsWith('BTN') || ref.startsWith('RV') || ref.startsWith('J')) return 3;
  if (ref.startsWith('LED')) return 4;
  if (ref.startsWith('F') || ref.startsWith('D')) return 5;
  if (ref.startsWith('R')) return 6;
  if (ref.startsWith('C')) return 7;
  return 8;
}

export function buildNetContinuityIndex(
  pads: WorldPad[],
  segments: RoutedSegment[],
  vias: RoutedVia[]
): Map<string, NetContinuityInfo> {
  const padMap = new Map<string, WorldPad[]>();
  for (const pad of pads) {
    if (!pad.net || pad.ref.startsWith('H')) continue;
    let list = padMap.get(pad.net);
    if (!list) {
      list = [];
      padMap.set(pad.net, list);
    }
    list.push(pad);
  }

  const viaMap = new Map<string, RoutedVia[]>();
  for (const via of vias) {
    if (!via.netName) continue;
    let list = viaMap.get(via.netName);
    if (!list) {
      list = [];
      viaMap.set(via.netName, list);
    }
    list.push(via);
  }

  const segCounts = new Map<string, { fcu: number; bcu: number }>();
  for (const seg of segments) {
    if (!seg.netName) continue;
    let entry = segCounts.get(seg.netName);
    if (!entry) {
      entry = { fcu: 0, bcu: 0 };
      segCounts.set(seg.netName, entry);
    }
    if (seg.layer === 'F.Cu') entry.fcu += 1;
    else entry.bcu += 1;
  }

  const allNetNames = new Set<string>([
    ...padMap.keys(),
    ...viaMap.keys(),
    ...segCounts.keys(),
  ]);

  const result = new Map<string, NetContinuityInfo>();
  for (const netName of allNetNames) {
    const netPads = (padMap.get(netName) ?? []).slice().sort((a, b) => {
      const rankDiff = getRefSortRank(a.ref) - getRefSortRank(b.ref);
      if (rankDiff !== 0) return rankDiff;
      const refDiff = a.ref.localeCompare(b.ref, undefined, { numeric: true });
      if (refDiff !== 0) return refDiff;
      return a.pin.localeCompare(b.pin, undefined, { numeric: true });
    });
    const netVias = viaMap.get(netName) ?? [];
    const counts = segCounts.get(netName) ?? { fcu: 0, bcu: 0 };

    let layerSummary = 'F.Cu';
    if (netName === 'GND') {
      layerSummary = counts.fcu > 0 ? 'F.Cu + B.Cu Pour' : 'B.Cu GND Pour';
    } else if (counts.fcu > 0 && counts.bcu > 0) {
      layerSummary = 'F.Cu + B.Cu';
    } else if (counts.bcu > 0) {
      layerSummary = 'B.Cu';
    } else if (counts.fcu > 0) {
      layerSummary = 'F.Cu';
    } else {
      layerSummary = 'Direct';
    }

    result.set(netName, {
      netName,
      pads: netPads,
      vias: netVias,
      fcuCount: counts.fcu,
      bcuCount: counts.bcu,
      layerSummary,
    });
  }

  return result;
}

export function formatContinuityPinChain(info: NetContinuityInfo, sourcePin?: string, maxShown = 5): string {
  const labels = info.pads.map((p) => `${p.ref}:${p.pin}`);
  if (labels.length === 0) return info.netName;

  // Put the clicked sourcePin first so the trace reads naturally from the probed pin outward
  let ordered = labels;
  if (sourcePin && labels.includes(sourcePin)) {
    ordered = [sourcePin, ...labels.filter((l) => l !== sourcePin)];
  }

  if (ordered.length <= maxShown) {
    return ordered.join(' → ');
  }
  const head = ordered.slice(0, maxShown).join(' · ');
  return `${head} +${ordered.length - maxShown}`;
}

export function pointToSegmentDistMm(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

/**
 * Picks the closest THT pin pad, plated via, or copper trace to a millimeter board coordinate.
 * Pad pitch on DIP/resistors is 2.54mm so a 1.35mm radius guarantees unambiguous single-pin selection.
 */
export function pickNearestNetFeature(
  mmX: number,
  mmY: number,
  pads: WorldPad[],
  vias: RoutedVia[],
  segments: RoutedSegment[],
  preferredLayer?: 'F.Cu' | 'B.Cu'
): PickedNetFeature | null {
  // 1. THT Component Pads (strictly bounded below half of 2.54mm pitch so adjacent DIP pins never collide)
  let bestPad: WorldPad | null = null;
  let bestPadDist = Infinity;
  for (const p of pads) {
    if (p.ref.startsWith('H')) continue;
    const hitR = Math.min(1.45, Math.max(1.12, p.size * 0.72));
    const d = Math.hypot(p.x - mmX, p.y - mmY);
    if (d <= hitR && d < bestPadDist) {
      bestPadDist = d;
      bestPad = p;
    }
  }
  if (bestPad) {
    return {
      kind: 'pad',
      netName: bestPad.net || '',
      sourcePin: `${bestPad.ref}:${bestPad.pin}`,
      pad: bestPad,
    };
  }

  // 2. Plated Vias
  let bestVia: RoutedVia | null = null;
  let bestViaDist = Infinity;
  for (const v of vias) {
    const d = Math.hypot(v.x - mmX, v.y - mmY);
    if (d <= 1.35 && d < bestViaDist) {
      bestViaDist = d;
      bestVia = v;
    }
  }
  if (bestVia && bestVia.netName) {
    return {
      kind: 'via',
      netName: bestVia.netName,
      via: bestVia,
    };
  }

  // 3. Routed Copper Traces (prefer visible face first)
  let bestSeg: RoutedSegment | null = null;
  let bestSegScore = Infinity;
  for (const seg of segments) {
    if (!seg.netName) continue;
    const d = pointToSegmentDistMm(mmX, mmY, seg.x1, seg.y1, seg.x2, seg.y2);
    const maxDist = Math.max(0.85, seg.width * 1.45);
    if (d <= maxDist) {
      const layerPenalty = preferredLayer && seg.layer !== preferredLayer ? 0.35 : 0;
      const score = d + layerPenalty;
      if (score < bestSegScore) {
        bestSegScore = score;
        bestSeg = seg;
      }
    }
  }
  if (bestSeg) {
    return {
      kind: 'trace',
      netName: bestSeg.netName,
      layer: bestSeg.layer,
    };
  }

  return null;
}
