import React, { useState } from 'react';
import {
  Archive,
  ArrowDown,
  ArrowUp,
  ArrowUpToLine,
  CheckSquare,
  GripVertical,
  LayoutGrid,
  Pin,
  Square,
  Trash2,
} from 'lucide-react';
import { BrainstormNote, Category, NoteStage, PriorityLevel } from '../types/notes';
import {
  formatOrderIndex,
  formatShortTime,
  FOUNDATION_ROLE_META,
  PRIORITY_META,
  PRIORITY_ORDER,
  SAVE_FORMAT_META,
  STAGE_META,
  UNIT_TYPE_META,
} from '../utils/noteHelpers';

interface OrderedListViewProps {
  notes: BrainstormNote[];
  allNotesCount: number;
  categories: Category[];
  selectedNoteId: string | null;
  onSelectNote: (id: string) => void;
  onUpdateNote: (id: string, patch: Partial<BrainstormNote>) => void;
  onReorderNotes: (draggedId: string, targetId: string) => void;
  onMoveNoteStep: (id: string, direction: 'up' | 'down' | 'top') => void;
  onBatchAction: (
    ids: string[],
    action:
      | { type: 'priority'; priority: PriorityLevel }
      | { type: 'category'; categoryId: string }
      | { type: 'desk'; onDesk: boolean }
      | { type: 'archive'; archived: boolean }
      | { type: 'delete' }
  ) => void;
  onCreateFirst: () => void;
  sortBy: 'manual' | 'priority' | 'updated';
  onChangeSortBy: (sort: 'manual' | 'priority' | 'updated') => void;
}

