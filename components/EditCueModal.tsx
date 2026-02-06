import React, { useState, useEffect } from 'react';
import { X, Save, Trash2 } from 'lucide-react';
import { Cue, CueType, CuePriority } from '../types';

interface EditCueModalProps {
  songId: string;
  cue?: Cue | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (cue: Cue) => void;
  onDelete?: (cueId: string) => void;
}

export const EditCueModal: React.FC<EditCueModalProps> = ({ songId, cue, isOpen, onClose, onSave, onDelete }) => {
  const [timeStr, setTimeStr] = useState('00:00');
  const [dept, setDept] = useState('燈光');
  const [content, setContent] = useState('');
  const [type, setType] = useState<CueType>(CueType.Go);
  const [priority, setPriority] = useState<CuePriority>(CuePriority.Info);
  const [remarks, setRemarks] = useState('');

  const commonDepts = ['燈光', '音響', '視訊', '機關', '特效', '走位', '舞群', '道具', 'Program', 'Artist'];

  useEffect(() => {
    if (cue) {
      setTimeStr(cue.timeDisplay);
      setDept(cue.dept);
      setContent(cue.content);
      setType(cue.type);
      setPriority(cue.priority);
      setRemarks(cue.remarks || '');
    } else {
      setTimeStr('00:00');
      setDept('燈光');
      setContent('');
      setType(CueType.Go);
      setPriority(CuePriority.Info);
      setRemarks('');
    }
  }, [cue, isOpen]);

  if (!isOpen) return null;

  const parseToSeconds = (str: string): number => {
    const parts = str.split(':');
    if (parts.length === 2) {
      return parseInt(parts[0]) * 60 + parseInt(parts[1]);
    }
    return 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const sec = parseToSeconds(timeStr);
    
    // Normalize display time (e.g. 1:5 -> 01:05)
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    const normalizedDisplay = `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;

    const newCue: Cue = {
      id: cue ? cue.id : `cue_${Date.now()}`,
      songId,
      timeSec: sec,
      timeDisplay: normalizedDisplay,
      dept,
      content,
      type,
      priority,
      remarks,
    };
    onSave(newCue);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 w-full max-w-md shadow-2xl">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-white">
            {cue ? '編輯 Cue 點' : '新增 Cue 點'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">時間 (mm:ss)</label>
              <input
                type="text"
                required
                pattern="[0-9]{1,2}:[0-9]{2}"
                title="Format: mm:ss"
                className="w-full bg-gray-800 border border-gray-700 rounded p-2 text-white focus:border-emerald-500 outline-none font-mono"
                value={timeStr}
                onChange={e => setTimeStr(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">部門</label>
              <select
                required
                className="w-full bg-gray-800 border border-gray-700 rounded p-2 text-white focus:border-emerald-500 outline-none"
                value={dept}
                onChange={e => setDept(e.target.value)}
              >
                {/* Preserve existing custom dept if not in list */}
                {!commonDepts.includes(dept) && <option value={dept}>{dept}</option>}
                {commonDepts.map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1">內容指令</label>
            <input
              type="text"
              required
              className="w-full bg-gray-800 border border-gray-700 rounded p-2 text-white focus:border-emerald-500 outline-none"
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder="例如：Spot on Center, Blackout..."
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">類型</label>
              <select
                className="w-full bg-gray-800 border border-gray-700 rounded p-2 text-white focus:border-emerald-500 outline-none"
                value={type}
                onChange={e => setType(e.target.value as CueType)}
              >
                <option value={CueType.Go}>Go (執行)</option>
                <option value={CueType.Standby}>Standby (預備)</option>
                <option value={CueType.Note}>Note (筆記)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">優先級</label>
              <select
                className="w-full bg-gray-800 border border-gray-700 rounded p-2 text-white focus:border-emerald-500 outline-none"
                value={priority}
                onChange={e => setPriority(e.target.value as CuePriority)}
              >
                <option value={CuePriority.Info}>Info (一般)</option>
                <option value={CuePriority.Warn}>Warn (注意)</option>
                <option value={CuePriority.Critical}>Critical (關鍵)</option>
              </select>
            </div>
          </div>

          <div>
             <label className="block text-sm text-gray-400 mb-1">備註 (選填)</label>
             <input
              type="text"
              className="w-full bg-gray-800 border border-gray-700 rounded p-2 text-gray-300 focus:border-emerald-500 outline-none text-sm"
              value={remarks}
              onChange={e => setRemarks(e.target.value)}
            />
          </div>

          <div className="flex justify-between items-center pt-4">
             {cue && onDelete ? (
               <button 
                type="button" 
                onClick={() => {
                  if (window.confirm('確定要刪除此 Cue 點嗎？')) {
                    onDelete(cue.id);
                    onClose();
                  }
                }}
                className="text-red-500 hover:text-red-400 flex items-center gap-1 text-sm transition-colors"
               >
                 <Trash2 size={16} /> 刪除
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