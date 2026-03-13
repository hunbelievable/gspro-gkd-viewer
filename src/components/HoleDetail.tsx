import { useMemo, useState, useEffect } from 'react';
import type { GKDCourse, TeeType, Vec3 } from '../types/gkd';
import { TEE_COLORS, STANDARD_TEES } from '../types/gkd';
import type { RoundData } from '../types/shots';
import { ZONE_COLORS, ZONE_LABELS } from '../types/shots';
import type { ShotPosition } from '../utils/shotParser';
import {
  getBoundingBox, makeAdaptiveTransform, polygonPoints, polylinePoints,
} from '../utils/parser';
import { getShotPositions } from '../utils/shotParser';

interface Props {
  course: GKDCourse;
  holeNumber: number;
  onClose: () => void;
  roundData?: RoundData | null;
}

const DETAIL_W = 600;

const PIN_COLORS: Record<string, string> = {
  Thursday: '#facc15',
  Friday:   '#f97316',
  Saturday: '#a78bfa',
  Sunday:   '#f43f5e',
};

export function HoleDetail({ course, holeNumber, onClose, roundData }: Props) {
  const hole = course.Holes.find(h => h.HoleNumber === holeNumber)!;
  const [activeTees, setActiveTees] = useState<Set<TeeType>>(new Set(['Blue', 'Red']));
  const [showPins, setShowPins]         = useState(true);
  const [showAimPoints, setShowAimPoints] = useState(true);
  const [showShots, setShowShots]       = useState(true);
  const [zoomed, setZoomed]             = useState(false);
  const [tooltip, setTooltip] = useState<{ sp: ShotPosition; sx: number; sy: number } | null>(null);

  // Close zoom on Escape
  useEffect(() => {
    if (!zoomed) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') setZoomed(false); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [zoomed]);

  const toggleTee = (tee: TeeType) => {
    setActiveTees(prev => {
      const next = new Set(prev);
      next.has(tee) ? next.delete(tee) : next.add(tee);
      return next;
    });
  };

  const holeShots = roundData?.holes.find(h => h.hole === holeNumber) ?? null;

  // Bounding box — auto-rotate so hole runs left-to-right
  const { transform, svgHeight } = useMemo(() => {
    const pts: Vec3[] = [];
    hole.Tees.forEach(t => { if (t.Position) pts.push(t.Position); });
    hole.Pins.forEach(p => pts.push(p.Position));
    const bbox = getBoundingBox(pts);
    const tee = hole.Tees.find(
      t => t.Position && !['AimPoint1', 'AimPoint2', 'GreenCenterPoint'].includes(t.TeeType)
    )?.Position ?? null;
    const green = hole.Tees.find(t => t.TeeType === 'GreenCenterPoint')?.Position ?? null;
    return makeAdaptiveTransform(bbox, DETAIL_W, 60, tee, green);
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

  const furthestTee = activeTeePositions[0]?.pos ?? null;

  // Shot overlay data
  const shotPositions = useMemo(() => {
    if (!holeShots || !roundData) return [];
    return getShotPositions(holeShots, hole, roundData.teeType);
  }, [holeShots, hole, roundData]);

  // Tee position for the shot trail start
  const shotTee = roundData
    ? (hole.Tees.find(t => t.TeeType === roundData.teeType)?.Position ??
       hole.Tees.find(t => t.TeeType === 'Blue')?.Position ??
       hole.Tees.find(t => t.TeeType === 'White')?.Position)
    : null;

  // Trail: tee → each non-putt landing (in order)
  const trailPoints: [number, number][] = useMemo(() => {
    if (!showShots || !shotTee || shotPositions.length === 0) return [];
    const pts: [number, number][] = [transform(shotTee)];
    shotPositions.forEach(sp => {
      if (sp && !sp.shot.isPutt) {
        pts.push(transform({ x: sp.x, y: 0, z: sp.z } as Vec3));
      }
    });
    return pts;
  }, [showShots, shotTee, shotPositions, transform]);

  // Last non-putt landing for the putt line
  const lastLanding = useMemo(() => {
    const nonPutts = shotPositions.filter(sp => sp && !sp.shot.isPutt);
    return nonPutts[nonPutts.length - 1] ?? null;
  }, [shotPositions]);

  return (
    <div className="hole-detail">
      <div className="hole-detail__header">
        <div>
          <h2>Hole {hole.HoleNumber}</h2>
          <span className="hole-detail__meta">
            Par {hole.Par} · Index {hole.Index}
            {holeShots ? ` · ${holeShots.score} strokes` : ''}
          </span>
        </div>
        <button className="hole-detail__close" onClick={onClose}>✕</button>
      </div>

      {/* Tee distance chips */}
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
        {holeShots && (
          <button
            className={`ctrl-btn ${showShots ? 'ctrl-btn--on ctrl-btn--shots' : ''}`}
            onClick={() => setShowShots(v => !v)}
          >
            Shots
          </button>
        )}
      </div>

      {/* SVG hole map */}
      <div
        className={`hole-map-wrap${zoomed ? ' hole-map-wrap--zoomed' : ''}`}
        onClick={zoomed ? () => setZoomed(false) : undefined}
      >
        <button
          className="hole-map-zoom-btn"
          onClick={e => { e.stopPropagation(); setZoomed(v => !v); }}
          title={zoomed ? 'Close (Esc)' : 'Zoom in'}
        >
          {zoomed ? '✕' : '⤢'}
        </button>
      <svg
        viewBox={`0 0 ${DETAIL_W} ${svgHeight}`}
        className="hole-map"
        style={{ display: 'block' }}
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

        {/* Hole centerline (dashed) */}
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
              opacity={0.35}
            />
          );
        })()}

        {/* ── Shot trail ── */}
        {showShots && trailPoints.length >= 2 && (
          <polyline
            points={polylinePoints(trailPoints)}
            fill="none"
            stroke="#fff"
            strokeWidth={2}
            strokeOpacity={0.7}
            strokeLinejoin="round"
          />
        )}

        {/* Putt line: last landing → pin */}
        {showShots && lastLanding && greenCenter && (() => {
          const [lx, ly] = transform({ x: lastLanding.x, y: 0, z: lastLanding.z } as Vec3);
          const [gx, gy] = transform(greenCenter);
          return (
            <line
              x1={lx} y1={ly} x2={gx} y2={gy}
              stroke="#a78bfa"
              strokeWidth={1.5}
              strokeDasharray="3,3"
              strokeOpacity={0.7}
            />
          );
        })()}

        {/* Shot landing dots */}
        {showShots && shotPositions.map((sp, i) => {
          if (!sp || sp.shot.isPutt) return null;
          const [sx, sy] = transform({ x: sp.x, y: 0, z: sp.z } as Vec3);
          const color = ZONE_COLORS[sp.shot.zone];
          return (
            <g key={i} style={{ cursor: 'pointer' }}
              onMouseEnter={() => setTooltip({ sp, sx, sy })}
              onMouseLeave={() => setTooltip(null)}
            >
              <circle cx={sx} cy={sy} r={11} fill={color} stroke="#fff" strokeWidth={1.5} opacity={0.95} />
              <text x={sx} y={sy} textAnchor="middle" dominantBaseline="middle"
                fill="#000" fontSize={9} fontWeight="bold">
                {sp.shot.n}
              </text>
            </g>
          );
        })}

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

        {/* Green */}
        {greenCenter && (() => {
          const [gx, gy] = transform(greenCenter);
          return <circle cx={gx} cy={gy} r={14} fill="#22c55e" stroke="#86efac" strokeWidth={2} opacity={0.9} />;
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

        {/* Shot tooltip */}
        {tooltip && (() => {
          const { sp, sx, sy } = tooltip;
          const { shot } = sp;
          const remainStr = shot.remainFt != null
            ? `${Math.round(shot.remainFt)}ft`
            : `${Math.round(shot.remainYds)}y`;
          const lines = [
            ZONE_LABELS[shot.zone],
            `Travel: ${Math.round(shot.travelYds)}y`,
            `To hole: ${remainStr}`,
          ];
          const tw = 110, th = 54, pad = 6;
          // Flip above/below based on proximity to top
          const flipY = sy < th + 20;
          const tx = Math.min(Math.max(sx - tw / 2, 4), DETAIL_W - tw - 4);
          const ty = flipY ? sy + 18 : sy - th - 18;
          return (
            <g pointerEvents="none">
              <rect x={tx} y={ty} width={tw} height={th} rx={5}
                fill="#111827" stroke={ZONE_COLORS[shot.zone]} strokeWidth={1.5} opacity={0.95} />
              {lines.map((line, i) => (
                <text key={i} x={tx + pad} y={ty + pad + 13 + i * 14}
                  fill={i === 0 ? ZONE_COLORS[shot.zone] : '#e5e7eb'}
                  fontSize={i === 0 ? 11 : 10}
                  fontWeight={i === 0 ? 'bold' : 'normal'}>
                  {line}
                </text>
              ))}
            </g>
          );
        })()}
      </svg>
      </div>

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
