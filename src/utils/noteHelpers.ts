import {
  BrainstormNote,
  Category,
  DeskZone,
  FoundationRole,
  ListingUnitType,
  NoteStage,
  PriorityLevel,
  SaveFormat,
  WorkbenchState,
} from '../types/notes';

export const SAVE_FORMAT_META: Record<SaveFormat, string> = {
  general: 'General Note',
  'word-definition': 'Word + Definition',
  word: 'Word Only',
  definition: 'Definition Only',
};

export const UNIT_TYPE_META: Record<ListingUnitType, string> = {
  none: 'Unassigned Unit',
  'single-word': 'Single-word unit',
  'double-word': 'Double-word unit',
  'triple-word': 'Triple-word unit',
  'quadruple-word': 'Quadruple-word unit',
};

export const FOUNDATION_ROLE_META: Record<FoundationRole, string> = {
  none: 'Unassigned Role',
  perimeter: 'Foundation-Point',
  branch: 'Foundation-Branch',
  anchor: 'Foundation-Anchor',
  seed: 'Workable-Seed',
};

export const PRIORITY_META: Record<
  PriorityLevel,
  {
    code: string;
    label: string;
    shortLabel: string;
    rank: number;
    textClass: string;
    accentBgClass: string;
  }
> = {
  p1: {
    code: 'P1',
    label: 'P1 Urgent',
    shortLabel: 'Urgent',
    rank: 1,
    textClass: 'text-red-700 dark:text-red-400',
    accentBgClass: 'bg-red-600',
  },
  p2: {
    code: 'P2',
    label: 'P2 High',
    shortLabel: 'High',
    rank: 2,
    textClass: 'text-amber-700 dark:text-amber-400',
    accentBgClass: 'bg-amber-600',
  },
  p3: {
    code: 'P3',
    label: 'P3 Normal',
    shortLabel: 'Normal',
    rank: 3,
    textClass: 'text-blue-700 dark:text-blue-400',
    accentBgClass: 'bg-blue-600',
  },
  p4: {
    code: 'P4',
    label: 'P4 Backlog',
    shortLabel: 'Backlog',
    rank: 4,
    textClass: 'text-slate-600 dark:text-slate-400',
    accentBgClass: 'bg-slate-500',
  },
};

export const STAGE_META: Record<
  NoteStage,
  {
    label: string;
    next: NoteStage;
    textClass: string;
  }
> = {
  raw: {
    label: 'Raw Thought',
    next: 'shaping',
    textClass: 'text-slate-600 dark:text-slate-400',
  },
  shaping: {
    label: 'Shaping',
    next: 'actionable',
    textClass: 'text-blue-700 dark:text-blue-400',
  },
  actionable: {
    label: 'Actionable',
    next: 'done',
    textClass: 'text-amber-700 dark:text-amber-400',
  },
  done: {
    label: 'Done',
    next: 'raw',
    textClass: 'text-emerald-700 dark:text-emerald-400',
  },
};

export const PRIORITY_ORDER: PriorityLevel[] = ['p1', 'p2', 'p3', 'p4'];
export const STAGE_ORDER: NoteStage[] = ['raw', 'shaping', 'actionable', 'done'];

export function createId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function normalizeTag(raw: string): string {
  return raw
    .trim()
    .replace(/^#+/, '')
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function parseTagsInput(input: string): string[] {
  const parts = input
    .split(/[,\s]+/)
    .map(normalizeTag)
    .filter(Boolean);
  return Array.from(new Set(parts));
}

export function formatShortTime(iso: string): string {
  try {
    const date = new Date(iso);
    return date.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function formatOrderIndex(index: number): string {
  return String(index + 1).padStart(2, '0');
}

export function resequenceOrders(notes: BrainstormNote[]): BrainstormNote[] {
  const sorted = [...notes].sort((a, b) => a.order - b.order);
  return sorted.map((note, idx) => ({ ...note, order: idx }));
}

export function computeGridArrangement(
  deskNotes: BrainstormNote[],
  mode: 'grid' | 'priority' | 'category',
  categories: Category[]
): Map<string, { x: number; y: number }> {
  const result = new Map<string, { x: number; y: number }>();
  const cardWidth = 280;
  const gapX = 24;
  const gapY = 24;
  const startX = 28;
  const startY = 28;

  if (mode === 'grid') {
    const cols = 3;
    const sorted = [...deskNotes].sort((a, b) => a.order - b.order);
    sorted.forEach((note, index) => {
      const col = index % cols;
      const row = Math.floor(index / cols);
      result.set(note.id, {
        x: startX + col * (cardWidth + gapX),
        y: startY + row * 210,
      });
    });
    return result;
  }

  if (mode === 'priority') {
    PRIORITY_ORDER.forEach((prio, colIdx) => {
      const group = deskNotes
        .filter((n) => n.priority === prio)
        .sort((a, b) => a.order - b.order);
      group.forEach((note, rowIdx) => {
        result.set(note.id, {
          x: startX + colIdx * (cardWidth + gapX),
          y: startY + rowIdx * 200,
        });
      });
    });
    return result;
  }

  // Cluster by category
  const activeCatIds = categories
    .map((c) => c.id)
    .filter((id) => deskNotes.some((n) => n.categoryId === id));
  const extraCatIds = Array.from(
    new Set(deskNotes.map((n) => n.categoryId).filter((id) => !activeCatIds.includes(id)))
  );
  const allCats = [...activeCatIds, ...extraCatIds];

  allCats.forEach((catId, colIdx) => {
    const group = deskNotes
      .filter((n) => n.categoryId === catId)
      .sort((a, b) => a.order - b.order);
    group.forEach((note, rowIdx) => {
      result.set(note.id, {
        x: startX + colIdx * (cardWidth + gapX),
        y: startY + rowIdx * (190 + gapY),
      });
    });
  });

  return result;
}

/**
 * Computes ordered queue indices from spatial desk positions:
 * groups pieces into horizontal visual bands (~140px tolerance) from top to bottom,
 * then left to right within each band.
 */
export function sortNotesByDeskSpatialOrder(deskNotes: BrainstormNote[]): BrainstormNote[] {
  const rowBandHeight = 140;
  return [...deskNotes].sort((a, b) => {
    const bandA = Math.round(a.deskPos.y / rowBandHeight);
    const bandB = Math.round(b.deskPos.y / rowBandHeight);
    if (bandA !== bandB) return bandA - bandB;
    return a.deskPos.x - b.deskPos.x;
  });
}

export function isValidWorkbenchState(data: unknown): data is WorkbenchState {
  if (!data || typeof data !== 'object') return false;
  const candidate = data as Partial<WorkbenchState>;
  return (
    Array.isArray(candidate.notes) &&
    Array.isArray(candidate.categories) &&
    Array.isArray(candidate.deskZones)
  );
}

export function getNextDeskSpawnPosition(existingDeskNotes: BrainstormNote[]): {
  x: number;
  y: number;
} {
  const count = existingDeskNotes.length;
  const col = count % 3;
  const row = Math.floor(count / 3);
  return {
    x: 32 + col * 304,
    y: 32 + row * 210,
  };
}

export function defaultZones(): DeskZone[] {
  return [];
}
