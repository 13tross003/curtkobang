export type PriorityLevel = 'p1' | 'p2' | 'p3' | 'p4';

export type NoteStage = 'raw' | 'shaping' | 'actionable' | 'done';

export type ViewMode = 'ordered' | 'lanes' | 'desk' | 'wordstats';

export type LaneGrouping = 'priority' | 'stage';

export type SidebarScope = 'all' | 'today' | 'desk' | 'archive';

export type PieceSizeMode = 'compact' | 'standard' | 'expanded';

export type SaveFormat = 'general' | 'word-definition' | 'word' | 'definition';

export type ListingUnitType =
  | 'none'
  | 'single-word'
  | 'double-word'
  | 'triple-word'
  | 'quadruple-word';

export type FoundationRole =
  | 'none'
  | 'perimeter'
  | 'branch'
  | 'anchor'
  | 'seed';

export type RecognitionLevel =
  | 'Well-Known'
  | 'Commonly Known'
  | 'Historically Known';

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface DeskPosition {
  x: number;
  y: number;
  size: PieceSizeMode;
}

export interface BrainstormNote {
  id: string;
  title: string;
  body: string;
  categoryId: string;
  tags: string[];
  priority: PriorityLevel;
  stage: NoteStage;
  order: number;
  pinnedToday: boolean;
  onDesk: boolean;
  deskPos: DeskPosition;
  checklist: ChecklistItem[];
  saveFormat?: SaveFormat;
  unitType?: ListingUnitType;
  foundationRole?: FoundationRole;
  wordTarget?: string;
  createdAt: string;
  updatedAt: string;
  archived: boolean;
}

export interface Category {
  id: string;
  name: string;
  description: string;
}

export interface DeskZone {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface NoteTemplate {
  id: string;
  name: string;
  title: string;
  body: string;
  tags: string[];
  categoryId?: string;
  priority?: PriorityLevel;
  saveFormat?: SaveFormat;
  unitType?: ListingUnitType;
  foundationRole?: FoundationRole;
}

export interface WorkbenchState {
  notes: BrainstormNote[];
  categories: Category[];
  deskZones: DeskZone[];
  templates?: NoteTemplate[];
}
