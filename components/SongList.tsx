import React, { useState, useRef } from 'react';
import { Song, Show, SHOW_STATUS_LABELS } from '../types';
import { Search, Clock, FileText, ChevronRight, Plus, Edit2, GripVertical, Download, Zap } from 'lucide-react';
import { EditSongModal } from './EditSongModal';
import { addSong, updateSong, deleteSong, reorderSongs, getCues } from '../services/storage';
import { exportToExcel } from '../services/excelParser';

interface SongListProps {
  show: Show;
  songs: Song[];
  onSelectSong: (song: Song) => void;
  onBack: () => void;
}

export const SongList: React.FC<SongListProps> = ({ show, songs, onSelectSong, onBack }) => {
  const [filter, setFilter] = useState('');
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingSong, setEditingSong] = useState<Song | null>(null);
  const [localSongs, setLocalSongs] = useState(songs);
  
  // DnD state
  const dragItem = useRef<number | null>(null);
  const dragOverItem = useRef<number | null>(null);

  React.useEffect(() => {
    setLocalSongs(songs);
  }, [songs]);

  const handleSaveSong = (song: Song) => {
    if (editingSong) {
      updateSong(song);
      setLocalSongs(prev => prev.map(s => s.id === song.id ? song : s));
    } else {
      // Set new order to last
      const maxOrder = Math.max(...localSongs.map(s => s.order), 0);
      song.order = maxOrder + 1;
      addSong(song);
      setLocalSongs(prev => [...prev, song].sort((a,b) => a.order - b.order));
    }
  };

  const handleDeleteSong = (songId: string) => {
    deleteSong(songId);
    setLocalSongs(prev => prev.filter(s => s.id !== songId));
    setIsEditModalOpen(false);
    setEditingSong(null);
  };

  const handleExport = () => {
    const allCues = getCues();
    exportToExcel(show, localSongs, allCues);
  };

  // Drag and Drop Handlers
  const handleSort = () => {
    if (dragItem.current === null || dragOverItem.current === null) return;
    
    // Duplicate items
    let _songs = [...localSongs];
    
    // Remove and save the dragged item content
    const draggedItemContent = _songs.splice(dragItem.current, 1)[0];
    
    // Switch the position
    _songs.splice(dragOverItem.current, 0, draggedItemContent);
    
    // Reset positions
    dragItem.current = null;
    dragOverItem.current = null;
    
    // Update local state and save to storage with new order
    setLocalSongs(_songs);
    reorderSongs(show.id, _songs);
  };

  const filteredSongs = localSongs.filter(s => 
    s.title.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div className="h-[100dvh] overflow-y-auto bg-gray-950 text-white p-6">
      <div className="max-w-4xl mx-auto pb-12">
        <button onClick={onBack} className="text-gray-400 hover:text-white mb-6 text-sm flex items-center gap-1">
           &larr; 返回演出列表
        </button>

        <header className="mb-8">
          <div className="flex justify-between items-end">
            <div>
              <h2 className="text-sm text-gray-400 uppercase tracking-widest font-bold mb-1">Show Dashboard (演出總覽)</h2>
              <h1 className="text-3xl font-bold text-white">{show.name}</h1>
            </div>
            <div className="text-right flex gap-3">
              <button 
                onClick={handleExport}
                className="bg-gray-800 hover:bg-gray-700 text-gray-300 px-4 py-2 rounded-lg font-bold flex items-center gap-2 transition-all border border-gray-700 hover:border-gray-500"
                title="匯出成 Excel"
              >
                <Download size={18} /> 匯出 Excel
              </button>
              <button 
                onClick={() => {
                  setEditingSong(null);
                  setIsEditModalOpen(true);
                }}
                className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-lg font-bold flex items-center gap-2 shadow-lg transition-all"
              >
                <Plus size={18} /> 新增曲目
              </button>
            </div>
          </div>
          
          <div className="mt-6 relative">
            <Search className="absolute left-3 top-3 text-gray-500" size={20} />
            <input 
              type="text" 
              placeholder="搜尋曲目 (Search songs)..." 
              className="w-full bg-gray-900 border border-gray-800 rounded-lg py-3 pl-10 pr-4 text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </div>
        </header>

        <div className="space-y-3">
          {filteredSongs.map((song, index) => (
            <div 
              key={song.id} 
              className="group bg-gray-900 hover:bg-gray-800 border border-gray-800 hover:border-emerald-500/50 rounded-xl p-4 transition-all duration-200 flex items-center justify-between"
              draggable={!filter} // Only allow drag if not filtering
              onDragStart={(e) => {
                dragItem.current = index;
                e.currentTarget.classList.add('opacity-50');
              }}
              onDragEnter={(e) => {
                dragOverItem.current = index;
              }}
              onDragEnd={(e) => {
                e.currentTarget.classList.remove('opacity-50');
                handleSort();
              }}
              onDragOver={(e) => e.preventDefault()}
            >
              {/* Drag Handle */}
              {!filter && (
                <div className="mr-3 text-gray-600 cursor-grab active:cursor-grabbing hover:text-gray-400">
                  <GripVertical size={20} />
                </div>
              )}

              <div 
                className="flex items-center gap-4 flex-1 cursor-pointer"
                onClick={() => onSelectSong(song)}
              >
                <div className="w-10 h-10 rounded-full bg-gray-800 flex items-center justify-center font-mono font-bold text-gray-400 group-hover:text-emerald-400 transition-colors">
                  {index + 1}
                </div>
                <div>
                  <h3 className="font-bold text-lg text-gray-200 group-hover:text-white flex items-center gap-2">
                    {song.title}
                    {song.transitionType === 'auto' && (
                      <span className="text-emerald-500" title="Auto Next Song">
                        <Zap size={14} fill="currentColor" />
                      </span>
                    )}
                  </h3>
                  <div className="flex items-center gap-3 text-sm text-gray-500 mt-1">
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                       song.status === 'Locked' ? 'bg-red-900/30 text-red-400' : 'bg-blue-900/30 text-blue-400'
                    }`}>
                      {SHOW_STATUS_LABELS[song.status]}
                    </span>
                    {song.durationSec && (
                      <span className="flex items-center gap-1">
                        <Clock size={12} />
                        {Math.floor(song.durationSec / 60)}:{String(song.durationSec % 60).padStart(2, '0')}
                      </span>
                    )}
                    {song.remarks && (
                      <span className="flex items-center gap-1 text-gray-600 truncate max-w-[150px]">
                        <FileText size={12} /> {song.remarks}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingSong(song);
                    setIsEditModalOpen(true);
                  }}
                  className="p-2 text-gray-600 hover:text-emerald-400 hover:bg-gray-700 rounded-full transition-colors"
                >
                  <Edit2 size={18} />
                </button>
                <ChevronRight className="text-gray-600 group-hover:text-emerald-500 transition-colors" />
              </div>
            </div>
          ))}

          {filteredSongs.length === 0 && (
            <div className="text-center py-12 text-gray-600">
              找不到符合 "{filter}" 的曲目
            </div>
          )}
        </div>

        <EditSongModal 
          isOpen={isEditModalOpen}
          showId={show.id}
          song={editingSong}
          onClose={() => setIsEditModalOpen(false)}
          onSave={handleSaveSong}
          onDelete={handleDeleteSong}
        />
      </div>
    </div>
  );
};