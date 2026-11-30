import React, { useState } from 'react';
import { LayoutGrid, Pin, Plus } from 'lucide-react';
import {
  BrainstormNote,
  Category,
  LaneGrouping,
  NoteStage,
  PriorityLevel,
} from '../types/notes';
import {
  formatOrderIndex,
  PRIORITY_META,
  PRIORITY_ORDER,
  STAGE_META,
  STAGE_ORDER,
} from '../utils/noteHelpers';

interface PriorityLanesViewProps {
  notes: BrainstormNote[];
  categories: Category[];
  selectedNoteId: string | null;
  laneGrouping: LaneGrouping;
  onChangeLaneGrouping: (mode: LaneGrouping) => void;
  onSelectNote: (id: string) => void;
  onUpdateNote: (id: string, patch: Partial<BrainstormNote>) => void;
  onReorderNotes: (draggedId: string, targetId: string) => void;
  onQuickAddInLane: (laneKey: string) => void;
}

export const PriorityLanesView: React.FC<PriorityLanesViewProps> = ({
  notes,
  categories,
  selectedNoteId,
  laneGrouping,
  onChangeLaneGrouping,
  onSelectNote,
  onUpdateNote,
  onReorderNotes,
  onQuickAddInLane,
}) => {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [activeDropLane, setActiveDropLane] = useState<string | null>(null);

  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  const lanes =
    laneGrouping === 'priority'
      ? PRIORITY_ORDER.map((p) => ({
          key: p,
          title: PRIORITY_META[p].label,
          textClass: PRIORITY_META[p].textClass,
          items: notes
            .filter((n) => n.priority === p)
            .sort((a, b) => a.order - b.order),
        }))
      : STAGE_ORDER.map((s) => ({
          key: s,
          title: STAGE_META[s].label,
          textClass: STAGE_META[s].textClass,
          items: notes
            .filter((n) => n.stage === s)
            .sort((a, b) => a.order - b.order),
        }));

  const handleDropOnLane = (laneKey: string) => {
    if (!draggedId) return;
    if (laneGrouping === 'priority') {
      onUpdateNote(draggedId, { priority: laneKey as PriorityLevel });
    } else {
      onUpdateNote(draggedId, { stage: laneKey as NoteStage });
    }
    setDraggedId(null);
    setActiveDropLane(null);
  };

  return (
    <div className="space-y-3">
      {/* Grouping Toggle */}
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Drag note pieces across lanes to reprioritize or advance readiness.
        </p>
        <div className="inline-flex p-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
          <button
            type="button"
            onClick={() => onChangeLaneGrouping('priority')}
            className={`px-3 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
              laneGrouping === 'priority'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            By Priority
          </button>
          <button
            type="button"
            onClick={() => onChangeLaneGrouping('stage')}
            className={`px-3 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
              laneGrouping === 'stage'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            By Stage
          </button>
        </div>
      </div>

      {/* 4-Column Board */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
        {lanes.map((lane) => {
          const isDropTarget = activeDropLane === lane.key;
          return (
            <div
              key={lane.key}
              onDragOver={(e) => {
                e.preventDefault();
                setActiveDropLane(lane.key);
              }}
              onDragLeave={() => {
                if (activeDropLane === lane.key) setActiveDropLane(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                handleDropOnLane(lane.key);
              }}
              className={`rounded-lg border transition-colors min-h-[360px] flex flex-col ${
                isDropTarget
                  ? 'border-blue-500 bg-blue-50/40 dark:bg-blue-950/20'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-100/60 dark:bg-slate-900/50'
              }`}
            >
              {/* Lane Header */}
              <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={`font-display text-xs font-semibold ${lane.textClass}`}>
                    {lane.title}
                  </span>
                  <span className="font-mono text-xs tabular-nums text-slate-400 dark:text-slate-500">
                    {lane.items.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onQuickAddInLane(lane.key)}
                  className="p-1 rounded text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-white dark:hover:bg-slate-800 transition-colors"
                  title={`New note in ${lane.title}`}
                  aria-label={`Add note to ${lane.title}`}
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Lane Cards */}
              <div className="p-2.5 space-y-2.5 flex-1">
                {lane.items.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-400 dark:text-slate-500">
                    Drop notes here
                  </div>
                ) : (
                  lane.items.map((note) => {
                    const isSelected = note.id === selectedNoteId;
                    const catName = categoryMap.get(note.categoryId) ?? 'Uncategorized';
                    const doneSteps = note.checklist.filter((c) => c.done).length;
                    const totalSteps = note.checklist.length;

                    return (
                      <div
                        key={note.id}
                        draggable
                        onDragStart={(e) => {
                          setDraggedId(note.id);
                          e.dataTransfer.effectAllowed = 'move';
                          e.dataTransfer.setData('text/plain', note.id);
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                        }}
                        onDrop={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          if (draggedId && draggedId !== note.id) {
                            if (laneGrouping === 'priority') {
                              onUpdateNote(draggedId, {
                                priority: lane.key as PriorityLevel,
                              });
                            } else {
                              onUpdateNote(draggedId, { stage: lane.key as NoteStage });
                            }
                            onReorderNotes(draggedId, note.id);
                          }
                          setDraggedId(null);
                          setActiveDropLane(null);
                        }}
                        onDragEnd={() => {
                          setDraggedId(null);
                          setActiveDropLane(null);
                        }}
                        onClick={() => onSelectNote(note.id)}
                        className={`cursor-pointer rounded-md border p-3 bg-white dark:bg-slate-900 transition-colors ${
                          isSelected
                            ? 'border-blue-600 ring-1 ring-blue-600'
                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="font-mono text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
                            #{formatOrderIndex(note.order)}
                          </span>
                          <div
                            className="flex items-center gap-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateNote(note.id, { pinnedToday: !note.pinnedToday })
                              }
                              className={`p-1 rounded transition-colors ${
                                note.pinnedToday
                                  ? 'text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-slate-800'
                                  : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                              }`}
                              title="Pin Today"
                              aria-label="Pin Today"
                            >
                              <Pin className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onUpdateNote(note.id, { onDesk: !note.onDesk })}
                              className={`p-1 rounded transition-colors ${
                                note.onDesk
                                  ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60'
                                  : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                              }`}
                              title={note.onDesk ? 'On Desk-Space' : 'Add to Desk-Space'}
                              aria-label="Toggle Desk-Space"
                            >
                              <LayoutGrid className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        <div className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                          {note.title || 'Untitled Note'}
                        </div>

                        {note.body && (
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                            {note.body}
                          </p>
                        )}

                        <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                          <span className="text-slate-700 dark:text-slate-300">{catName}</span>
                          {laneGrouping === 'stage' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className={PRIORITY_META[note.priority].textClass}>
                                {PRIORITY_META[note.priority].code}
                              </span>
                            </>
                          )}
                          {laneGrouping === 'priority' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className={STAGE_META[note.stage].textClass}>
                                {STAGE_META[note.stage].label}
                              </span>
                            </>
                          )}
                          {totalSteps > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                {doneSteps}/{totalSteps}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
