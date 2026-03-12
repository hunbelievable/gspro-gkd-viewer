import { useMemo, useState } from 'react';
import type { GKDCourse, TeeType } from '../types/gkd';
import { TEE_COLORS, STANDARD_TEES } from '../types/gkd';
import {
  getBoundingBox, makeAdaptiveTransform, polygonPoints, polylinePoints,
} from '../utils/parser';
import type { Vec3 } from '../types/gkd';

interface Props {
  course: GKDCourse;
  holeNumber: number;
  onClose: () => void;
}

const DETAIL_W = 600;

const PIN_COLORS: Record<string, string> = {
  Thursday: '#facc15',
  Friday:   '#f97316',
  Saturday: '#a78bfa',
  Sunday:   '#f43f5e',
};

export function HoleDetail({ course, holeNumber, onClose }: Props) {
  const hole = course.Holes.find(h => h.HoleNumber === holeNumber)!;
  const [activeTees, setActiveTees] = useState<Set<TeeType>>(new Set(['Blue', 'Red']));
  const [showPins, setShowPins] = useState(true);
  const [showAimPoints, setShowAimPoints] = useState(true);

  const toggleTee = (tee: TeeType) => {
    setActiveTees(prev => {
      const next = new Set(prev);
      next.has(tee) ? next.delete(tee) : next.add(tee);
      return next;
    });
  };

  const { transform, svgHeight } = useMemo(() => {
    const pts: Vec3[] = [];
    hole.Tees.forEach(t => { if (t.Position) pts.push(t.Position); });
    hole.Pins.forEach(p => pts.push(p.Position));
    const bbox = getBoundingBox(pts);
    return makeAdaptiveTransform(bbox, DETAIL_W, 60);
  }, [hole]);

  // Nearby hazards
  const nearbyHazards = useMemo(() => {
    const pts: Vec3[] = [];
    hole.Tees.forEach(t => { if (t.Position) pts.push(t.Position); });
    hole.Pins.forEach(p => pts.push(p.Position));
    const holeBbox = getBoundingBox(pts);
    const margin = 60;
    return course.Hazards.filter(h =>
      h.coords.some(c =>
        c.x >= holeBbox.minX - margin && c.x <= holeBbox.maxX + margin &&
        c.z >= holeBbox.minZ - margin && c.z <= holeBbox.maxZ + margin
      )
    );
  }, [hole, course]);

  const greenCenter = hole.Tees.find(t => t.TeeType === 'GreenCenterPoint')?.Position;
  const aim1 = hole.Tees.find(t => t.TeeType === 'AimPoint1')?.Position;
  const aim2 = hole.Tees.find(t => t.TeeType === 'AimPoint2')?.Position;

  const activeTeePositions = STANDARD_TEES
    .filter(tt => activeTees.has(tt))
    .map(tt => ({ type: tt, pos: hole.Tees.find(t => t.TeeType === tt)?.Position ?? null }))
    .filter(t => t.pos !== null) as { type: TeeType; pos: Vec3 }[];

  // Draw shot line from furthest active tee → aim points → green
  const furthestTee = activeTeePositions[0]?.pos ?? null;

  return (
    <div className="hole-detail">
      <div className="hole-detail__header">
        <div>
          <h2>Hole {hole.HoleNumber}</h2>
          <span className="hole-detail__meta">
            Par {hole.Par} · Index {hole.Index}
          </span>
        </div>
        <button className="hole-detail__close" onClick={onClose}>✕</button>
      </div>

      {/* Tee distance table */}
      <div className="tee-table">
        {STANDARD_TEES.map(tt => {
          const tee = hole.Tees.find(t => t.TeeType === tt);
          if (!tee || !tee.Position) return null;
          const dist = Math.round(tee.Distance);
          const isActive = activeTees.has(tt);
          return (
            <button
              key={tt}
              className={`tee-chip ${isActive ? 'tee-chip--active' : ''}`}
              style={{ '--tee-color': TEE_COLORS[tt] } as React.CSSProperties}
              onClick={() => toggleTee(tt)}
            >
              <span className="tee-chip__dot" />
              <span className="tee-chip__name">{tt}</span>
              <span className="tee-chip__dist">{dist > 0 ? `${dist}y` : '—'}</span>
            </button>
          );
        })}
      </div>

      {/* Toggle controls */}
      <div className="detail-controls">
        <button
          className={`ctrl-btn ${showAimPoints ? 'ctrl-btn--on' : ''}`}
          onClick={() => setShowAimPoints(v => !v)}
        >
          Aim Points
        </button>
        <button
          className={`ctrl-btn ${showPins ? 'ctrl-btn--on' : ''}`}
          onClick={() => setShowPins(v => !v)}
        >
          Pins
        </button>
      </div>

      {/* SVG hole map */}
      <svg
        viewBox={`0 0 ${DETAIL_W} ${svgHeight}`}
        className="hole-map"
        style={{ width: '100%', height: 'auto' }}
      >
        <rect width={DETAIL_W} height={svgHeight} fill="#1a2e1a" rx={8} />

        {/* Nearby hazards */}
        {nearbyHazards.map((h, i) => (
          <polygon
            key={i}
            points={polygonPoints(h.coords, transform)}
            fill={h.islandGreen ? '#22c55e' : '#1e3a5f'}
            stroke={h.islandGreen ? '#86efac' : '#3b82f6'}
            strokeWidth={1.5}
            opacity={0.9}
          />
        ))}

        {/* Shot line */}
        {furthestTee && greenCenter && (() => {
          const pts: [number, number][] = [
            transform(furthestTee),
            ...(showAimPoints && aim1 ? [transform(aim1)] : []),
            ...(showAimPoints && aim2 ? [transform(aim2)] : []),
            transform(greenCenter),
          ];
          return (
            <polyline
              points={polylinePoints(pts)}
              fill="none"
              stroke="#fbbf24"
              strokeWidth={1.5}
              strokeDasharray="6,4"
              opacity={0.6}
            />
          );
        })()}

        {/* Aim points */}
        {showAimPoints && aim1 && (() => {
          const [ax, ay] = transform(aim1);
          return (
            <g>
              <circle cx={ax} cy={ay} r={7} fill="#f97316" stroke="#fff" strokeWidth={1} />
              <text x={ax} y={ay} textAnchor="middle" dominantBaseline="middle"
                fill="#fff" fontSize={8} fontWeight="bold">A1</text>
            </g>
          );
        })()}
        {showAimPoints && aim2 && (() => {
          const [ax, ay] = transform(aim2);
          return (
            <g>
              <circle cx={ax} cy={ay} r={7} fill="#f97316" stroke="#fff" strokeWidth={1} />
              <text x={ax} y={ay} textAnchor="middle" dominantBaseline="middle"
                fill="#fff" fontSize={8} fontWeight="bold">A2</text>
            </g>
          );
        })()}

        {/* Green center */}
        {greenCenter && (() => {
          const [gx, gy] = transform(greenCenter);
          return (
            <circle cx={gx} cy={gy} r={14} fill="#22c55e" stroke="#86efac" strokeWidth={2} opacity={0.9} />
          );
        })()}

        {/* Pins */}
        {showPins && hole.Pins.map(pin => {
          const [px, py] = transform(pin.Position);
          return (
            <g key={pin.Day}>
              <circle cx={px} cy={py} r={5} fill={PIN_COLORS[pin.Day]} stroke="#fff" strokeWidth={1} />
              <line x1={px} y1={py} x2={px} y2={py - 14} stroke={PIN_COLORS[pin.Day]} strokeWidth={1.5} />
            </g>
          );
        })}

        {/* Tee boxes */}
        {activeTeePositions.map(({ type, pos }) => {
          const [tx, ty] = transform(pos);
          const color = TEE_COLORS[type] ?? '#888';
          return (
            <g key={type}>
              <rect x={tx - 7} y={ty - 7} width={14} height={14}
                fill={color} stroke="#fff" strokeWidth={1} rx={2} />
              <text x={tx} y={ty} textAnchor="middle" dominantBaseline="middle"
                fill={type === 'White' || type === 'Yellow' ? '#000' : '#fff'}
                fontSize={7} fontWeight="bold">
                {type[0]}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Pin legend */}
      <div className="pin-legend">
        {hole.Pins.map(pin => (
          <span key={pin.Day} className="pin-legend__item">
            <span className="pin-legend__dot" style={{ background: PIN_COLORS[pin.Day] }} />
            {pin.Day}
          </span>
        ))}
      </div>
    </div>
  );
}
