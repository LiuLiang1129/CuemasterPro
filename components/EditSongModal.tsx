import React, { useState, useEffect } from 'react';
import { X, Save, Trash2 } from 'lucide-react';
import { Song, ShowStatus, SHOW_STATUS_LABELS } from '../types';

interface EditSongModalProps {
  showId: string;
  song?: Song | null; // If null, we are adding a new song
  isOpen: boolean;
  onClose: () => void;
  onSave: (song: Song) => void;
  onDelete?: (songId: string) => void;
}

export const EditSongModal: React.FC<EditSongModalProps> = ({ showId, song, isOpen, onClose, onSave, onDelete }) => {
  const [title, setTitle] = useState('');
  const [status, setStatus] = useState<ShowStatus>(ShowStatus.Draft);
  const [durationStr, setDurationStr] = useState('00:00');
  const [remarks, setRemarks] = useState('');
  const [transitionType, setTransitionType] = useState<'auto' | 'manual'>('manual');

  useEffect(() => {
    if (song) {
      setTitle(song.title);
      setStatus(song.status);
      setRemarks(song.remarks || '');
      setTransitionType(song.transitionType || 'manual');
      
      const sec = song.durationSec || 0;
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      setDurationStr(`${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`);
    } else {
      setTitle('');
      setStatus(ShowStatus.Draft);
      setDurationStr('00:00');
      setRemarks('');
      setTransitionType('manual');
    }
  }, [song, isOpen]);

  if (!isOpen) return null;

  const parseDuration = (str: string) => {
    const parts = str.split(':');
    if (parts.length === 2) {
      return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
    }
    return 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newSong: Song = {
      id: song ? song.id : `song_${Date.now()}`,
      showId,
      title,
      // Order is handled by parent/list
      order: song ? song.order : 9999, 
      status,
      lastUpdated: new Date().toISOString(),
      durationSec: parseDuration(durationStr),
      remarks,
      transitionType,
    };
    onSave(newSong);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 w-full max-w-md shadow-2xl">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-white">
            {song ? '編輯曲目' : '新增曲目'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">曲名 (Title)</label>
            <input
              type="text"
              required
              className="w-full bg-gray-800 border border-gray-700 rounded p-2 text-white focus:border-emerald-500 outline-none"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="例如：Opening, Neon Lights..."
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
             <div>
                <label className="block text-sm text-gray-400 mb-1">時間長度 (mm:ss)</label>
                <input
                  type="text"
                  pattern="[0-9]{1,3}:[0-9]{2}"
                  title="格式: mm:ss"
                  className="w-full bg-gray-800 border border-gray-700 rounded p-2 text-white focus:border-emerald-500 outline-none font-mono"
                  value={durationStr}
                  onChange={e => setDurationStr(e.target.value)}
                />
             </div>
             <div>
                <label className="block text-sm text-gray-400 mb-1">狀態 (Status)</label>
                <select
                  className="w-full bg-gray-800 border border-gray-700 rounded p-2 text-white focus:border-emerald-500 outline-none"
                  value={status}
                  onChange={e => setStatus(e.target.value as ShowStatus)}
                >
                  {Object.entries(SHOW_STATUS_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
             </div>
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-2">切換模式 (Transition)</label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input 
                  type="radio" 
                  name="transition" 
                  value="manual" 
                  checked={transitionType === 'manual'}
                  onChange={() => setTransitionType('manual')}
                  className="accent-emerald-500"
                />
                <span className="text-sm text-white">手動 (Manual)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input 
                  type="radio" 
                  name="transition" 
                  value="auto" 
                  checked={transitionType === 'auto'}
                  onChange={() => setTransitionType('auto')}
                  className="accent-emerald-500"
                />
                <span className="text-sm text-white">自動 (Auto)</span>
              </label>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {transitionType === 'auto' 
                ? '曲目結束後將自動倒數並進入下一首。' 
                : '曲目結束後需手動點擊進入下一首。'}
            </p>
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1">備註 (Remarks)</label>
            <textarea
              className="w-full bg-gray-800 border border-gray-700 rounded p-2 text-white focus:border-emerald-500 outline-none h-20 resize-none"
              value={remarks}
              onChange={e => setRemarks(e.target.value)}
              placeholder="演出重點、注意事項..."
            />
          </div>

          <div className="flex justify-between items-center pt-4">
             {song && onDelete ? (
               <button 
                type="button" 
                onClick={() => {
                  if (window.confirm('確定要刪除此曲目及其所有 Cue 點嗎？此動作無法復原。')) {
                    onDelete(song.id);
                    onClose();
                  }
                }}
                className="text-red-500 hover:text-red-400 flex items-center gap-1 text-sm transition-colors"
               >
                 <Trash2 size={16} /> 刪除曲目
               </button>
             ) : <div></div>}

             <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded text-gray-300 hover:text-white hover:bg-gray-800"
              >
                取消
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded font-bold flex items-center gap-2"
              >
                <Save size={18} /> 儲存
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};