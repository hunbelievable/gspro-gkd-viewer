import type { RoundData, HoleShots, ShotEntry, LandingZone } from '../types/shots';
import type { GKDHole } from '../types/gkd';

/** 1 yard = 0.9144 metres (GKD's native unit) */
export const YARDS_TO_M = 0.9144;

const ZONE_MAP: Record<string, LandingZone> = {
  fairway:      'fairway',
  rough:        'rough',
  semirough:    'semirough',
  'semi-rough': 'semirough',
  'semi rough': 'semirough',
  sand:         'sand',
  bunker:       'sand',
  green:        'green',
  pinestraw:    'pinestraw',
  water:        'water',
  hazard:       'water',
};

function normalizeZone(raw: string): LandingZone {
  return ZONE_MAP[raw.toLowerCase().trim()] ?? 'rough';
}

/**
 * Parse the SGT "Shot Data" page text into structured RoundData.
 * Handles the raw page-text format (collapsed whitespace) from get_page_text.
 */
export function parseSGTText(
  text: string,
  player = 'Unknown',
  teeType = 'White',
): RoundData {
  // Collapse all whitespace to single spaces for uniform token parsing
  const flat = text.replace(/\s+/g, ' ').trim();

  const startIdx = flat.search(/HOLE\s+\d+\s+PAR\s+\d+/i);
  if (startIdx < 0) throw new Error('No hole data found — make sure you pasted the Shot Data tab content');

  const body = flat.slice(startIdx);

  // Split into per-hole segments using a lookahead on "HOLE N PAR M"
  const segments = body.split(/(?=HOLE\s+\d+\s+PAR\s+\d+)/i).filter(Boolean);

  const holes: HoleShots[] = [];

  for (const seg of segments) {
    const header = seg.match(/^HOLE\s+(\d+)\s+PAR\s+(\d+)/i);
    if (!header) continue;

    const holeNum = parseInt(header[1]);
    const par     = parseInt(header[2]);
    const rest    = seg.slice(header[0].length);

    const shots: ShotEntry[] = [];

    // Full shot: "N travel yds to zone, remain yds/ft to hole"
    const shotRe = /(\d+)\s+(\d+(?:\.\d+)?)\s+yds?\s+to\s+(\w+)\s*,\s*(\d+(?:\.\d+)?)\s+(yds?|ft)\s+to\s+hole/gi;
    // Auto-putt: "N Auto-putt"
    const puttRe = /(\d+)\s+auto-?putt/gi;

    let m: RegExpExecArray | null;

    while ((m = shotRe.exec(rest)) !== null) {
      const n          = parseInt(m[1]);
      const travelYds  = parseFloat(m[2]);
      const zone       = normalizeZone(m[3]);
      const remainVal  = parseFloat(m[4]);
      const unit       = m[5].toLowerCase();
      const remainYds  = unit.startsWith('ft') ? remainVal / 3 : remainVal;
      const remainFt   = unit.startsWith('ft') ? remainVal : undefined;
      shots.push({ n, zone, travelYds, remainYds, remainFt, isPutt: false });
    }

    while ((m = puttRe.exec(rest)) !== null) {
      shots.push({ n: parseInt(m[1]), zone: 'putt', travelYds: 0, remainYds: 0, isPutt: true });
    }

    shots.sort((a, b) => a.n - b.n);
    const score = Math.max(...shots.map(s => s.n), 0);
    holes.push({ hole: holeNum, par, shots, score });
  }

  holes.sort((a, b) => a.hole - b.hole);

  if (holes.length === 0) throw new Error('No holes parsed — check the pasted text format');

  return { player, course: '', teeType, holes };
}

export interface ShotPosition {
  shot: ShotEntry;
  x: number;
  z: number;
}

/**
 * Compute GKD-coordinate positions for each shot on a hole.
 * Shots are placed along the tee→pin centerline at distance `remainYds` from the pin.
 */
export function getShotPositions(
  holeShots: HoleShots,
  hole: GKDHole,
  teeType: string,
): Array<ShotPosition | null> {
  const pin =
    hole.Tees.find(t => t.TeeType === 'GreenCenterPoint')?.Position ??
    hole.Pins[0]?.Position;

  const teePos =
    hole.Tees.find(t => t.TeeType === teeType)?.Position ??
    hole.Tees.find(t => t.TeeType === 'Blue')?.Position ??
    hole.Tees.find(t => t.TeeType === 'White')?.Position;

  if (!pin || !teePos) return holeShots.shots.map(() => null);

  // Unit vector from pin toward tee (shots are placed along this axis)
  const dx   = teePos.x - pin.x;
  const dz   = teePos.z - pin.z;
  const dist = Math.sqrt(dx * dx + dz * dz);
  if (dist === 0) return holeShots.shots.map(() => null);

  const nx = dx / dist;
  const nz = dz / dist;

  return holeShots.shots.map(shot => {
    if (shot.isPutt) return { shot, x: pin.x, z: pin.z };
    const remainM = shot.remainYds * YARDS_TO_M;
    return { shot, x: pin.x + remainM * nx, z: pin.z + remainM * nz };
  });
}
