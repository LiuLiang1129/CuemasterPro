
export enum CueType {
  Standby = 'standby',
  Go = 'go',
  Note = 'note',
}

export enum CuePriority {
  Critical = 'critical',
  Warn = 'warn',
  Info = 'info',
}

export enum ShowStatus {
  Draft = 'Draft',
  Rehearsal = 'Rehearsal',
  Locked = 'Locked',
}

export const SHOW_STATUS_LABELS: Record<ShowStatus, string> = {
  [ShowStatus.Draft]: '草稿',
  [ShowStatus.Rehearsal]: '彩排',
  [ShowStatus.Locked]: '定案',
};

export interface Cue {
  id: string;
  songId: string;
  timeSec: number; // The absolute second in the song
  timeDisplay: string; // "01:12"
  dept: string; // "Lighting", "Sound", "Video", etc.
  content: string;
  type: CueType;
  priority: CuePriority;
  section?: string; // "Chorus", "Verse"
  assignee?: string;
  remarks?: string;
}

export interface Song {
  id: string;
  showId: string;
  title: string;
  order: number;
  durationSec?: number;
  status: ShowStatus;
  lastUpdated: string;
  remarks?: string;
  transitionType: 'auto' | 'manual';
}

export interface Show {
  id: string;
  name: string;
  date: string;
  status: ShowStatus;
  lastUpdated: string;
}

// Data structure for the runtime dashboard (grouped by time)
export interface TimeEvent {
  timeSec: number;
  timeDisplay: string;
  cues: Cue[];
}
