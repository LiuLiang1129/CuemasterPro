import * as XLSX from 'xlsx';
import { Cue, CuePriority, CueType, Song, Show, ShowStatus } from '../types';

interface RawRow {
  Song?: string;
  Time?: string;
  Dept?: string;
  Content?: string;
  Section?: string;
  Priority?: string;
  Type?: string;
  Duration?: string | number;
  [key: string]: any;
}

const parseTime = (timeStr: string | number): { sec: number; display: string } => {
  if (typeof timeStr === 'number') {
    // Excel fraction of day (e.g. 0.5 = 12:00)
    // Roughly handling, usually best to force text format in Excel
    const totalSeconds = Math.round(timeStr * 86400);
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return {
      sec: totalSeconds,
      display: `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
    };
  }

  if (typeof timeStr === 'string') {
    const normalized = timeStr.trim();
    const parts = normalized.split(':');
    if (parts.length === 2) {
      const m = parseInt(parts[0], 10);
      const s = parseInt(parts[1], 10);
      if (!Number.isNaN(m) && !Number.isNaN(s)) {
        return { sec: m * 60 + s, display: `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}` };
      }
    }
    if (parts.length === 3) {
      const h = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10);
      const s = parseInt(parts[2], 10);
      if (!Number.isNaN(h) && !Number.isNaN(m) && !Number.isNaN(s)) {
        const total = h * 3600 + m * 60 + s;
        const mm = Math.floor(total / 60);
        const ss = total % 60;
        return { sec: total, display: `${mm.toString().padStart(2, '0')}:${ss.toString().padStart(2, '0')}` };
      }
    }
  }

  return { sec: 0, display: '00:00' };
};

const formatDuration = (sec?: number): string => {
  const safeSec = Math.max(0, sec || 0);
  const m = Math.floor(safeSec / 60);
  const s = safeSec % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
};

const hasValue = (value: unknown): boolean => {
  if (value === null || value === undefined) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  return true;
};

export const parseExcel = async (file: File): Promise<{ show: Show; songs: Song[]; cues: Cue[] }> => {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  const jsonData = XLSX.utils.sheet_to_json<RawRow>(worksheet);

  const showId = `show_${Date.now()}`;
  const show: Show = {
    id: showId,
    name: file.name.replace('.xlsx', '').replace('.xls', ''),
    date: new Date().toISOString(),
    status: ShowStatus.Draft,
    lastUpdated: new Date().toISOString(),
  };

  const songsMap = new Map<string, Song>();
  const importedDurationMap = new Map<string, number>();
  const cues: Cue[] = [];

  let songOrder = 1;

  jsonData.forEach((row, index) => {
    const songTitle = row.Song || row['曲名'];
    if (!songTitle) return; // Skip invalid rows

    // Create or retrieve Song
    if (!songsMap.has(songTitle)) {
      songsMap.set(songTitle, {
        id: `song_${showId}_${songOrder}`,
        showId,
        title: songTitle,
        order: songOrder++,
        status: ShowStatus.Draft,
        lastUpdated: new Date().toISOString(),
        transitionType: 'manual', // Default
      });
    }
    const song = songsMap.get(songTitle)!;

    const rawDuration = row.Duration || row['時間長度'] || row['長度'];
    if (hasValue(rawDuration)) {
      const parsedDuration = parseTime(rawDuration as string | number).sec;
      if (!Number.isNaN(parsedDuration) && parsedDuration >= 0) {
        const current = importedDurationMap.get(song.id) || 0;
        importedDurationMap.set(song.id, Math.max(current, parsedDuration));
      }
    }

    // Parse Cue
    const timeRaw = row.Time || row['時間'] || '00:00';
    const { sec, display } = parseTime(timeRaw);

    // Parse Priority
    let priority = CuePriority.Info;
    const pRaw = (row.Priority || row['優先級'] || '').toLowerCase();
    if (pRaw.includes('crit') || pRaw.includes('關鍵')) priority = CuePriority.Critical;
    else if (pRaw.includes('warn') || pRaw.includes('注意')) priority = CuePriority.Warn;

    // Parse Type
    let type = CueType.Note;
    const tRaw = (row.Type || row['類型'] || '').toLowerCase();
    if (tRaw.includes('go') || tRaw.includes('執行')) type = CueType.Go;
    else if (tRaw.includes('standby') || tRaw.includes('std') || tRaw.includes('預備')) type = CueType.Standby;

    cues.push({
      id: `cue_${Date.now()}_${index}`,
      songId: song.id,
      timeSec: sec,
      timeDisplay: display,
      dept: row.Dept || row['部門'] || '一般',
      content: row.Content || row['內容'] || '',
      section: row.Section || row['段落'],
      priority,
      type,
      remarks: row.Remarks || row['備註'],
    });
  });

  // Prefer imported duration from Excel; fallback to last cue time + 10s buffer.
  const songs = Array.from(songsMap.values()).map(song => {
    const importedDuration = importedDurationMap.get(song.id);
    if (importedDuration !== undefined) {
      return { ...song, durationSec: importedDuration };
    }

    const songCues = cues.filter(c => c.songId === song.id);
    const lastCueTime = Math.max(...songCues.map(c => c.timeSec), 0);
    return { ...song, durationSec: lastCueTime + 10 };
  });

  return { show, songs, cues };
};

export const exportToExcel = (show: Show, songs: Song[], allCues: Cue[]) => {
  const rows: any[] = [];

  // Sort songs by order
  const sortedSongs = [...songs].sort((a, b) => a.order - b.order);
  const songIds = new Set(sortedSongs.map(s => s.id));

  // Filter relevant cues
  const relevantCues = allCues.filter(c => songIds.has(c.songId));

  sortedSongs.forEach(song => {
    const songCues = relevantCues
      .filter(c => c.songId === song.id)
      .sort((a, b) => a.timeSec - b.timeSec);

    if (songCues.length === 0) {
      // Add a placeholder row for songs without cues
      rows.push({
        'Song': song.title,
        'Duration': formatDuration(song.durationSec),
        'Time': '00:00',
        'Dept': 'Info',
        'Content': '(No Cues)',
        'Section': '',
        'Type': 'Note',
        'Priority': 'Info',
        'Remarks': song.remarks || ''
      });
    } else {
      songCues.forEach(cue => {
        rows.push({
          'Song': song.title,
          'Duration': formatDuration(song.durationSec),
          'Time': cue.timeDisplay,
          'Dept': cue.dept,
          'Content': cue.content,
          'Section': cue.section || '',
          'Type': cue.type,
          'Priority': cue.priority,
          'Remarks': cue.remarks || ''
        });
      });
    }
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);

  // Set column widths
  const wscols = [
    { wch: 30 }, // Song
    { wch: 12 }, // Duration
    { wch: 10 }, // Time
    { wch: 15 }, // Dept
    { wch: 40 }, // Content
    { wch: 15 }, // Section
    { wch: 10 }, // Type
    { wch: 10 }, // Priority
    { wch: 20 }, // Remarks
  ];
  worksheet['!cols'] = wscols;

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'CueSheet');

  const safeName = show.name.replace(/[^a-z0-9\u4e00-\u9fa5]/gi, '_').substring(0, 30);
  XLSX.writeFile(workbook, `${safeName}_CueList.xlsx`);
};