export const OrderedListView: React.FC<OrderedListViewProps> = ({
  notes,
  allNotesCount,
  categories,
  selectedNoteId,
  onSelectNote,
  onUpdateNote,
  onReorderNotes,
  onMoveNoteStep,
  onBatchAction,
  onCreateFirst,
  sortBy,
  onChangeSortBy,
}) => {
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));
  const visibleIds = notes.map((n) => n.id);
  const selectedInView = checkedIds.filter((id) => visibleIds.includes(id));

  const toggleCheck = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleAllVisible = () => {
    if (selectedInView.length === notes.length) {
      setCheckedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setCheckedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  if (notes.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-12 text-center">
        <p className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
          {allNotesCount === 0 ? 'No brainstorming notes yet' : 'No notes match current filters'}
        </p>
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          {allNotesCount === 0
            ? 'Use the quick capture bar above or create a structured note to begin organizing your daily operations.'
            : 'Adjust your search query, category, or tag filters in the sidebar to reveal hidden notes.'}
        </p>
        {allNotesCount === 0 && (
          <button
            type="button"
            onClick={onCreateFirst}
            className="mt-5 px-4 py-2 rounded-md text-sm font-medium bg-blue-600 text-white hover:bg-blue-700 transition-colors"
          >
            Create First Note
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Sub-toolbar: Ordering Mode & Batch Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleAllVisible}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {selectedInView.length === notes.length && notes.length > 0 ? (
              <CheckSquare className="w-3.5 h-3.5 text-blue-600" />
            ) : (
              <Square className="w-3.5 h-3.5" />
            )}
            <span className="tabular-nums">
              {selectedInView.length > 0
                ? `${selectedInView.length} selected`
                : `${notes.length} notes`}
            </span>
          </button>

          {selectedInView.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pl-2 border-l border-slate-200 dark:border-slate-700">
              <select
                defaultValue=""
                onChange={(e) => {
                  if (!e.target.value) return;
                  onBatchAction(selectedInView, {
                    type: 'priority',
                    priority: e.target.value as PriorityLevel,
                  });
                  e.target.value = '';
                }}
                aria-label="Set batch priority"
                className="px-2 py-1 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
              >
                <option value="">Set Priority...</option>
                {PRIORITY_ORDER.map((p) => (
                  <option key={p} value={p}>
                    {PRIORITY_META[p].label}
                  </option>
                ))}
              </select>

              <select
                defaultValue=""
                onChange={(e) => {
                  if (!e.target.value) return;
                  onBatchAction(selectedInView, {
                    type: 'category',
                    categoryId: e.target.value,
                  });
                  e.target.value = '';
                }}
                aria-label="Set batch category"
                className="px-2 py-1 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
              >
                <option value="">Move Category...</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => {
                  onBatchAction(selectedInView, { type: 'desk', onDesk: true });
                  setCheckedIds([]);
                }}
                className="px-2.5 py-1 rounded-md text-xs font-medium bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300 transition-colors whitespace-nowrap"
              >
                Place on Desk
              </button>

              <button
                type="button"
                onClick={() => {
                  onBatchAction(selectedInView, { type: 'archive', archived: true });
                  setCheckedIds([]);
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <Archive className="w-3.5 h-3.5" />
                <span>Archive</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onBatchAction(selectedInView, { type: 'delete' });
                  setCheckedIds([]);
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-500 dark:text-slate-400 mr-1">Order:</span>
          <div className="inline-flex p-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            {(
              [
                { id: 'manual', label: 'Manual Queue' },
                { id: 'priority', label: 'Priority' },
                { id: 'updated', label: 'Recent' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeSortBy(opt.id)}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                  sortBy === opt.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Ordered List Container */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
        {notes.map((note, idx) => {
          const isSelected = note.id === selectedNoteId;
          const isChecked = checkedIds.includes(note.id);
          const isDragOver = dragOverId === note.id && draggedId !== note.id;
          const prio = PRIORITY_META[note.priority];
          const stage = STAGE_META[note.stage];
          const catName = categoryMap.get(note.categoryId) ?? 'Uncategorized';
          const doneSteps = note.checklist.filter((c) => c.done).length;
          const totalSteps = note.checklist.length;

          return (
            <div
              key={note.id}
              draggable={sortBy === 'manual'}
              onDragStart={(e) => {
                if (sortBy !== 'manual') return;
                setDraggedId(note.id);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', note.id);
              }}
              onDragOver={(e) => {
                if (sortBy !== 'manual' || !draggedId || draggedId === note.id) return;
                e.preventDefault();
                setDragOverId(note.id);
              }}
              onDragLeave={() => {
                if (dragOverId === note.id) setDragOverId(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (sortBy === 'manual' && draggedId && draggedId !== note.id) {
                  onReorderNotes(draggedId, note.id);
                }
                setDraggedId(null);
                setDragOverId(null);
              }}
              onDragEnd={() => {
                setDraggedId(null);
                setDragOverId(null);
              }}
              className={`group flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-3.5 py-3 transition-colors ${
                isSelected
                  ? 'bg-blue-50/70 dark:bg-blue-950/30'
                  : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
              } ${isDragOver ? 'ring-2 ring-inset ring-blue-500' : ''}`}
            >
              {/* Left: Handle + Order Index + Title & Clean Metadata */}
              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                <div className="flex items-center gap-1.5 pt-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleCheck(note.id)}
                    className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-0.5"
                    aria-label={`Select ${note.title}`}
                  >
                    {isChecked ? (
                      <CheckSquare className="w-4 h-4 text-blue-600" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>

                  {sortBy === 'manual' && (
                    <span
                      className="cursor-grab active:cursor-grabbing text-slate-300 dark:text-slate-600 hover:text-slate-500"
                      title="Drag to reorder"
                    >
                      <GripVertical className="w-4 h-4" />
                    </span>
                  )}

                  <span className="font-mono text-xs tabular-nums text-slate-400 dark:text-slate-500 w-6 text-right">
                    {formatOrderIndex(sortBy === 'manual' ? note.order : idx)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectNote(note.id)}
                  className="flex-1 min-w-0 text-left focus:outline-none"
                >
                  <div className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug truncate">
                    {note.title || 'Untitled Note'}
                  </div>

                  {note.body && (
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                      {note.body}
                    </p>
                  )}

                  {/* Unboxed Typographic Metadata (Zero-Pill Discipline) */}
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                    <span className={`font-medium ${prio.textClass}`}>{prio.label}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-700 dark:text-slate-300">{catName}</span>
                    <span aria-hidden="true">·</span>
                    <span className={stage.textClass}>{stage.label}</span>
                    {note.saveFormat && note.saveFormat !== 'general' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{SAVE_FORMAT_META[note.saveFormat]}</span>
                      </>
                    )}
                    {note.unitType && note.unitType !== 'none' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{UNIT_TYPE_META[note.unitType]}</span>
                      </>
                    )}
                    {note.foundationRole && note.foundationRole !== 'none' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{FOUNDATION_ROLE_META[note.foundationRole]}</span>
                      </>
                    )}
                    {note.tags.length > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-500 dark:text-slate-400">
                          {note.tags.map((t) => `#${t}`).join(', ')}
                        </span>
                      </>
                    )}
                    {totalSteps > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {doneSteps}/{totalSteps} steps
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{formatShortTime(note.updatedAt)}</span>
                  </div>
                </button>
              </div>

              {/* Right: Quick Management Actions */}
              <div className="flex items-center gap-1.5 shrink-0 pl-9 sm:pl-0">
                <select
                  value={note.priority}
                  onChange={(e) =>
                    onUpdateNote(note.id, { priority: e.target.value as PriorityLevel })
                  }
                  aria-label="Priority"
                  className="px-2 py-1 text-xs font-medium rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {PRIORITY_ORDER.map((p) => (
                    <option key={p} value={p}>
                      {PRIORITY_META[p].code}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() =>
                    onUpdateNote(note.id, { stage: STAGE_META[note.stage].next as NoteStage })
                  }
                  className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                  title="Advance stage"
                >
                  {stage.label}
                </button>

                <button
                  type="button"
                  onClick={() => onUpdateNote(note.id, { pinnedToday: !note.pinnedToday })}
                  className={`p-1.5 rounded border transition-colors ${
                    note.pinnedToday
                      ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                      : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                  }`}
                  title={note.pinnedToday ? "Remove from Today's Focus" : "Pin to Today's Focus"}
                  aria-label="Toggle Today focus"
                >
                  <Pin className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => onUpdateNote(note.id, { onDesk: !note.onDesk })}
                  className={`p-1.5 rounded border transition-colors ${
                    note.onDesk
                      ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800'
                      : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                  }`}
                  title={note.onDesk ? 'Remove from Desk-Space' : 'Place on Desk-Space'}
                  aria-label="Toggle Desk-Space placement"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>

                {sortBy === 'manual' && (
                  <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded overflow-hidden">
                    <button
                      type="button"
                      onClick={() => onMoveNoteStep(note.id, 'top')}
                      className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      title="Move to top of queue"
                      aria-label="Move to top"
                    >
                      <ArrowUpToLine className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveNoteStep(note.id, 'up')}
                      className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border-l border-slate-200 dark:border-slate-700 transition-colors"
                      title="Move up"
                      aria-label="Move up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveNoteStep(note.id, 'down')}
                      className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border-l border-slate-200 dark:border-slate-700 transition-colors"
                      title="Move down"
                      aria-label="Move down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
