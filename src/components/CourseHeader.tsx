import type { GKDCourse } from '../types/gkd';

interface Props {
  course: GKDCourse;
  filename?: string;
  onReset: () => void;
}

export function CourseHeader({ course, onReset }: Props) {
  const units = course.unitOfMeasure === 2 ? 'yards' : 'meters';

  return (
    <header className="course-header">
      <div className="course-header__info">
        <h1 className="course-header__name">{course.CourseName}</h1>
        <p className="course-header__sub">
          {course.Location} · Designed by {course.Designer} · v{course.gkversion}
        </p>
        <p className="course-header__meta">
          {course.Holes.length} holes ·{' '}
          {course.CoursePar ? `Par ${course.CoursePar} · ` : ''}
          {course.hazardCount} hazards ·{' '}
          Difficulty {course.DifficultyRating}/5 ·{' '}
          {units}
        </p>
      </div>
      <button className="course-header__reset" onClick={onReset}>
        Load different file
      </button>
    </header>
  );
}
