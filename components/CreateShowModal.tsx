import React, { useState } from 'react';
import { X, Calendar, Type } from 'lucide-react';
import { createNewShow } from '../services/storage';
import { Show } from '../types';

interface CreateShowModalProps {
  isOpen: boolean;
  onClose: () => void;
  onShowCreated: (show: Show) => void;
}

export const CreateShowModal: React.FC<CreateShowModalProps> = ({ isOpen, onClose, onShowCreated }) => {
  const [name, setName] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const newShow = createNewShow(name, date);
    onShowCreated(newShow);
    setName('');
    setDate(new Date().toISOString().split('T')[0]);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 w-full max-w-md shadow-2xl">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Type className="text-indigo-500" />
            建立空白演出
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">演出名稱 (Show Name)</label>
            <input
              type="text"
              required
              autoFocus
              className="w-full bg-gray-800 border border-gray-700 rounded p-2 text-white focus:border-indigo-500 outline-none"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="例如：2025 校園巡迴演唱會"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1">日期 (Date)</label>
            <div className="relative">
              <Calendar className="absolute left-3 top-2.5 text-gray-500" size={16} />
              <input
                type="date"
                required
                className="w-full bg-gray-800 border border-gray-700 rounded p-2 pl-10 text-white focus:border-indigo-500 outline-none"
                value={date}
                onChange={e => setDate(e.target.value)}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded text-gray-300 hover:text-white hover:bg-gray-800"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded font-bold shadow-lg shadow-indigo-900/20 transition-all"
            >
              建立演出
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};