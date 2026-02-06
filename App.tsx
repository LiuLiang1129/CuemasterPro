import React, { useState, useEffect } from 'react';
import { getShows, getSongsByShow, generateDemoData, saveShowData, deleteShow } from './services/storage';
import { Show, Song, SHOW_STATUS_LABELS } from './types';
import { SongList } from './components/SongList';
import { SongDashboard } from './components/SongDashboard';
import { ImportModal } from './components/ImportModal';
import { CreateShowModal } from './components/CreateShowModal';
import { Layers, Plus, FolderOpen, Database, FilePlus, Trash2 } from 'lucide-react';

enum View {
  Home,
  SongList,
  Dashboard
}

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>(View.Home);
  const [selectedShow, setSelectedShow] = useState<Show | null>(null);
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const [shows, setShows] = useState<Show[]>([]);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isCreateShowModalOpen, setIsCreateShowModalOpen] = useState(false);

  useEffect(() => {
    loadShows();
  }, []);

  const loadShows = () => {
    const loaded = getShows();
    setShows(loaded);
  };

  const handleCreateDemo = () => {
    const { show, songs, cues } = generateDemoData();
    saveShowData(show, songs, cues);
    loadShows();
  };

  const handleDeleteShow = (e: React.MouseEvent, showId: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (window.confirm('確定要刪除此演出嗎？此動作將刪除所有相關曲目和 Cue 點且無法復原。')) {
      deleteShow(showId);
      loadShows();
    }
  };

  const handleSelectShow = (show: Show) => {
    setSelectedShow(show);
    setCurrentView(View.SongList);
  };

  const handleSelectSong = (song: Song) => {
    setSelectedSong(song);
    setCurrentView(View.Dashboard);
  };

  const handleNextSong = () => {
    if (!selectedShow || !selectedSong) return;
    const songs = getSongsByShow(selectedShow.id);
    const idx = songs.findIndex(s => s.id === selectedSong.id);
    if (idx !== -1 && idx < songs.length - 1) {
      setSelectedSong(songs[idx + 1]);
    } else {
      // Optional: Handle end of show (return to list or show alert)
      // setCurrentView(View.SongList);
    }
  };

  // Render Home
  if (currentView === View.Home) {
    return (
      <div className="h-[100dvh] overflow-y-auto bg-gray-950 text-white p-6">
        <div className="max-w-5xl mx-auto">
          <div className="flex justify-between items-center mb-12 mt-8">
            <div>
              <h1 className="text-4xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-500 mb-2">
                CueMaster Pro
              </h1>
              <p className="text-gray-400">數位化 Show Caller 執行系統</p>
            </div>
            <div className="flex gap-3">
              <button 
                onClick={handleCreateDemo} 
                className="flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-sm text-gray-300 transition-colors"
              >
                <Database size={16} /> 載入範例
              </button>
              
              <button 
                onClick={() => setIsCreateShowModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-bold shadow-lg shadow-indigo-900/20 transition-all hover:translate-y-[-1px]"
              >
                <FilePlus size={18} /> 新增空白演出
              </button>

              <button 
                onClick={() => setIsImportModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-sm font-bold shadow-lg shadow-emerald-900/20 transition-all hover:translate-y-[-1px]"
              >
                <Plus size={18} /> 匯入 Excel
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-24">
            {shows.length === 0 ? (
               <div className="col-span-full border-2 border-dashed border-gray-800 rounded-2xl p-12 text-center">
                 <Layers className="mx-auto text-gray-700 mb-4" size={48} />
                 <h3 className="text-xl font-bold text-gray-500 mb-2">尚未建立演出</h3>
                 <p className="text-gray-600 mb-6">請建立新演出、匯入 Excel Cue 表或載入範例資料。</p>
                 <div className="flex justify-center gap-4">
                    <button onClick={() => setIsCreateShowModalOpen(true)} className="text-indigo-400 font-bold hover:underline">
                        建立空白演出
                    </button>
                    <span className="text-gray-700">|</span>
                    <button onClick={handleCreateDemo} className="text-emerald-500 font-bold hover:underline">
                        載入範例資料
                    </button>
                 </div>
               </div>
            ) : (
              shows.map(show => (
                <div 
                  key={show.id} 
                  onClick={() => handleSelectShow(show)}
                  className="relative bg-gray-900 border border-gray-800 hover:border-emerald-500/50 rounded-2xl p-6 cursor-pointer group transition-all hover:-translate-y-1 shadow-xl shadow-black/50 overflow-hidden"
                >
                  <div className="absolute top-4 right-4 z-20">
                    <button 
                      onClick={(e) => handleDeleteShow(e, show.id)}
                      className="p-2 text-gray-600 hover:text-red-500 bg-gray-900/50 hover:bg-gray-800 rounded-full transition-colors border border-transparent hover:border-red-900/50"
                      title="刪除演出"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>

                  <div className="flex justify-between items-start mb-4 relative z-10">
                    <div className="p-3 bg-gray-800 rounded-lg group-hover:bg-gray-700 transition-colors">
                      <FolderOpen className="text-emerald-500" />
                    </div>
                    <span className={`text-xs font-bold px-2 py-1 rounded uppercase ${
                      show.status === 'Locked' ? 'bg-red-900/30 text-red-500' : 'bg-gray-800 text-gray-400'
                    }`}>
                      {SHOW_STATUS_LABELS[show.status]}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-gray-100 mb-2 line-clamp-2 pr-8 relative z-10">{show.name}</h3>
                  <div className="text-sm text-gray-500 relative z-10">
                    <p>{new Date(show.date).toLocaleDateString()}</p>
                    <p className="mt-2 text-xs">最後更新: {new Date(show.lastUpdated).toLocaleTimeString()}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
        
        {isImportModalOpen && (
          <ImportModal 
            onClose={() => setIsImportModalOpen(false)} 
            onImportComplete={loadShows} 
          />
        )}

        {isCreateShowModalOpen && (
          <CreateShowModal
            isOpen={isCreateShowModalOpen}
            onClose={() => setIsCreateShowModalOpen(false)}
            onShowCreated={(show) => {
              loadShows();
              handleSelectShow(show);
            }}
          />
        )}
      </div>
    );
  }

  // Render Song List
  if (currentView === View.SongList && selectedShow) {
    const songs = getSongsByShow(selectedShow.id);
    return (
      <SongList 
        show={selectedShow}
        songs={songs}
        onSelectSong={handleSelectSong}
        onBack={() => {
          setSelectedShow(null);
          setCurrentView(View.Home);
        }}
      />
    );
  }

  // Render Dashboard
  if (currentView === View.Dashboard && selectedSong) {
    return (
      <SongDashboard 
        song={selectedSong}
        onNextSong={handleNextSong}
        onBack={() => {
          setSelectedSong(null);
          setCurrentView(View.SongList);
        }}
      />
    );
  }

  return <div>Error: Unknown View</div>;
};

export default App;
