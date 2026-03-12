export type LandingZone =
  | 'fairway' | 'rough' | 'semirough' | 'sand'
  | 'green' | 'pinestraw' | 'water' | 'putt';

export const ZONE_COLORS: Record<LandingZone, string> = {
  fairway:   '#22c55e',
  semirough: '#84cc16',
  rough:     '#4d7c0f',
  sand:      '#fbbf24',
  green:     '#4ade80',
  pinestraw: '#a16207',
  water:     '#3b82f6',
  putt:      '#a78bfa',
};

export const ZONE_LABELS: Record<LandingZone, string> = {
  fairway:   'FWY',
  semirough: 'S/R',
  rough:     'RGH',
  sand:      'SND',
  green:     'GRN',
  pinestraw: 'PST',
  water:     'H₂O',
  putt:      'PUTT',
};

export interface ShotEntry {
  n: number;
  zone: LandingZone;
  travelYds: number;
  remainYds: number;   // yards to hole after landing
  remainFt?: number;   // if original unit was feet
  isPutt: boolean;
}

export interface HoleShots {
  hole: number;
  par: number;
  shots: ShotEntry[];
  score: number;       // total strokes on the hole
}

export interface RoundData {
  player: string;
  course: string;
  teeType: string;     // 'White', 'Blue', etc.
  holes: HoleShots[];
}

/** Score relative to par → display string */
export function scoreToPar(score: number, par: number): string {
  const diff = score - par;
  if (diff <= -2) return String(diff);
  if (diff === -1) return '-1';
  if (diff === 0)  return 'E';
  if (diff > 0)    return `+${diff}`;
  return String(diff);
}

/** CSS class suffix for score colour */
export function scoreClass(score: number, par: number): string {
  const diff = score - par;
  if (diff <= -2) return 'eagle';
  if (diff === -1) return 'birdie';
  if (diff === 0)  return 'par';
  if (diff === 1)  return 'bogey';
  return 'double';
}
