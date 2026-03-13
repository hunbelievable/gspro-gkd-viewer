import type { GKDCourse, GKDHole, Vec3 } from '../types/gkd';

export function parseGKD(text: string): GKDCourse {
  const data = JSON.parse(text) as GKDCourse;
  return data;
}

/** Returns all x/z coordinates from the entire course for bounding box calc */
export function getAllCoords(course: GKDCourse): Vec3[] {
  const pts: Vec3[] = [];

  course.pOOB.coords.forEach(p => pts.push(p));
  course.Hazards.forEach(h => h.coords.forEach(p => pts.push(p)));
  course.Holes.forEach(hole => {
    hole.Tees.forEach(t => { if (t.Position) pts.push(t.Position); });
    hole.Pins.forEach(p => pts.push(p.Position));
  });

  return pts;
}

export interface BoundingBox {
  minX: number; maxX: number;
  minZ: number; maxZ: number;
  width: number; height: number;
}

export function getBoundingBox(coords: Vec3[]): BoundingBox {
  let minX = Infinity, maxX = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;

  for (const p of coords) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.z < minZ) minZ = p.z;
    if (p.z > maxZ) maxZ = p.z;
  }

  return { minX, maxX, minZ, maxZ, width: maxX - minX, height: maxZ - minZ };
}

/** Build a coordinate transformer: game (x,z) → SVG (px, py) */
export function makeTransform(
  bbox: BoundingBox,
  svgWidth: number,
  svgHeight: number,
  padding = 40,
) {
  const scaleX = (svgWidth - padding * 2) / bbox.width;
  const scaleZ = (svgHeight - padding * 2) / bbox.height;
  const scale = Math.min(scaleX, scaleZ);

  const offsetX = padding + (svgWidth - padding * 2 - bbox.width * scale) / 2;
  const offsetZ = padding + (svgHeight - padding * 2 - bbox.height * scale) / 2;

  return (p: Vec3): [number, number] => [
    offsetX + (p.x - bbox.minX) * scale,
    offsetZ + (p.z - bbox.minZ) * scale,
  ];
}

/**
 * Like makeTransform but computes an SVG height that fits the hole's
 * aspect ratio. Optionally pass teePos + greenPos so the hole is
 * auto-rotated to run left-to-right (tee on left, green on right).
 */
export function makeAdaptiveTransform(
  bbox: BoundingBox,
  svgWidth: number,
  padding = 60,
  teePos?: Vec3 | null,
  greenPos?: Vec3 | null,
): { transform: (p: Vec3) => [number, number]; svgHeight: number } {
  // Rotate when hole runs more along Z than X (portrait → landscape)
  const rotated = bbox.height > bbox.width;

  const effectiveW = rotated ? bbox.height : bbox.width;  // long axis
  const effectiveH = rotated ? bbox.width  : bbox.height; // short axis

  const innerW = svgWidth - padding * 2;
  const scale  = innerW / effectiveW;
  const svgHeight = Math.round(effectiveH * scale + padding * 2);

  // Flip so tee is on the left (smaller screen-x)
  let flipH = false;
  if (teePos && greenPos) {
    const teeH  = rotated ? teePos.z  : teePos.x;
    const greenH = rotated ? greenPos.z : greenPos.x;
    if (teeH > greenH) flipH = true;
  }

  return {
    svgHeight,
    transform: (p: Vec3): [number, number] => {
      const hRaw = rotated ? (p.z - bbox.minZ) : (p.x - bbox.minX);
      const vRaw = rotated ? (p.x - bbox.minX) : (p.z - bbox.minZ);
      const h = flipH ? effectiveW - hRaw : hRaw;
      return [padding + h * scale, padding + vRaw * scale];
    },
  };
}

export function holeCenter(hole: GKDHole): Vec3 | null {
  const gc = hole.Tees.find(t => t.TeeType === 'GreenCenterPoint');
  return gc?.Position ?? null;
}

export function holeTeePosition(hole: GKDHole, preferredTee = 'Blue'): Vec3 | null {
  const tee = hole.Tees.find(t => t.TeeType === preferredTee && t.Position);
  if (tee?.Position) return tee.Position;
  // fallback: first tee with a position that's a real tee box
  const fallback = hole.Tees.find(
    t => t.Position && !['AimPoint1', 'AimPoint2', 'GreenCenterPoint'].includes(t.TeeType)
  );
  return fallback?.Position ?? null;
}

export function polylinePoints(pts: [number, number][]): string {
  return pts.map(([x, y]) => `${x},${y}`).join(' ');
}

export function polygonPoints(coords: Vec3[], transform: (p: Vec3) => [number, number]): string {
  return coords.map(transform).map(([x, y]) => `${x},${y}`).join(' ');
}
