import type { HoleShots } from '../types/shots';
import { ZONE_COLORS, ZONE_LABELS, scoreToPar, scoreClass } from '../types/shots';

interface Props {
  holeShots: HoleShots;
}

export function ShotTable({ holeShots }: Props) {
  return (
    <div className="shot-panel">
      <div className="shot-panel__header">
        <span className="shot-panel__hole">Hole {holeShots.hole} shots</span>
        <span className={`shot-panel__score score--${scoreClass(holeShots.score, holeShots.par)}`}>
          {holeShots.score} strokes · {scoreToPar(holeShots.score, holeShots.par)}
        </span>
      </div>
      <div className="shot-table">
        <div className="shot-table__head">
          <span>#</span><span>Zone</span><span>Travel</span><span>To Hole</span>
        </div>
        {holeShots.shots.map(shot => (
          <div key={shot.n} className={`shot-table__row ${shot.isPutt ? 'shot-table__row--putt' : ''}`}>
            <span className="shot-table__n">{shot.n}</span>
            <span
              className="shot-table__zone"
              style={{ '--zone-color': ZONE_COLORS[shot.zone] } as React.CSSProperties}
            >
              {ZONE_LABELS[shot.zone]}
            </span>
            <span className="shot-table__travel">
              {shot.isPutt ? '—' : `${shot.travelYds}y`}
            </span>
            <span className="shot-table__remain">
              {shot.isPutt
                ? 'holed'
                : shot.remainFt !== undefined
                  ? `${shot.remainFt}ft`
                  : `${Math.round(shot.remainYds)}y`}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
