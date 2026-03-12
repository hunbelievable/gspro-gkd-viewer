import { useMemo, useState } from 'react';
import type { GKDCourse } from '../types/gkd';
import {
  getAllCoords, getBoundingBox, makeTransform,
  polygonPoints, holeCenter, holeTeePosition,
} from '../utils/parser';

interface Props {
  course: GKDCourse;
  onSelectHole: (n: number) => void;
  selectedHole: number | null;
}

const MAP_W = 900;
const MAP_H = 700;

export function CourseMap({ course, onSelectHole, selectedHole }: Props) {
  const [hoveredHole, setHoveredHole] = useState<number | null>(null);

  const { transform } = useMemo(() => {
    const coords = getAllCoords(course);
    const bbox = getBoundingBox(coords);
    const transform = makeTransform(bbox, MAP_W, MAP_H, 50);
    return { transform };
  }, [course]);

  const oobPoints = useMemo(
    () => polygonPoints(course.pOOB.coords, transform),
    [course, transform],
  );

  const hazardPolygons = useMemo(
    () => course.Hazards.map(h => polygonPoints(h.coords, transform)),
    [course, transform],
  );

  return (
    <svg
      viewBox={`0 0 ${MAP_W} ${MAP_H}`}
      className="course-map"
      style={{ width: '100%', maxWidth: MAP_W, height: 'auto' }}
    >
      {/* Background */}
      <rect width={MAP_W} height={MAP_H} fill="#1a2e1a" />

      {/* OOB boundary */}
      <polygon
        points={oobPoints}
        fill="#2d4a2d"
        stroke="#4a7a4a"
        strokeWidth={1.5}
      />

      {/* Hazards */}
      {hazardPolygons.map((pts, i) => (
        <polygon
          key={i}
          points={pts}
          fill="#1e3a5f"
          stroke="#3b82f6"
          strokeWidth={1}
          opacity={0.85}
        />
      ))}

      {/* Hole lines (tee → green) and labels */}
      {course.Holes.map(hole => {
        const tee = holeTeePosition(hole);
        const green = holeCenter(hole);
        if (!tee || !green) return null;

        const [tx, ty] = transform(tee);
        const [gx, gy] = transform(green);
        const isSelected = selectedHole === hole.HoleNumber;
        const isHovered = hoveredHole === hole.HoleNumber;

        // Aim points
        const aim1 = hole.Tees.find(t => t.TeeType === 'AimPoint1')?.Position;
        const aim2 = hole.Tees.find(t => t.TeeType === 'AimPoint2')?.Position;

        const pathPts: [number, number][] = [
          [tx, ty],
          ...(aim1 ? [transform(aim1)] : []),
          ...(aim2 ? [transform(aim2)] : []),
          [gx, gy],
        ];
        const pathD = pathPts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x},${y}`).join(' ');

        return (
          <g
            key={hole.HoleNumber}
            onClick={() => onSelectHole(hole.HoleNumber)}
            onMouseEnter={() => setHoveredHole(hole.HoleNumber)}
            onMouseLeave={() => setHoveredHole(null)}
            style={{ cursor: 'pointer' }}
          >
            {/* Shot line */}
            <path
              d={pathD}
              fill="none"
              stroke={isSelected ? '#fbbf24' : isHovered ? '#86efac' : '#6b8f6b'}
              strokeWidth={isSelected ? 2 : 1}
              strokeDasharray={isSelected ? 'none' : '4,3'}
              opacity={0.7}
            />

            {/* Tee box */}
            <rect
              x={tx - 5} y={ty - 5} width={10} height={10}
              fill={isSelected ? '#fbbf24' : '#e5e7eb'}
              stroke="#fff" strokeWidth={0.5}
              rx={1}
            />

            {/* Green circle */}
            <circle
              cx={gx} cy={gy} r={isSelected ? 8 : 6}
              fill={isSelected ? '#fbbf24' : '#22c55e'}
              stroke="#fff" strokeWidth={1}
            />

            {/* Aim points */}
            {aim1 && (() => { const [ax, ay] = transform(aim1); return (
              <circle cx={ax} cy={ay} r={3} fill="#f97316" opacity={0.8} />
            );})()}
            {aim2 && (() => { const [ax, ay] = transform(aim2); return (
              <circle cx={ax} cy={ay} r={3} fill="#f97316" opacity={0.8} />
            );})()}

            {/* Hole number */}
            <text
              x={gx}
              y={gy + 1}
              textAnchor="middle"
              dominantBaseline="middle"
              fill={isSelected ? '#1a1a1a' : '#fff'}
              fontSize={isSelected ? 9 : 7}
              fontWeight="bold"
              fontFamily="monospace"
              pointerEvents="none"
            >
              {hole.HoleNumber}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
