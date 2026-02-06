import React, { useState, useMemo, useEffect, useRef } from 'react';
import { ArrowLeft, Filter, AlertTriangle, PlayCircle, Eye, Plus, Edit3, Trash2, Settings, MonitorPlay, XCircle, Minimize2, SkipForward, Clock, Zap, Hourglass } from 'lucide-react';
import { Song, Cue, CuePriority, CueType, TimeEvent, SHOW_STATUS_LABELS, ShowStatus } from '../types';
import { getCuesBySong, addCue, updateCue, deleteCue, updateSong, getSongsByShow, deleteSong } from '../services/storage';
import { Timer } from './Timer';
import { EditCueModal } from './EditCueModal';
import { EditSongModal } from './EditSongModal';

interface SongDashboardProps {
  song: Song;
  onBack: () => void;
  onNextSong?: () => void;
}

export const SongDashboard: React.FC<SongDashboardProps> = ({ song, onBack, onNextSong }) => {
  const [currentSong, setCurrentSong] = useState(song);
  const [cues, setCues] = useState<Cue[]>([]);
  const [currentTime, setCurrentTime] = useState(0);
  const [selectedDept, setSelectedDept] = useState<string>('所有部門');
  const [isLargeText, setIsLargeText] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isPerformanceMode, setIsPerformanceMode] = useState(false);
  
  // Auto transition state
  const [autoNextCountdown, setAutoNextCountdown] = useState<number | null>(null);
  const autoNextTimerRef = useRef<number | null>(null);
  
  // Modal states
  const [isCueModalOpen, setIsCueModalOpen] = useState(false);
  const [isSongModalOpen, setIsSongModalOpen] = useState(false);
  const [editingCue, setEditingCue] = useState<Cue | null>(null);
  
  useEffect(() => {
    setCurrentSong(song);
    setCurrentTime(0); // Reset time when song changes
    setAutoNextCountdown(null); // Reset auto countdown
    if (autoNextTimerRef.current) window.clearInterval(autoNextTimerRef.current);
  }, [song]);

  // Load cues
  useEffect(() => {
    refreshCues();
  }, [currentSong.id]);

  // Exit Performance Mode on ESC
  useEffect(() => {
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isPerformanceMode) {
        setIsPerformanceMode(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isPerformanceMode]);

  const refreshCues = () => {
    const loadedCues = getCuesBySong(currentSong.id);
    setCues(loadedCues);
  };

  const handleSaveCue = (cue: Cue) => {
    if (editingCue) {
      updateCue(cue);
    } else {
      addCue(cue);
    }
    refreshCues();
  };

  const handleDeleteCue = (cueId: string) => {
    deleteCue(cueId);
    refreshCues();
  };

  const handleSaveSong = (updatedSong: Song) => {
    updateSong(updatedSong);
    setCurrentSong(updatedSong);
  };

  const handleDeleteSong = (songId: string) => {
    deleteSong(songId);
    setIsSongModalOpen(false);
    onBack(); // Return to song list
  };
  
  const handleStatusChange = (newStatus: ShowStatus) => {
    const updated = { ...currentSong, status: newStatus, lastUpdated: new Date().toISOString() };
    updateSong(updated);
    setCurrentSong(updated);
  };

  // Aggregate cues by timestamp for the rail
  const timeEvents = useMemo(() => {
    const map = new Map<number, TimeEvent>();
    
    // Filter by Dept if needed
    const filteredCues = selectedDept === '所有部門' 
      ? cues 
      : cues.filter(c => c.dept === selectedDept);

    filteredCues.forEach(cue => {
      if (!map.has(cue.timeSec)) {
        map.set(cue.timeSec, {
          timeSec: cue.timeSec,
          timeDisplay: cue.timeDisplay,
          cues: []
        });
      }
      map.get(cue.timeSec)!.cues.push(cue);
    });

    // Sort by time
    return Array.from(map.values()).sort((a, b) => a.timeSec - b.timeSec);
  }, [cues, selectedDept]);

  // Find next cue for the sticky header
  const nextCue = useMemo(() => {
    // Find the first cue that is explicitly AFTER current time
    return cues.find(c => c.timeSec > currentTime);
  }, [cues, currentTime]);

  // Calculate progress for the bar (Performance Mode)
  const countdownProgress = useMemo(() => {
    if (!nextCue) return 0;

    // Find the time of the previous cue (or 0 if start of song)
    const nextCueIndex = cues.findIndex(c => c.id === nextCue.id);
    const prevCueTime = nextCueIndex > 0 ? cues[nextCueIndex - 1].timeSec : 0;
    
    // Safety check if user seeks past the cue
    if (currentTime > nextCue.timeSec) return 0;

    const totalInterval = nextCue.timeSec - prevCueTime;
    const elapsedInInterval = currentTime - prevCueTime;

    // Avoid division by zero
    if (totalInterval <= 0) return 100;

    // Calculate percentage remaining (starts at 100%, goes to 0%)
    const percentage = 100 - ((elapsedInInterval / totalInterval) * 100);
    
    return Math.max(0, Math.min(100, percentage));
  }, [cues, nextCue, currentTime]);

  // Get upcoming cues for Performance Mode list (exclude the immediate next one if desired, or include next few)
  const upcomingCues = useMemo(() => {
    return cues.filter(c => c.timeSec > currentTime);
  }, [cues, currentTime]);

  // Find next song for preview
  const nextSong = useMemo(() => {
    const allSongs = getSongsByShow(currentSong.showId);
    const currentIndex = allSongs.findIndex(s => s.id === currentSong.id);
    if (currentIndex >= 0 && currentIndex < allSongs.length - 1) {
      return allSongs[currentIndex + 1];
    }
    return null;
  }, [currentSong]);

  const departments = useMemo(() => {
    return Array.from(new Set(cues.map(c => c.dept))).sort();
  }, [cues]);

  const activeEventIndex = useMemo(() => {
    let idx = -1;
    for(let i=0; i<timeEvents.length; i++) {
      if (timeEvents[i].timeSec <= currentTime) {
        idx = i;
      } else {
        break;
      }
    }
    return idx;
  }, [timeEvents, currentTime]);

  // Calculate Total Show Remaining Time
  const showRemainingTimeStr = useMemo(() => {
    const allSongs = getSongsByShow(currentSong.showId);
    
    // 1. Remaining time of current song
    const currentSongDuration = currentSong.durationSec || 0;
    const currentRemaining = Math.max(0, currentSongDuration - currentTime);

    // 2. Total time of future songs
    // We assume songs are returned sorted by order from getSongsByShow
    const futureSongs = allSongs.filter(s => s.order > currentSong.order);
    const futureTotal = futureSongs.reduce((acc, s) => acc + (s.durationSec || 0), 0);

    const totalSeconds = currentRemaining + futureTotal;

    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;

    // Format: H:MM:SS or MM:SS
    if (h > 0) {
      return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }, [currentSong, currentTime]);

  // Auto Transition Logic
  useEffect(() => {
    if (isPerformanceMode && currentSong.transitionType === 'auto' && currentSong.durationSec && onNextSong && nextSong) {
      if (currentTime >= currentSong.durationSec && autoNextCountdown === null) {
        // Start Countdown
        setAutoNextCountdown(5);
        autoNextTimerRef.current = window.setInterval(() => {
          setAutoNextCountdown(prev => {
            if (prev === null) return null;
            if (prev <= 1) {
              if (autoNextTimerRef.current) window.clearInterval(autoNextTimerRef.current);
              onNextSong();
              return null;
            }
            return prev - 1;
          });
        }, 1000);
      }
    }
  }, [currentTime, isPerformanceMode, currentSong, autoNextCountdown, onNextSong, nextSong]);

  const handleCancelAutoNext = () => {
    if (autoNextTimerRef.current) window.clearInterval(autoNextTimerRef.current);
    setAutoNextCountdown(null);
  };

  // --- PERFORMANCE MODE VIEW ---
  if (isPerformanceMode) {
    // Split upcoming cues into "Immediate Next" and "Later"
    const nextItem = upcomingCues[0]; // The big one to display
    const laterItems = upcomingCues.slice(1); // The list below

    return (
      <div className="fixed inset-0 z-50 bg-black text-white flex flex-col h-[100dvh] overflow-hidden">
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b border-gray-900 bg-gray-950 shrink-0">
           {/* Left: Song Info */}
           <div className="flex-1">
             <h1 className="text-3xl font-bold text-gray-200 truncate">{currentSong.title}</h1>
             <div className="flex items-center gap-2 text-gray-500 font-mono mt-1">
               <span>#{currentSong.order}</span>
               {currentSong.transitionType === 'auto' && (
                 <span className="flex items-center gap-1 text-emerald-500 text-xs border border-emerald-900 bg-emerald-950 px-2 py-0.5 rounded-full">
                   <Zap size={10} /> AUTO NEXT
                 </span>
               )}
             </div>
           </div>

           {/* Center: Total Show Remaining */}
           <div className="flex-1 flex flex-col items-center justify-center">
             <div className="flex items-center gap-2 text-cyan-600 mb-1">
                <Hourglass size={14} className="animate-pulse" />
                <span className="text-[10px] uppercase tracking-widest font-bold">Show Remaining</span>
             </div>
             <div className="font-mono text-4xl font-bold text-cyan-400 tabular-nums tracking-wider drop-shadow-[0_0_8px_rgba(34,211,238,0.3)]">
               -{showRemainingTimeStr}
             </div>
           </div>

           {/* Right: Controls */}
           <div className="flex-1 flex justify-end">
             <button 
               onClick={() => setIsPerformanceMode(false)}
               className="flex items-center gap-2 px-4 py-2 bg-gray-900 hover:bg-gray-800 rounded border border-gray-700 text-gray-400 hover:text-white transition-colors text-sm"
             >
               <Minimize2 size={16} /> 離開演出模式 (ESC)
             </button>
           </div>
        </div>

        <div className="flex-1 flex p-6 gap-6 overflow-hidden">
           {/* Left Column: Timer & Controls (Fixed Width) */}
           <div className="w-[350px] shrink-0 flex flex-col items-center justify-center border-r border-gray-900 pr-6">
              <Timer 
                key={currentSong.id} 
                onTimeUpdate={setCurrentTime} 
                initialTime={0} 
                duration={currentSong.durationSec} 
                size="large"
              />
              
              <div className="mt-8 text-center space-y-4 w-full">
                 {currentSong.transitionType === 'auto' ? (
                   <div className="text-emerald-500 flex items-center gap-2 justify-center bg-emerald-950/50 px-4 py-3 rounded-lg border border-emerald-900">
                     <Zap size={20} />
                     <span className="font-bold tracking-widest uppercase text-sm">Auto Transition On</span>
                   </div>
                 ) : (
                    <div className="text-gray-600 flex items-center gap-2 justify-center px-4 py-2 border border-dashed border-gray-800 rounded-lg">
                     <span className="font-bold tracking-widest uppercase text-sm">Manual Transition</span>
                   </div>
                 )}

                 {onNextSong && nextSong && (
                   <button 
                    onClick={onNextSong}
                    className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-gray-900 hover:bg-gray-800 text-gray-300 hover:text-white rounded-xl font-bold transition-all border border-gray-800 hover:border-gray-600 mt-4 text-sm"
                   >
                     <SkipForward size={20} /> 強制跳下一首
                   </button>
                 )}
              </div>
           </div>

           {/* Right Column: Split View (Next Cue + List) */}
           <div className="flex-1 flex flex-col gap-6 h-full min-w-0">
              
              {/* UPPER: Main "Next Cue" Dashboard */}
              <div className="flex-[2] bg-gray-900 rounded-3xl border-4 border-gray-800 relative overflow-hidden flex flex-col">
                {nextItem ? (
                  <>
                    {/* Status Bar / Visual Indicator */}
                    <div className={`absolute left-0 top-0 bottom-0 w-6 ${
                      nextItem.priority === CuePriority.Critical ? 'bg-red-500 animate-pulse' : 
                      nextItem.priority === CuePriority.Warn ? 'bg-amber-500' : 'bg-blue-600'
                    }`}></div>

                    <div className="flex-1 flex flex-col p-8 pl-12 justify-between relative z-10">
                        {/* Meta Header */}
                        <div className="flex justify-between items-start">
                            <div className="flex flex-col gap-2">
                                <span className="text-gray-500 font-bold uppercase tracking-[0.2em] text-sm">NEXT CUE</span>
                                <div className="flex items-center gap-4">
                                    <span className={`px-4 py-1 rounded text-2xl font-bold uppercase border ${
                                        nextItem.priority === CuePriority.Critical ? 'bg-red-950 text-red-400 border-red-900' : 
                                        nextItem.priority === CuePriority.Warn ? 'bg-amber-950 text-amber-400 border-amber-900' : 'bg-gray-800 text-blue-400 border-gray-700'
                                    }`}>
                                        {nextItem.dept}
                                    </span>
                                    <span className="text-5xl font-mono font-bold text-gray-200">{nextItem.timeDisplay}</span>
                                </div>
                            </div>
                            
                            {/* Countdown Text */}
                            <div className="text-right">
                                <span className="block text-gray-500 text-xs font-bold uppercase tracking-widest mb-1">Countdown</span>
                                <span className={`font-mono text-7xl font-bold ${
                                    (nextItem.timeSec - currentTime) <= 5 ? 'text-red-500 scale-110 inline-block transition-transform' : 'text-gray-400'
                                }`}>
                                    T-{Math.max(0, nextItem.timeSec - currentTime)}s
                                </span>
                            </div>
                        </div>

                        {/* Main Content */}
                        <div className="mt-4 mb-4">
                            <h2 className={`font-bold text-white leading-tight break-words ${
                                nextItem.content.length > 20 ? 'text-5xl' : 'text-7xl'
                            }`}>
                                {nextItem.content}
                            </h2>
                            {nextItem.remarks && (
                                <p className="text-3xl text-gray-400 mt-4 italic font-serif border-l-4 border-gray-700 pl-4">
                                    {nextItem.remarks}
                                </p>
                            )}
                        </div>

                        {/* Visual Countdown Bar */}
                        <div className="w-full bg-gray-800 h-6 rounded-full overflow-hidden mt-2 relative border border-gray-700">
                          <div 
                            className={`absolute left-0 top-0 bottom-0 h-full transition-all duration-[1000ms] ease-linear ${
                                nextItem.priority === CuePriority.Critical ? 'bg-red-600 shadow-[0_0_20px_rgba(220,38,38,0.8)]' : 
                                nextItem.priority === CuePriority.Warn ? 'bg-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.8)]' : 
                                'bg-blue-500 shadow-[0_0_20px_rgba(59,130,246,0.8)]'
                            }`}
                            style={{ width: `${countdownProgress}%` }}
                          ></div>
                        </div>
                    </div>
                  </>
                ) : (
                  // End of Song State
                  <div className="flex-1 flex flex-col items-center justify-center text-center p-8 relative">
                    <div className="absolute inset-0 bg-gradient-to-br from-gray-900 to-gray-950"></div>
                    <div className="relative z-10 w-full max-w-3xl">
                        <div className="text-gray-600 text-3xl font-bold uppercase tracking-[0.2em] border-b-2 border-gray-800 pb-4 mb-8 inline-block">
                          本曲目 Cue 點結束
                        </div>
                        
                        {nextSong ? (
                          <div className="animate-fade-in bg-gray-800/60 p-10 rounded-3xl border border-gray-700 shadow-2xl backdrop-blur-sm">
                             <div className="text-emerald-500 text-sm font-bold uppercase tracking-[0.3em] mb-4">NEXT SONG PREVIEW</div>
                             <h2 className="text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">{nextSong.title}</h2>
                             {nextSong.durationSec && (
                               <div className="text-3xl text-gray-400 font-mono flex items-center justify-center gap-3">
                                 <Clock size={28} />
                                 {Math.floor(nextSong.durationSec / 60)}:{String(nextSong.durationSec % 60).padStart(2, '0')}
                               </div>
                             )}
                             
                             {/* Auto Start Overlay */}
                             {autoNextCountdown !== null && (
                                <div className="mt-8 flex flex-col items-center gap-2">
                                    <div className="text-6xl font-black text-emerald-400 animate-pulse">{autoNextCountdown}</div>
                                    <div className="text-sm text-gray-400 uppercase tracking-widest">Auto Starting...</div>
                                    <button 
                                      onClick={handleCancelAutoNext}
                                      className="mt-2 px-6 py-2 bg-gray-700 hover:bg-gray-600 rounded-full text-white text-sm"
                                    >
                                        Cancel
                                    </button>
                                </div>
                             )}
                          </div>
                        ) : (
                           <div className="text-gray-500 text-2xl mt-4">已是最後一首曲目 (End of Show)</div>
                        )}
                    </div>
                  </div>
                )}
              </div>

              {/* LOWER: Upcoming List (Context) */}
              <div className="h-[35%] bg-gray-900/50 rounded-2xl border border-gray-800 flex flex-col overflow-hidden">
                <div className="bg-gray-900 px-6 py-3 border-b border-gray-800 flex justify-between items-center">
                    <h3 className="text-gray-500 font-bold uppercase tracking-widest text-sm flex items-center gap-2">
                        <Eye size={16} /> Upcoming Cues
                    </h3>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {laterItems.length > 0 ? laterItems.map((cue, idx) => (
                    <div key={cue.id} className="flex items-center gap-6 p-4 bg-gray-900 border border-gray-800 rounded-xl opacity-70 hover:opacity-100 transition-opacity">
                      <span className="font-mono text-gray-500 text-xl font-bold w-20">{cue.timeDisplay}</span>
                      <span className="px-3 py-1 bg-gray-800 text-xs font-bold uppercase rounded text-gray-400 w-24 text-center border border-gray-700">
                        {cue.dept}
                      </span>
                      <span className="text-xl text-gray-300 font-medium truncate flex-1">{cue.content}</span>
                      {cue.priority === CuePriority.Critical && <AlertTriangle size={18} className="text-red-900" />}
                    </div>
                  )) : (
                    <div className="h-full flex items-center justify-center text-gray-700 italic">
                        No more cues in this song
                    </div>
                  )}
                </div>
              </div>

           </div>
        </div>
      </div>
    );
  }

  // --- STANDARD MODE VIEW ---
  return (
    <div className="h-[100dvh] flex flex-col bg-gray-950 text-white overflow-hidden">
      
      {/* 1. TOP BAR - Fixed */}
      <div className="shrink-0 bg-gray-900 border-b border-gray-800 shadow-xl z-20">
        <div className="max-w-7xl mx-auto px-4 py-3">
          
          {/* Top Row: Navigation & Song Title */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-4">
              <button onClick={onBack} className="p-2 hover:bg-gray-800 rounded-lg text-gray-400 hover:text-white transition">
                <ArrowLeft />
              </button>
              <div 
                className="hover:bg-gray-800 p-2 rounded -ml-2 transition-colors group flex flex-col"
              >
                <div className="flex items-center gap-2 cursor-pointer" onClick={() => setIsSongModalOpen(true)}>
                  <h1 className="text-2xl font-bold truncate max-w-md">{currentSong.title}</h1>
                  <Settings size={16} className="text-gray-600 group-hover:text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <div className="flex items-center space-x-2 text-sm text-gray-500">
                  <select
                    value={currentSong.status}
                    onChange={(e) => handleStatusChange(e.target.value as ShowStatus)}
                    className={`px-2 py-0.5 rounded text-xs font-semibold appearance-none cursor-pointer border-none outline-none ${
                      currentSong.status === 'Locked' ? 'bg-red-900 text-red-200 hover:bg-red-800' : 'bg-blue-900 text-blue-200 hover:bg-blue-800'
                    }`}
                  >
                     {Object.entries(SHOW_STATUS_LABELS).map(([val, label]) => (
                       <option key={val} value={val} className="bg-gray-800 text-gray-300">
                         {label}
                       </option>
                     ))}
                  </select>
                  <span>#{currentSong.order}</span>
                  <div className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] uppercase font-bold ${currentSong.transitionType === 'auto' ? 'bg-emerald-900 text-emerald-300' : 'bg-gray-800 text-gray-500'}`}>
                    {currentSong.transitionType === 'auto' && <Zap size={10} />}
                    {currentSong.transitionType === 'auto' ? 'AUTO NEXT' : 'MANUAL NEXT'}
                  </div>
                </div>
              </div>
            </div>

            {/* Center: Timer */}
            <Timer key={currentSong.id} onTimeUpdate={setCurrentTime} initialTime={0} duration={currentSong.durationSec} />

            {/* Right: View Controls */}
            <div className="flex items-center space-x-2">
               <button
                 onClick={() => setIsPerformanceMode(true)}
                 className="flex items-center gap-1 px-3 py-2 rounded text-sm font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-900/20 transition-all"
                 title="進入演出模式 (Performance Mode)"
               >
                 <MonitorPlay size={16} /> 演出模式
               </button>

               <div className="h-6 w-px bg-gray-700 mx-1"></div>

               {/* Edit Mode Toggle */}
               <button 
                onClick={() => setIsEditMode(!isEditMode)}
                className={`flex items-center gap-1 px-3 py-2 rounded text-sm font-bold transition-all ${
                  isEditMode ? 'bg-amber-600 text-white shadow-lg shadow-amber-900/20' : 'bg-gray-800 text-gray-400 hover:text-white'
                }`}
               >
                 <Edit3 size={16} />
                 {isEditMode ? '編輯' : '檢視'}
               </button>

               {!isEditMode && (
                 <>
                  <div className="relative group">
                    <button className="p-2 bg-gray-800 rounded hover:bg-gray-700 flex items-center space-x-2">
                      <Filter size={18} />
                      {/* <span className="text-sm font-medium">{selectedDept}</span> */}
                    </button>
                    {/* Simple Dropdown */}
                    <div className="absolute right-0 mt-2 w-48 bg-gray-800 border border-gray-700 rounded shadow-xl hidden group-hover:block z-50">
                        <button onClick={()=>setSelectedDept('所有部門')} className="block w-full text-left px-4 py-2 hover:bg-gray-700 text-sm">所有部門 (All)</button>
                        {departments.map(d => (
                          <button key={d} onClick={()=>setSelectedDept(d)} className="block w-full text-left px-4 py-2 hover:bg-gray-700 text-sm">{d}</button>
                        ))}
                    </div>
                  </div>
                  <button 
                    onClick={() => setIsLargeText(!isLargeText)}
                    className={`p-2 rounded border ${isLargeText ? 'bg-indigo-600 border-indigo-500' : 'bg-gray-800 border-gray-700'} hover:opacity-90`}
                    title="放大字體"
                  >
                    <Eye size={18} />
                  </button>
                 </>
               )}
            </div>
          </div>

          {/* NEXT CUE BANNER - Critical Info (Hidden in Edit Mode to save space or reduced) */}
          {!isEditMode && (
            <div className="bg-black/40 rounded-lg border-l-4 border-yellow-500 p-3 flex items-center justify-between relative overflow-hidden">
              <div className="absolute top-0 right-0 p-1 opacity-10">
                <PlayCircle size={80} />
              </div>
              
              <div className="flex items-center gap-6 z-10">
                 <div className="text-yellow-500 font-mono text-sm uppercase tracking-wider font-bold">下一指令 (NEXT)</div>
                 {nextCue ? (
                   <div className="flex items-center gap-4">
                      <span className="text-3xl font-mono font-bold text-white">{nextCue.timeDisplay}</span>
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 bg-gray-700 rounded text-xs text-gray-300 font-bold uppercase">{nextCue.dept}</span>
                          {nextCue.priority === CuePriority.Critical && <AlertTriangle size={16} className="text-red-500" />}
                        </div>
                        <span className="text-xl font-bold text-white line-clamp-1">{nextCue.content}</span>
                      </div>
                   </div>
                 ) : (
                   <span className="text-gray-500 italic text-xl">本曲結束 (End of Song)</span>
                 )}
              </div>

              {nextCue && (
                <div className="text-right z-10">
                  <span className="text-gray-400 text-xs uppercase block">倒數 (Countdown)</span>
                  <span className={`font-mono text-2xl font-bold ${nextCue.timeSec - currentTime <= 5 ? 'text-red-500 animate-pulse' : 'text-gray-300'}`}>
                    T-{Math.max(0, nextCue.timeSec - currentTime)}s
                  </span>
                </div>
              )}
            </div>
          )}

          {isEditMode && (
            <div className="flex justify-center py-2">
              <button 
                onClick={() => {
                  setEditingCue(null);
                  setIsCueModalOpen(true);
                }}
                className="w-full bg-gray-800 hover:bg-gray-700 border border-dashed border-gray-600 text-gray-300 py-3 rounded-lg flex items-center justify-center gap-2 transition-colors"
              >
                <Plus size={20} /> 新增 Cue 點
              </button>
            </div>
          )}

        </div>
      </div>

      {/* 2. CUE RAIL - Scrollable */}
      <div className="flex-1 overflow-y-auto p-4 scroll-smooth">
        <div className="max-w-7xl mx-auto relative min-h-full pb-24">
           {/* Vertical Line */}
           <div className="absolute left-[70px] top-0 bottom-0 w-0.5 bg-gray-800 z-0"></div>

           {timeEvents.map((event, idx) => {
             const isPast = !isEditMode && event.timeSec < currentTime;
             const isCurrent = !isEditMode && idx === activeEventIndex;

             return (
               <div 
                key={event.timeSec} 
                className={`relative flex group mb-6 transition-all duration-500 ${isPast ? 'opacity-40 grayscale' : 'opacity-100'}`}
                id={`cue-row-${event.timeSec}`}
               >
                 {/* Time Stamp */}
                 <div className="w-[70px] shrink-0 flex flex-col items-end pr-6 pt-2 z-10">
                   <span className={`font-mono font-bold ${isCurrent ? 'text-amber-400 text-xl' : 'text-gray-500'}`}>
                     {event.timeDisplay}
                   </span>
                   {isCurrent && <span className="text-[10px] text-amber-500 font-bold tracking-widest">執行中</span>}
                 </div>

                 {/* Dot on Rail */}
                 <div className={`absolute left-[66px] top-4 w-2.5 h-2.5 rounded-full border-2 z-10 transition-colors ${
                   isCurrent ? 'bg-amber-500 border-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]' : 
                   isPast ? 'bg-gray-800 border-gray-800' : 'bg-gray-900 border-gray-600'
                 }`}></div>

                 {/* Cues List for this second */}
                 <div className="flex-1 space-y-2 pl-4">
                   {event.cues.map(cue => (
                     <div 
                      key={cue.id}
                      onClick={() => {
                        if (isEditMode) {
                          setEditingCue(cue);
                          setIsCueModalOpen(true);
                        }
                      }}
                      className={`
                        rounded-lg border-l-4 p-3 shadow-lg transition-all relative
                        ${isCurrent ? 'bg-gray-800/80 ring-1 ring-amber-500/30' : 'bg-gray-900'}
                        ${cue.priority === CuePriority.Critical ? 'border-red-500' : 
                          cue.priority === CuePriority.Warn ? 'border-amber-500' : 'border-blue-500'}
                        ${isEditMode ? 'hover:ring-2 hover:ring-emerald-500 cursor-pointer pr-24' : ''}
                      `}
                     >
                       <div className="flex items-start justify-between">
                         <div className="flex flex-col gap-1 w-full">
                           <div className="flex items-center gap-2 mb-1">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 bg-gray-950 px-1.5 py-0.5 rounded">
                                {cue.dept}
                              </span>
                              {cue.type === CueType.Go && <span className="text-[10px] font-bold text-green-400 border border-green-900 px-1 rounded">GO</span>}
                              {cue.type === CueType.Standby && <span className="text-[10px] font-bold text-yellow-400 border border-yellow-900 px-1 rounded">STBY</span>}
                           </div>
                           <span className={`font-medium ${isLargeText ? 'text-2xl leading-tight' : 'text-lg text-gray-200'}`}>
                             {cue.content}
                           </span>
                           {cue.remarks && (
                             <span className="text-xs text-gray-500 italic mt-1">{cue.remarks}</span>
                           )}
                         </div>
                         
                         {isEditMode && (
                            <div className="absolute top-2 right-2 flex items-center gap-1">
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if(window.confirm('確定要刪除此 Cue 點嗎？')) {
                                    handleDeleteCue(cue.id);
                                  }
                                }}
                                className="p-1.5 text-gray-500 hover:text-red-400 hover:bg-gray-800 rounded transition-colors"
                                title="刪除 Cue 點"
                              >
                                <Trash2 size={16} />
                              </button>
                              <div className="p-1.5 text-gray-500">
                                <Edit3 size={16} />
                              </div>
                            </div>
                         )}
                       </div>
                     </div>
                   ))}
                 </div>
               </div>
             );
           })}

           {timeEvents.length === 0 && (
             <div className="text-center text-gray-500 mt-20">在此曲目或篩選條件下無 Cue 點。</div>
           )}
        </div>

        <EditCueModal 
          isOpen={isCueModalOpen}
          songId={currentSong.id}
          cue={editingCue}
          onClose={() => setIsCueModalOpen(false)}
          onSave={handleSaveCue}
          onDelete={handleDeleteCue}
        />
        
        <EditSongModal
          isOpen={isSongModalOpen}
          showId={currentSong.showId}
          song={currentSong}
          onClose={() => setIsSongModalOpen(false)}
          onSave={handleSaveSong}
          onDelete={handleDeleteSong}
        />
      </div>
    </div>
  );
};