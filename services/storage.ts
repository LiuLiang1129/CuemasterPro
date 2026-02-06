import { Show, Song, Cue, ShowStatus, CueType, CuePriority } from '../types';

const STORAGE_KEYS = {
  SHOWS: 'cuemaster_shows',
  SONGS: 'cuemaster_songs',
  CUES: 'cuemaster_cues',
};

// Mock data generator for demo purposes
export const generateDemoData = () => {
  const showId = 'show_' + Date.now();
  const show: Show = {
    id: showId,
    name: '2025 世界巡迴演唱會 - 台北站',
    date: new Date().toISOString(),
    status: ShowStatus.Rehearsal,
    lastUpdated: new Date().toISOString(),
  };

  const songs: Song[] = [
    { id: 'song_1', showId, title: '1. 開場 / Overture', order: 1, durationSec: 180, status: ShowStatus.Locked, lastUpdated: new Date().toISOString(), transitionType: 'manual' },
    { id: 'song_2', showId, title: '2. 霓虹光影 (Neon Lights)', order: 2, durationSec: 240, status: ShowStatus.Rehearsal, lastUpdated: new Date().toISOString(), transitionType: 'auto' },
    { id: 'song_3', showId, title: '3. 心碎情歌 (Heartbreak Ballad)', order: 3, durationSec: 210, status: ShowStatus.Draft, lastUpdated: new Date().toISOString(), transitionType: 'manual' },
  ];

  const cues: Cue[] = [
    // Song 1
    { id: 'c1', songId: 'song_1', timeSec: 0, timeDisplay: '00:00', dept: '音響', content: 'Program 開始', type: CueType.Go, priority: CuePriority.Critical },
    { id: 'c2', songId: 'song_1', timeSec: 0, timeDisplay: '00:00', dept: '燈光', content: '全場暗 (Blackout)', type: CueType.Go, priority: CuePriority.Critical },
    { id: 'c3', songId: 'song_1', timeSec: 10, timeDisplay: '00:10', dept: '視訊', content: '開場 Loop 播放', type: CueType.Go, priority: CuePriority.Info },
    { id: 'c4', songId: 'song_1', timeSec: 30, timeDisplay: '00:30', dept: '燈光', content: '準備：主唱定點光', type: CueType.Standby, priority: CuePriority.Warn },
    { id: 'c5', songId: 'song_1', timeSec: 35, timeDisplay: '00:35', dept: '燈光', content: 'GO 主唱定點光', type: CueType.Go, priority: CuePriority.Critical },
    
    // Song 2
    { id: 'c6', songId: 'song_2', timeSec: 0, timeDisplay: '00:00', dept: '樂隊', content: 'Click 開始', type: CueType.Go, priority: CuePriority.Info },
    { id: 'c7', songId: 'song_2', timeSec: 45, timeDisplay: '00:45', dept: '特效', content: '準備：舞台煙火確認', type: CueType.Standby, priority: CuePriority.Warn },
    { id: 'c8', songId: 'song_2', timeSec: 50, timeDisplay: '00:50', dept: '特效', content: '噴火 x4', type: CueType.Go, priority: CuePriority.Critical },
  ];

  return { show, songs, cues };
};

export const saveShowData = (show: Show, songs: Song[], cues: Cue[]) => {
  const existingShows = getShows();
  const existingSongs = getSongs();
  const existingCues = getCues();

  // Update or Add
  const updatedShows = [...existingShows.filter(s => s.id !== show.id), show];
  const updatedSongs = [...existingSongs.filter(s => s.showId !== show.id), ...songs];
  const updatedCues = [...existingCues.filter(c => !songs.find(s => s.id === c.songId)), ...cues];

  localStorage.setItem(STORAGE_KEYS.SHOWS, JSON.stringify(updatedShows));
  localStorage.setItem(STORAGE_KEYS.SONGS, JSON.stringify(updatedSongs));
  localStorage.setItem(STORAGE_KEYS.CUES, JSON.stringify(updatedCues));
};

// Create a new empty show
export const createNewShow = (name: string, dateStr: string) => {
  const show: Show = {
    id: 'show_' + Date.now(),
    name: name,
    date: dateStr,
    status: ShowStatus.Draft,
    lastUpdated: new Date().toISOString(),
  };
  
  const shows = getShows();
  shows.push(show);
  localStorage.setItem(STORAGE_KEYS.SHOWS, JSON.stringify(shows));
  return show;
};

