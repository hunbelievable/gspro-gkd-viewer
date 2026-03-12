import { useState } from 'react';
import type { GKDCourse } from './types/gkd';
import { DropZone } from './components/DropZone';
import { CourseHeader } from './components/CourseHeader';
import { CourseMap } from './components/CourseMap';
import { HoleList } from './components/HoleList';
import { HoleDetail } from './components/HoleDetail';
import './App.css';

export default function App() {
  const [course, setCourse] = useState<GKDCourse | null>(null);
  const [filename, setFilename] = useState('');
  const [selectedHole, setSelectedHole] = useState<number | null>(null);

  const handleLoad = (c: GKDCourse, name: string) => {
    setCourse(c);
    setFilename(name);
    setSelectedHole(null);
  };

  const handleReset = () => {
    setCourse(null);
    setFilename('');
    setSelectedHole(null);
  };

  const handleSelectHole = (n: number) => {
    setSelectedHole(prev => prev === n ? null : n);
  };

  if (!course) {
    return (
      <div className="landing">
        <div className="landing__inner">
          <div className="landing__logo">⛳</div>
          <h1 className="landing__title">GKD Viewer</h1>
          <p className="landing__sub">GreenKeeper course file visualizer for GSPro</p>
          <DropZone onLoad={handleLoad} />
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <CourseHeader course={course} filename={filename} onReset={handleReset} />

      <div className="app__body">
        <HoleList
          course={course}
          selectedHole={selectedHole}
          onSelectHole={handleSelectHole}
        />

        <div className="app__map">
          <CourseMap
            course={course}
            onSelectHole={handleSelectHole}
            selectedHole={selectedHole}
          />
          <p className="map-hint">Click a hole on the map or list to inspect it</p>
        </div>

        {selectedHole !== null && (
          <div className="app__detail">
            <HoleDetail
              course={course}
              holeNumber={selectedHole}
              onClose={() => setSelectedHole(null)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
