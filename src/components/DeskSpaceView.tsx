import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDownUp,
  CheckSquare,
  ExternalLink,
  Grid,
  GripHorizontal,
  Layers,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Plus,
  Square,
  SquarePlus,
  Trash2,
  X,
} from 'lucide-react';
import {
  BrainstormNote,
  Category,
  DeskZone,
  PieceSizeMode,
} from '../types/notes';
import {
  formatOrderIndex,
  PRIORITY_META,
  STAGE_META,
} from '../utils/noteHelpers';

interface DeskSpaceViewProps {
  deskNotes: BrainstormNote[];
  offDeskNotes: BrainstormNote[];
  categories: Category[];
  deskZones: DeskZone[];
  selectedNoteId: string | null;
  onSelectNote: (id: string) => void;
  onUpdateNote: (id: string, patch: Partial<BrainstormNote>) => void;
  onAutoArrange: (mode: 'grid' | 'priority' | 'category') => void;
  onSyncOrderFromDesk: () => void;
  onAddZone: () => void;
  onUpdateZone: (id: string, patch: Partial<DeskZone>) => void;
  onDeleteZone: (id: string) => void;
  onPullToDesk: (id: string) => void;
}

type DragState =
  | {
      kind: 'note';
      id: string;
      startClientX: number;
      startClientY: number;
      origX: number;
      origY: number;
    }
  | {
      kind: 'zone';
      id: string;
      startClientX: number;
      startClientY: number;
      origX: number;
      origY: number;
    }
  | {
      kind: 'zone-resize';
      id: string;
      startClientX: number;
      startClientY: number;
      origW: number;
      origH: number;
    };

const NEXT_SIZE: Record<PieceSizeMode, PieceSizeMode> = {
  compact: 'standard',
  standard: 'expanded',
  expanded: 'compact',
};

const SIZE_DIMENSIONS: Record<PieceSizeMode, { width: number }> = {
  compact: { width: 252 },
  standard: { width: 284 },
  expanded: { width: 320 },
};

