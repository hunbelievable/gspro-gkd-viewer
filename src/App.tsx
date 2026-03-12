import { useState } from 'react';
import type { GKDCourse } from './types/gkd';
import type { RoundData } from './types/shots';
import { DropZone } from './components/DropZone';
import { CourseHeader } from './components/CourseHeader';
import { CourseMap } from './components/CourseMap';
import { HoleList } from './components/HoleList';
import { HoleDetail } from './components/HoleDetail';
import { ShotLoader } from './components/ShotLoader';
import './App.css';

export default function App() {
  const [course, setCourse]         = useState<GKDCourse | null>(null);
  const [filename, setFilename]     = useState('');
  const [selectedHole, setSelectedHole] = useState<number | null>(null);
  const [roundData, setRoundData]   = useState<RoundData | null>(null);

  const handleLoad = (c: GKDCourse, name: string) => {
    setCourse(c);
    setFilename(name);
    setSelectedHole(null);
    setRoundData(null);
  };

  const handleReset = () => {
    setCourse(null);
    setFilename('');
    setSelectedHole(null);
    setRoundData(null);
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
      <div className="app__top">
        <CourseHeader course={course} filename={filename} onReset={handleReset} />
        <div className="app__shot-bar">
          <ShotLoader
            roundData={roundData}
            onLoad={setRoundData}
            onClear={() => setRoundData(null)}
          />
        </div>
      </div>

      <div className="app__body">
        <HoleList
          course={course}
          selectedHole={selectedHole}
          onSelectHole={handleSelectHole}
          roundData={roundData}
        />

        <div className="app__map">
          <CourseMap
            course={course}
            onSelectHole={handleSelectHole}
            selectedHole={selectedHole}
            roundData={roundData}
          />
          <p className="map-hint">Click a hole to inspect it</p>
        </div>

        {selectedHole !== null && (
          <div className="app__detail">
            <HoleDetail
              course={course}
              holeNumber={selectedHole}
              onClose={() => setSelectedHole(null)}
              roundData={roundData}
            />
          </div>
        )}
      </div>
    </div>
  );
}
