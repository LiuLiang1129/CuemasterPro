import React, { useState } from 'react';
import { Upload, X, AlertCircle, FileSpreadsheet } from 'lucide-react';
import { parseExcel } from '../services/excelParser';
import { saveShowData } from '../services/storage';

interface ImportModalProps {
  onClose: () => void;
  onImportComplete: () => void;
}

export const ImportModal: React.FC<ImportModalProps> = ({ onClose, onImportComplete }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setError(null);

    try {
      const { show, songs, cues } = await parseExcel(file);
      if (songs.length === 0) {
        throw new Error("找不到有效曲目。請檢查 Excel 標題列 (Song, Time, Dept, Content)。");
      }
      saveShowData(show, songs, cues);
      onImportComplete();
      onClose();
    } catch (err: any) {
      setError(err.message || "Excel 檔案解析失敗。");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 w-full max-w-lg shadow-2xl">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <FileSpreadsheet className="text-emerald-500" />
            匯入 Excel Cue 表
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X size={24} />
          </button>
        </div>

        <div className="space-y-4">
          <p className="text-gray-300 text-sm">
            請上傳包含以下欄位的 Excel 檔案 (.xlsx)：
            <br />
            <code className="bg-gray-800 px-1 py-0.5 rounded text-emerald-400">Song</code> 或 <code className="bg-gray-800 px-1 py-0.5 rounded text-emerald-400">曲名</code>,
            <code className="bg-gray-800 px-1 py-0.5 rounded text-emerald-400">Time</code> (mm:ss),
            <code className="bg-gray-800 px-1 py-0.5 rounded text-emerald-400">Dept</code> 或 <code className="bg-gray-800 px-1 py-0.5 rounded text-emerald-400">部門</code>,
            <code className="bg-gray-800 px-1 py-0.5 rounded text-emerald-400">Content</code> 或 <code className="bg-gray-800 px-1 py-0.5 rounded text-emerald-400">內容</code>。
          </p>
          
          <div className="border-2 border-dashed border-gray-700 rounded-lg p-8 text-center hover:border-emerald-500 transition-colors bg-gray-950">
            {loading ? (
              <div className="flex flex-col items-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mb-2"></div>
                <span className="text-gray-400">解析中...</span>
              </div>
            ) : (
              <label className="cursor-pointer flex flex-col items-center">
                <Upload size={40} className="text-gray-500 mb-2" />
                <span className="text-gray-300 font-medium">點擊上傳檔案</span>
                <span className="text-gray-600 text-xs mt-1">.xlsx, .xls</span>
                <input type="file" accept=".xlsx,.xls" className="hidden" onChange={handleFileChange} />
              </label>
            )}
          </div>

          {error && (
            <div className="bg-red-900/50 border border-red-800 p-3 rounded flex items-start gap-2 text-red-200 text-sm">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};