export const DeskSpaceView: React.FC<DeskSpaceViewProps> = ({
  deskNotes,
  offDeskNotes,
  categories,
  deskZones,
  selectedNoteId,
  onSelectNote,
  onUpdateNote,
  onAutoArrange,
  onSyncOrderFromDesk,
  onAddZone,
  onUpdateZone,
  onDeleteZone,
  onPullToDesk,
}) => {
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [trayOpen, setTrayOpen] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [editingZoneId, setEditingZoneId] = useState<string | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  const snap = (val: number) => (snapToGrid ? Math.round(val / 16) * 16 : Math.round(val));

  useEffect(() => {
    if (!dragState) return;

    const handlePointerMove = (e: PointerEvent) => {
      const dx = e.clientX - dragState.startClientX;
      const dy = e.clientY - dragState.startClientY;

      if (dragState.kind === 'note') {
        const nextX = Math.max(12, snap(dragState.origX + dx));
        const nextY = Math.max(12, snap(dragState.origY + dy));
        const currentNote = deskNotes.find((n) => n.id === dragState.id);
        if (currentNote) {
          onUpdateNote(dragState.id, {
            deskPos: { ...currentNote.deskPos, x: nextX, y: nextY },
          });
        }
      } else if (dragState.kind === 'zone') {
        const nextX = Math.max(12, snap(dragState.origX + dx));
        const nextY = Math.max(12, snap(dragState.origY + dy));
        onUpdateZone(dragState.id, { x: nextX, y: nextY });
      } else if (dragState.kind === 'zone-resize') {
        const nextW = Math.max(240, snap(dragState.origW + dx));
        const nextH = Math.max(160, snap(dragState.origH + dy));
        onUpdateZone(dragState.id, { width: nextW, height: nextH });
      }
    };

    const handlePointerUp = () => {
      setDragState(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  });

  const maxPieceX = deskNotes.reduce(
    (acc, n) => Math.max(acc, n.deskPos.x + SIZE_DIMENSIONS[n.deskPos.size].width + 64),
    1020
  );
  const maxPieceY = deskNotes.reduce(
    (acc, n) => Math.max(acc, n.deskPos.y + 320),
    660
  );
  const maxZoneX = deskZones.reduce((acc, z) => Math.max(acc, z.x + z.width + 64), 1020);
  const maxZoneY = deskZones.reduce((acc, z) => Math.max(acc, z.y + z.height + 64), 660);

  const canvasWidth = Math.max(maxPieceX, maxZoneX);
  const canvasHeight = Math.max(maxPieceY, maxZoneY);

  const handleSyncClick = () => {
    onSyncOrderFromDesk();
    setSyncNotice(`Synced ${deskNotes.length} desk pieces into queue order.`);
    setTimeout(() => setSyncNotice(null), 2600);
  };

  const toggleChecklistItemOnDesk = (note: BrainstormNote, itemId: string) => {
    const nextChecklist = note.checklist.map((c) =>
      c.id === itemId ? { ...c, done: !c.done } : c
    );
    onUpdateNote(note.id, { checklist: nextChecklist });
  };

  return (
    <div className="space-y-3">
      {/* Desk-Space Workbench Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onAutoArrange('grid')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors whitespace-nowrap"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Auto-Grid</span>
          </button>

          <button
            type="button"
            onClick={() => onAutoArrange('priority')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Cluster by Priority</span>
          </button>

          <button
            type="button"
            onClick={() => onAutoArrange('category')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Cluster by Category</span>
          </button>

          <button
            type="button"
            onClick={handleSyncClick}
            disabled={deskNotes.length === 0}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200 transition-colors whitespace-nowrap"
            title="Update ordered list indices to match top-to-bottom, left-to-right desk placement"
          >
            <ArrowDownUp className="w-3.5 h-3.5" />
            <span>Sync Order from Desk</span>
          </button>

          {syncNotice && (
            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 pl-2">
              {syncNotice}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 relative">
          <button
            type="button"
            onClick={() => setSnapToGrid((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
              snapToGrid
                ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800'
                : 'text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
            <span>Snap Grid</span>
          </button>

          <button
            type="button"
            onClick={onAddZone}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <SquarePlus className="w-3.5 h-3.5" />
            <span>Add Zone</span>
          </button>

          <button
            type="button"
            onClick={() => setTrayOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="tabular-nums">Queue Tray ({offDeskNotes.length})</span>
          </button>

          {trayOpen && (
            <div className="absolute right-0 top-10 z-30 w-80 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg p-3">
              <div className="flex items-center justify-between mb-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                <span className="font-display text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Off-Desk Queue Notes
                </span>
                <button
                  type="button"
                  onClick={() => setTrayOpen(false)}
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  aria-label="Close queue tray"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              {offDeskNotes.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                  All active notes are currently placed on your desk-space.
                </p>
              ) : (
                <div className="max-h-64 overflow-y-auto space-y-1.5">
                  {offDeskNotes.map((note) => (
                    <div
                      key={note.id}
                      className="flex items-center justify-between gap-2 p-2 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/70 border border-slate-100 dark:border-slate-800"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                          {note.title || 'Untitled Note'}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {PRIORITY_META[note.priority].code} ·{' '}
                          {categoryMap.get(note.categoryId) ?? 'Uncategorized'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onPullToDesk(note.id)}
                        className="px-2 py-1 rounded text-xs font-medium bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
                      >
                        Place
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Interactive Dot-Grid Spatial Canvas */}
      <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-auto max-h-[72vh] desk-dot-grid">
        <div
          ref={canvasRef}
          className="relative select-none"
          style={{ width: `${canvasWidth}px`, height: `${canvasHeight}px` }}
        >
          {/* Spatial Zones */}
          {deskZones.map((zone) => (
            <div
              key={zone.id}
              style={{
                left: `${zone.x}px`,
                top: `${zone.y}px`,
                width: `${zone.width}px`,
                height: `${zone.height}px`,
              }}
              className="absolute rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-white/45 dark:bg-slate-900/35"
            >
              {/* Zone Drag Bar */}
              <div
                onPointerDown={(e) => {
                  if ((e.target as HTMLElement).closest('button, input')) return;
                  e.preventDefault();
                  setDragState({
                    kind: 'zone',
                    id: zone.id,
                    startClientX: e.clientX,
                    startClientY: e.clientY,
                    origX: zone.x,
                    origY: zone.y,
                  });
                }}
                className="px-3 py-2 flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing touch-none border-b border-dashed border-slate-200 dark:border-slate-800"
              >
                {editingZoneId === zone.id ? (
                  <input
                    type="text"
                    value={zone.label}
                    autoFocus
                    onChange={(e) => onUpdateZone(zone.id, { label: e.target.value })}
                    onBlur={() => setEditingZoneId(null)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === 'Escape') {
                        setEditingZoneId(null);
                      }
                    }}
                    className="px-1.5 py-0.5 text-xs font-display font-semibold bg-white dark:bg-slate-950 border border-blue-500 rounded text-slate-900 dark:text-slate-100 focus:outline-none"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditingZoneId(zone.id)}
                    className="text-xs font-display font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 text-left truncate"
                    title="Click to rename zone"
                  >
                    {zone.label}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onDeleteZone(zone.id)}
                  className="p-1 rounded text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                  title="Remove zone"
                  aria-label={`Remove ${zone.label}`}
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>

              {/* Zone Corner Resize Handle */}
              <div
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  setDragState({
                    kind: 'zone-resize',
                    id: zone.id,
                    startClientX: e.clientX,
                    startClientY: e.clientY,
                    origW: zone.width,
                    origH: zone.height,
                  });
                }}
                className="absolute right-1 bottom-1 w-6 h-6 cursor-nwse-resize touch-none flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                title="Drag to resize zone"
              >
                <span className="w-2 h-2 border-r-2 border-b-2 border-current" />
              </div>
            </div>
          ))}

          {/* Empty State on Desk-Space */}
          {deskNotes.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center p-8 pointer-events-none">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-8 text-center max-w-md pointer-events-auto">
                <p className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Desk-Space is clear
                </p>
                <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                  Place notes onto your piece-workable desk-space using the Queue Tray button above or the Desk toggle on any note row.
                </p>
              </div>
            </div>
          )}

          {/* Work-Pieces (Movable Note Cards) */}
          {deskNotes.map((note) => {
            const isSelected = note.id === selectedNoteId;
            const isDragging = dragState?.kind === 'note' && dragState.id === note.id;
            const prio = PRIORITY_META[note.priority];
            const stage = STAGE_META[note.stage];
            const catName = categoryMap.get(note.categoryId) ?? 'Uncategorized';
            const sizeMode = note.deskPos.size ?? 'standard';
            const width = SIZE_DIMENSIONS[sizeMode].width;
            const doneSteps = note.checklist.filter((c) => c.done).length;
            const totalSteps = note.checklist.length;

            return (
              <div
                key={note.id}
                style={{
                  left: `${note.deskPos.x}px`,
                  top: `${note.deskPos.y}px`,
                  width: `${width}px`,
                }}
                onPointerDown={(e) => {
                  if ((e.target as HTMLElement).closest('button, input, textarea, select')) {
                    return;
                  }
                  e.preventDefault();
                  setDragState({
                    kind: 'note',
                    id: note.id,
                    startClientX: e.clientX,
                    startClientY: e.clientY,
                    origX: note.deskPos.x,
                    origY: note.deskPos.y,
                  });
                }}
                className={`absolute rounded-lg border bg-white dark:bg-slate-900 transition-shadow touch-none ${
                  isDragging
                    ? 'z-30 shadow-lg border-blue-600 cursor-grabbing'
                    : isSelected
                    ? 'z-20 border-blue-600 ring-1 ring-blue-600 shadow-sm cursor-grab'
                    : 'z-10 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 shadow-xs cursor-grab'
                }`}
              >
                {/* Piece Top Handle & Quick Controls */}
                <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <GripHorizontal className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="font-mono text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
                      #{formatOrderIndex(note.order)}
                    </span>
                    <span className={`text-[11px] font-semibold ${prio.textClass} truncate`}>
                      {prio.code}
                    </span>
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateNote(note.id, {
                          deskPos: { ...note.deskPos, size: NEXT_SIZE[sizeMode] },
                        })
                      }
                      className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      title={`Piece size: ${sizeMode} (click to cycle)`}
                      aria-label="Cycle piece size"
                    >
                      {sizeMode === 'expanded' ? (
                        <Minimize2 className="w-3 h-3" />
                      ) : (
                        <Maximize2 className="w-3 h-3" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectNote(note.id)}
                      className="p-1 rounded text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                      title="Open in Notes Editor"
                      aria-label="Open in Notes Editor"
                    >
                      <ExternalLink className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateNote(note.id, { onDesk: false })}
                      className="p-1 rounded text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                      title="Return to Queue (remove from desk)"
                      aria-label="Remove from desk"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Piece Content */}
                <div className="p-3 space-y-2">
                  <button
                    type="button"
                    onClick={() => onSelectNote(note.id)}
                    className="w-full text-left font-display text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                  >
                    {note.title || 'Untitled Note'}
                  </button>

                  {sizeMode !== 'compact' && note.body && (
                    <p
                      className={`text-xs text-slate-600 dark:text-slate-300 leading-relaxed ${
                        sizeMode === 'standard' ? 'line-clamp-3' : 'whitespace-pre-wrap'
                      }`}
                    >
                      {note.body}
                    </p>
                  )}

                  {/* Interactive Checklist directly on Expanded Desk Pieces */}
                  {sizeMode === 'expanded' && note.checklist.length > 0 && (
                    <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800 space-y-1">
                      {note.checklist.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => toggleChecklistItemOnDesk(note, item.id)}
                          className="w-full flex items-start gap-2 text-left text-xs py-0.5 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white"
                        >
                          {item.done ? (
                            <CheckSquare className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <Square className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                          )}
                          <span className={item.done ? 'line-through text-slate-400' : ''}>
                            {item.text}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Unboxed Typographic Metadata */}
                  <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                    <span className="text-slate-700 dark:text-slate-300 font-medium">
                      {catName}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className={stage.textClass}>{stage.label}</span>
                    {note.tags.length > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="truncate max-w-[140px]">
                          {note.tags.map((t) => `#${t}`).join(', ')}
                        </span>
                      </>
                    )}
                    {totalSteps > 0 && sizeMode !== 'expanded' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {doneSteps}/{totalSteps}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
