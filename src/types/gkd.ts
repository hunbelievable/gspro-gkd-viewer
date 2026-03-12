export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface GKDPolygon {
  pointCount: number;
  coords: Vec3[];
}

export interface GKDHazard extends GKDPolygon {
  DZpos: Vec3;
  freeDrop: boolean;
  innerOOB: boolean;
  noAIL: boolean;
  hasDZ: boolean;
  islandGreen: boolean;
}

export interface GKDTee {
  TeeType: TeeType;
  Enabled: boolean;
  Distance: number;
  Position: Vec3 | null;
}

export interface GKDPin {
  Day: 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';
  Position: Vec3;
}

export interface GKDHole {
  Enabled: boolean;
  HoleNumber: number;
  Par: number;
  Index: number;
  Tees: GKDTee[];
  Pins: GKDPin[];
}

export interface GKDTeeDistance {
  TeeType: TeeType;
  Enabled: boolean;
  Distance: number;
  Position: Vec3 | null;
}

export interface GKDCourse {
  gkversion: number;
  CourseName: string;
  Location: string;
  CityTown: string;
  StateCountyProvince: string;
  Country: string;
  CourseLat: number;
  CourseLong: number;
  Designer: string;
  CourseInfo?: string;
  unitOfMeasure: number; // 1 = meters, 2 = yards
  altitudeV2: number;
  DifficultyRating: number;
  CoursePar?: number;
  hazardCount: number;
  teeTypeCount: number;
  pOOB: GKDPolygon;
  Holes: GKDHole[];
  Hazards: GKDHazard[];
  TeeTypeTotalDistance: GKDTeeDistance[];
  // Score ratings
  BlackSR?: string;
  WhiteSR?: string;
  GreenSR?: string;
  BlueSR?: string;
  YellowSR?: string;
  RedSR?: string;
  JuniorSR?: string;
  PAR3SR?: string;
}

export type TeeType =
  | 'Black'
  | 'White'
  | 'Green'
  | 'Blue'
  | 'Yellow'
  | 'Red'
  | 'Junior'
  | 'Par3'
  | 'AimPoint1'
  | 'AimPoint2'
  | 'GreenCenterPoint';

export const TEE_COLORS: Record<string, string> = {
  Black: '#1a1a1a',
  White: '#f0f0f0',
  Green: '#22c55e',
  Blue: '#3b82f6',
  Yellow: '#eab308',
  Red: '#ef4444',
  Junior: '#f97316',
  Par3: '#a855f7',
};

export const STANDARD_TEES: TeeType[] = [
  'Black', 'White', 'Green', 'Blue', 'Yellow', 'Red', 'Junior', 'Par3',
];
