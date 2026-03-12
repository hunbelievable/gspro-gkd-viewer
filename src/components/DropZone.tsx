import { useCallback, useState } from 'react';
import { parseGKD } from '../utils/parser';
import type { GKDCourse } from '../types/gkd';

interface Props {
  onLoad: (course: GKDCourse, filename: string) => void;
}

export function DropZone({ onLoad }: Props) {
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const processFile = useCallback((file: File) => {
    if (!file.name.toUpperCase().endsWith('.GKD')) {
      setError('Please drop a .GKD file');
      return;
    }
    setError(null);
    const reader = new FileReader();
    reader.onload = e => {
      try {
        const course = parseGKD(e.target!.result as string);
        onLoad(course, file.name);
      } catch {
        setError('Failed to parse file — is this a valid GKD?');
      }
    };
    reader.readAsText(file);
  }, [onLoad]);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  }, [processFile]);

  const onFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  return (
    <div className="dropzone-wrapper">
      <div
        className={`dropzone ${dragging ? 'dropzone--active' : ''}`}
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <div className="dropzone__icon">⛳</div>
        <p className="dropzone__title">Drop a <code>.GKD</code> file here</p>
        <p className="dropzone__sub">or</p>
        <label className="dropzone__btn">
          Browse file
          <input type="file" accept=".GKD,.gkd" onChange={onFileInput} style={{ display: 'none' }} />
        </label>
      </div>
      {error && <p className="dropzone__error">{error}</p>}
    </div>
  );
}
