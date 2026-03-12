import type { GKDCourse } from '../types/gkd';

interface Props {
  course: GKDCourse;
  selectedHole: number | null;
  onSelectHole: (n: number) => void;
}

export function HoleList({ course, selectedHole, onSelectHole }: Props) {
  return (
    <nav className="hole-list">
      <div className="hole-list__header">
        <span>#</span>
        <span>Par</span>
        <span>Hcp</span>
        <span>Yds</span>
      </div>
      {course.Holes.map(hole => {
        const blueTee = hole.Tees.find(t => t.TeeType === 'Blue' && t.Position);
        const fallbackTee = hole.Tees.find(t => t.Position && !['AimPoint1','AimPoint2','GreenCenterPoint'].includes(t.TeeType));
        const yds = Math.round((blueTee ?? fallbackTee)?.Distance ?? 0);
        const isSelected = selectedHole === hole.HoleNumber;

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
          </button>
        );
      })}

      <div className="hole-list__totals">
        {(['Blue'] as const).map(teeType => {
          const total = course.TeeTypeTotalDistance.find(t => t.TeeType === teeType);
          if (!total || total.Distance === 0) return null;
          return (
            <div key={teeType} className="hole-list__total-row">
              <span>Total</span>
              <span></span>
              <span></span>
              <span>{Math.round(total.Distance)}</span>
            </div>
          );
        })}
      </div>
    </nav>
  );
}
