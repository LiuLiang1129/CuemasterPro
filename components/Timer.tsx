import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';

interface TimerProps {
  onTimeUpdate: (seconds: number) => void;
  initialTime?: number;
  duration?: number; // Total duration of the song in seconds
  size?: 'normal' | 'large';
}

export const Timer: React.FC<TimerProps> = ({ onTimeUpdate, initialTime = 0, duration, size = 'normal' }) => {
  const [isRunning, setIsRunning] = useState(false);
  const [elapsed, setElapsed] = useState(initialTime * 1000); // ms
  const elapsedRef = useRef(initialTime * 1000);
  const startTimeRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastSecondRef = useRef<number>(initialTime);

  const formatTime = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const update = useCallback((timestamp: number) => {
    if (!startTimeRef.current) startTimeRef.current = timestamp - elapsedRef.current;
    
    const newElapsed = timestamp - startTimeRef.current;
    elapsedRef.current = newElapsed;
    setElapsed(newElapsed);

    // Only trigger parent update if the *second* has changed to avoid excessive re-renders in list
    const currentSec = Math.floor(newElapsed / 1000);
    if (currentSec !== lastSecondRef.current) {
      lastSecondRef.current = currentSec;
      onTimeUpdate(currentSec);
    }

    rafRef.current = requestAnimationFrame(update);
  }, [onTimeUpdate]);

  useEffect(() => {
    const initialMs = initialTime * 1000;
    setElapsed(initialMs);
    elapsedRef.current = initialMs;
    lastSecondRef.current = initialTime;
  }, [initialTime]);

  useEffect(() => {
    if (isRunning) {
      rafRef.current = requestAnimationFrame(update);
    } else {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      startTimeRef.current = null;
    }
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isRunning, update]);

  const toggle = () => setIsRunning(!isRunning);
  
  const reset = () => {
    setIsRunning(false);
    setElapsed(0);
    elapsedRef.current = 0;
    lastSecondRef.current = 0;
    onTimeUpdate(0);
  };

  const isLarge = size === 'large';

  return (
    <div className={`flex items-center ${isLarge ? 'flex-col gap-6 p-4 bg-transparent border-0' : 'space-x-4 bg-gray-800 p-2 rounded-lg border border-gray-700'}`}>
      <div className={`flex flex-col items-center ${isLarge ? 'min-w-[auto]' : 'min-w-[140px]'}`}>
        <div className={`font-mono font-bold text-white tracking-widest leading-none ${isLarge ? 'text-7xl xl:text-8xl text-emerald-400 drop-shadow-[0_0_15px_rgba(52,211,153,0.5)]' : 'text-4xl'}`}>
          {formatTime(elapsed)}
        </div>
        {duration ? (
          <div className={`font-mono mt-1 tracking-wider ${isLarge ? 'text-xl text-gray-500 mt-2' : 'text-xs text-gray-500'}`}>
             / {formatDuration(duration)}
          </div>
        ) : null}
      </div>
      <div className={`flex ${isLarge ? 'space-x-6' : 'space-x-2'}`}>
        <button
          onClick={toggle}
          className={`rounded-full transition-colors flex items-center justify-center ${
            isLarge 
              ? 'p-5 w-20 h-20' 
              : 'p-3'
          } ${
            isRunning 
              ? 'bg-amber-600 hover:bg-amber-500 text-white shadow-[0_0_20px_rgba(217,119,6,0.4)]' 
              : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-[0_0_20px_rgba(5,150,105,0.4)]'
          }`}
        >
          {isRunning ? <Pause size={isLarge ? 32 : 24} fill="currentColor" /> : <Play size={isLarge ? 32 : 24} fill="currentColor" />}
        </button>
        <button
          onClick={reset}
          title="重置 (Reset)"
          className={`rounded-full bg-gray-700 hover:bg-gray-600 text-gray-300 flex items-center justify-center ${
            isLarge ? 'p-5 w-20 h-20' : 'p-3'
          }`}
        >
          <RotateCcw size={isLarge ? 32 : 24} />
        </button>
      </div>
    </div>
  );
};
