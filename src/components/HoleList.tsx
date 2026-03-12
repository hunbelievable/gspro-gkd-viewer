import type { GKDCourse } from '../types/gkd';
import type { RoundData } from '../types/shots';
import { scoreToPar, scoreClass } from '../types/shots';

interface Props {
  course: GKDCourse;
  selectedHole: number | null;
  onSelectHole: (n: number) => void;
  roundData?: RoundData | null;
}

export function HoleList({ course, selectedHole, onSelectHole, roundData }: Props) {
  const hasRound = !!roundData;

  return (
    <nav className={`hole-list${hasRound ? ' hole-list--scored' : ''}`}>
      <div className="hole-list__header">
        <span>#</span>
        <span>Par</span>
        <span>Hcp</span>
        <span>Yds</span>
        {hasRound && <span title="Score vs par">Scr</span>}
      </div>

      {course.Holes.map(hole => {
        const blueTee     = hole.Tees.find(t => t.TeeType === 'Blue' && t.Position);
        const fallbackTee = hole.Tees.find(t => t.Position && !['AimPoint1','AimPoint2','GreenCenterPoint'].includes(t.TeeType));
        const yds         = Math.round((blueTee ?? fallbackTee)?.Distance ?? 0);
        const isSelected  = selectedHole === hole.HoleNumber;
        const holeShots   = roundData?.holes.find(h => h.hole === hole.HoleNumber);

        return (
          <button
            key={hole.HoleNumber}
            className={`hole-list__row ${isSelected ? 'hole-list__row--active' : ''}`}
            onClick={() => onSelectHole(hole.HoleNumber)}
          >
            <span className="hole-list__num">{hole.HoleNumber}</span>
            <span className="hole-list__par">
              <span className={`par-badge par-badge--${hole.Par}`}>{hole.Par}</span>
            </span>
            <span className="hole-list__hcp">{hole.Index}</span>
            <span className="hole-list__yds">{yds > 0 ? yds : '—'}</span>
            {hasRound && (
              <span className={`hole-list__score score--${holeShots ? scoreClass(holeShots.score, hole.Par) : 'none'}`}>
                {holeShots ? scoreToPar(holeShots.score, hole.Par) : '—'}
              </span>
            )}
          </button>
        );
      })}

      <div className="hole-list__totals">
        {(['Blue'] as const).map(teeType => {
          const total = course.TeeTypeTotalDistance.find(t => t.TeeType === teeType);
          if (!total || total.Distance === 0) return null;
          const totalScore = roundData
            ? roundData.holes.reduce((sum, h) => sum + h.score, 0)
            : null;
          const totalPar = roundData
            ? course.Holes.slice(0, roundData.holes.length).reduce((sum, h) => sum + h.Par, 0)
            : null;
          return (
            <div key={teeType} className="hole-list__total-row">
              <span>TOT</span>
              <span></span>
              <span></span>
              <span>{Math.round(total.Distance)}</span>
              {hasRound && (
                <span className={`score--${totalScore !== null && totalPar !== null ? scoreClass(totalScore, totalPar) : 'none'}`}>
                  {totalScore !== null ? totalScore : '—'}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </nav>
  );
}