export const getShows = (): Show[] => {
  const data = localStorage.getItem(STORAGE_KEYS.SHOWS);
  return data ? JSON.parse(data) : [];
};

export const getSongs = (): Song[] => {
  const data = localStorage.getItem(STORAGE_KEYS.SONGS);
  return data ? JSON.parse(data) : [];
};

export const getCues = (): Cue[] => {
  const data = localStorage.getItem(STORAGE_KEYS.CUES);
  return data ? JSON.parse(data) : [];
};

export const getSongsByShow = (showId: string): Song[] => {
  return getSongs().filter(s => s.showId === showId).sort((a, b) => a.order - b.order);
};

export const getCuesBySong = (songId: string): Cue[] => {
  return getCues().filter(c => c.songId === songId).sort((a, b) => a.timeSec - b.timeSec);
};

// --- CRUD Operations for Shows ---

export const deleteShow = (showId: string) => {
  // 1. Delete the Show
  const allShows = getShows();
  const showsToKeep = allShows.filter(s => s.id !== showId);
  
  // 2. Identify Songs to Delete
  const allSongs = getSongs();
  const songsToDelete = allSongs.filter(s => s.showId === showId);
  const songsToKeep = allSongs.filter(s => s.showId !== showId);
  
  // 3. Identify Cues to Delete (based on Song IDs)
  const songIdsToDelete = new Set(songsToDelete.map(s => s.id));
  const allCues = getCues();
  const cuesToKeep = allCues.filter(c => !songIdsToDelete.has(c.songId));

  // 4. Save Updates
  localStorage.setItem(STORAGE_KEYS.SHOWS, JSON.stringify(showsToKeep));
  localStorage.setItem(STORAGE_KEYS.SONGS, JSON.stringify(songsToKeep));
  localStorage.setItem(STORAGE_KEYS.CUES, JSON.stringify(cuesToKeep));
};


// --- CRUD Operations for Songs ---

export const addSong = (song: Song) => {
  const songs = getSongs();
  songs.push(song);
  localStorage.setItem(STORAGE_KEYS.SONGS, JSON.stringify(songs));
};

export const updateSong = (updatedSong: Song) => {
  const songs = getSongs();
  const index = songs.findIndex(s => s.id === updatedSong.id);
  if (index !== -1) {
    songs[index] = updatedSong;
    localStorage.setItem(STORAGE_KEYS.SONGS, JSON.stringify(songs));
  }
};

export const deleteSong = (songId: string) => {
  const songs = getSongs().filter(s => s.id !== songId);
  const cues = getCues().filter(c => c.songId !== songId); // Also delete associated cues
  localStorage.setItem(STORAGE_KEYS.SONGS, JSON.stringify(songs));
  localStorage.setItem(STORAGE_KEYS.CUES, JSON.stringify(cues));
};

export const reorderSongs = (showId: string, orderedSongs: Song[]) => {
  const allSongs = getSongs();
  // Keep songs from other shows
  const otherSongs = allSongs.filter(s => s.showId !== showId);
  
  // Re-assign order based on array index
  const updatedOrderedSongs = orderedSongs.map((s, index) => ({
    ...s,
    order: index + 1
  }));
  
  const newSongs = [...otherSongs, ...updatedOrderedSongs];
  localStorage.setItem(STORAGE_KEYS.SONGS, JSON.stringify(newSongs));
};

// --- CRUD Operations for Cues ---

export const addCue = (cue: Cue) => {
  const cues = getCues();
  cues.push(cue);
  localStorage.setItem(STORAGE_KEYS.CUES, JSON.stringify(cues));
};

export const updateCue = (updatedCue: Cue) => {
  const cues = getCues();
  const index = cues.findIndex(c => c.id === updatedCue.id);
  if (index !== -1) {
    cues[index] = updatedCue;
    localStorage.setItem(STORAGE_KEYS.CUES, JSON.stringify(cues));
  }
};

export const deleteCue = (cueId: string) => {
  const cues = getCues().filter(c => c.id !== cueId);
  localStorage.setItem(STORAGE_KEYS.CUES, JSON.stringify(cues));
};