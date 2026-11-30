import React, { useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  CheckSquare,
  Copy,
  FileText,
  LayoutGrid,
  Pin,
  Plus,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import {
  BrainstormNote,
  Category,
  FoundationRole,
  ListingUnitType,
  NoteStage,
  NoteTemplate,
  PriorityLevel,
  SaveFormat,
} from '../types/notes';
import {
  createId,
  formatOrderIndex,
  formatShortTime,
  normalizeTag,
  PRIORITY_META,
  PRIORITY_ORDER,
  STAGE_META,
  STAGE_ORDER,
} from '../utils/noteHelpers';
import { DOMAIN_ANCHOR_NODES } from '../utils/wordAnalyzer';

interface NoteInspectorProps {
  note: BrainstormNote;
  categories: Category[];
  templates: NoteTemplate[];
  existingTags: string[];
  onUpdate: (id: string, patch: Partial<BrainstormNote>) => void;
  onMoveStep: (id: string, direction: 'up' | 'down' | 'top') => void;
  onDuplicate: (id: string) => void;
  onSaveAsTemplate: (note: BrainstormNote) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export const NoteInspector: React.FC<NoteInspectorProps> = ({
  note,
  categories,
  templates,
  existingTags,
  onUpdate,
  onMoveStep,
  onDuplicate,
  onSaveAsTemplate,
  onDelete,
  onClose,
}) => {
  const [tagInput, setTagInput] = useState('');
  const [newStepText, setNewStepText] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [savedTplFeedback, setSavedTplFeedback] = useState(false);
  const [showAnchorPicker, setShowAnchorPicker] = useState(false);

  const handleAddTag = (raw: string) => {
    const clean = normalizeTag(raw);
    if (!clean || note.tags.includes(clean)) {
      setTagInput('');
      return;
    }
    onUpdate(note.id, { tags: [...note.tags, clean] });
    setTagInput('');
  };

  const handleRemoveTag = (tagToRemove: string) => {
    onUpdate(note.id, { tags: note.tags.filter((t) => t !== tagToRemove) });
  };

  const handleAddChecklistStep = (e: React.FormEvent) => {
    e.preventDefault();
    const text = newStepText.trim();
    if (!text) return;
    onUpdate(note.id, {
      checklist: [...note.checklist, { id: createId('chk'), text, done: false }],
    });
    setNewStepText('');
  };

  const toggleChecklistItem = (itemId: string) => {
    onUpdate(note.id, {
      checklist: note.checklist.map((item) =>
        item.id === itemId ? { ...item, done: !item.done } : item
      ),
    });
  };

  const updateChecklistText = (itemId: string, text: string) => {
    onUpdate(note.id, {
      checklist: note.checklist.map((item) =>
        item.id === itemId ? { ...item, text } : item
      ),
    });
  };

  const removeChecklistItem = (itemId: string) => {
    onUpdate(note.id, {
      checklist: note.checklist.filter((item) => item.id !== itemId),
    });
  };

  const suggestedTags = existingTags
    .filter((t) => !note.tags.includes(t))
    .slice(0, 6);

  const doneSteps = note.checklist.filter((c) => c.done).length;

  return (
    <aside className="fixed inset-y-0 right-0 z-40 w-full sm:w-[420px] xl:w-[460px] lg:static lg:z-auto shrink-0 bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex flex-col h-full">
      {/* Inspector Header */}
      <div className="h-14 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-mono text-xs tabular-nums text-slate-400 dark:text-slate-500">
            #{formatOrderIndex(note.order)}
          </span>
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300 truncate">
            Notes Area
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onMoveStep(note.id, 'up')}
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Move up in queue"
            aria-label="Move note up"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onMoveStep(note.id, 'down')}
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Move down in queue"
            aria-label="Move note down"
          >
            <ArrowDown className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onUpdate(note.id, { pinnedToday: !note.pinnedToday })}
            className={`p-1.5 rounded-md transition-colors ${
              note.pinnedToday
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
            title="Pin to Today's Focus"
            aria-label="Pin to Today's Focus"
          >
            <Pin className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onUpdate(note.id, { onDesk: !note.onDesk })}
            className={`p-1.5 rounded-md transition-colors ${
              note.onDesk
                ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
            title={note.onDesk ? 'On Desk-Space' : 'Place on Desk-Space'}
            aria-label="Toggle Desk-Space"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 ml-1"
            aria-label="Close inspector"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Editor Body */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {/* Title */}
        <div>
          <label htmlFor="note-title-input" className="sr-only">
            Note title
          </label>
          <textarea
            id="note-title-input"
            value={note.title}
            rows={2}
            onChange={(e) => onUpdate(note.id, { title: e.target.value })}
            placeholder="Thought or operational objective..."
            className="w-full resize-none font-display text-lg font-bold text-slate-900 dark:text-slate-100 bg-transparent border-0 p-0 focus:outline-none focus:ring-0 leading-snug"
          />
          <div className="mt-1 flex items-center justify-between gap-2">
            <div className="text-xs text-slate-400 dark:text-slate-500 tabular-nums">
              Created {formatShortTime(note.createdAt)} · Updated {formatShortTime(note.updatedAt)}
            </div>
            {templates.length > 0 && (
              <div className="flex items-center gap-1 shrink-0">
                <FileText className="w-3 h-3 text-slate-400" />
                <select
                  defaultValue=""
                  onChange={(e) => {
                    const tpl = templates.find((t) => t.id === e.target.value);
                    if (tpl) {
                      const mergedTags = Array.from(new Set([...note.tags, ...tpl.tags]));
                      onUpdate(note.id, {
                        title:
                          !note.title || note.title === 'Untitled operational thought'
                            ? tpl.title
                            : note.title,
                        body: note.body
                          ? `${note.body}\n\n${tpl.body}`.trim()
                          : tpl.body,
                        tags: mergedTags,
                        ...(tpl.categoryId ? { categoryId: tpl.categoryId } : {}),
                        ...(tpl.priority ? { priority: tpl.priority } : {}),
                      });
                    }
                    e.target.value = '';
                  }}
                  aria-label="Apply template to this note"
                  className="text-xs text-blue-600 dark:text-blue-400 bg-transparent border-0 focus:outline-none cursor-pointer font-medium"
                >
                  <option value="">Apply template...</option>
                  {templates.map((tpl) => (
                    <option key={tpl.id} value={tpl.id} className="text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900">
                      {tpl.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Categorization, Priority, Stage */}
        <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="note-category-select"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Category
              </label>
              <select
                id="note-category-select"
                value={note.categoryId}
                onChange={(e) => onUpdate(note.id, { categoryId: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Priority
              </span>
              <div className="grid grid-cols-4 gap-1 p-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                {PRIORITY_ORDER.map((p) => {
                  const active = note.priority === p;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => onUpdate(note.id, { priority: p as PriorityLevel })}
                      className={`py-1 rounded text-xs font-medium transition-colors ${
                        active
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      {PRIORITY_META[p].code}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Readiness Stage
            </span>
            <div className="grid grid-cols-4 gap-1 p-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              {STAGE_ORDER.map((s) => {
                const active = note.stage === s;
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => onUpdate(note.id, { stage: s as NoteStage })}
                    className={`py-1 px-1.5 rounded text-xs font-medium transition-colors truncate ${
                      active
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {STAGE_META[s].label.replace(' Thought', '')}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Contextual Classification: Save Format, Listing Unit, Foundation Role */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <label
                htmlFor="note-save-format"
                className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Save Format
              </label>
              <select
                id="note-save-format"
                value={note.saveFormat ?? 'general'}
                onChange={(e) =>
                  onUpdate(note.id, { saveFormat: e.target.value as SaveFormat })
                }
                className="w-full px-2 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="general">General</option>
                <option value="word-definition">Word + Def</option>
                <option value="word">Word Only</option>
                <option value="definition">Definition</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="note-unit-type"
                className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Listing Unit
              </label>
              <select
                id="note-unit-type"
                value={note.unitType ?? 'none'}
                onChange={(e) =>
                  onUpdate(note.id, { unitType: e.target.value as ListingUnitType })
                }
                className="w-full px-2 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="none">Unassigned</option>
                <option value="single-word">Single-word</option>
                <option value="double-word">Double-word</option>
                <option value="triple-word">Triple-word</option>
                <option value="quadruple-word">Quadruple-word</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="note-foundation-role"
                className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Map Role
              </label>
              <select
                id="note-foundation-role"
                value={note.foundationRole ?? 'none'}
                onChange={(e) =>
                  onUpdate(note.id, { foundationRole: e.target.value as FoundationRole })
                }
                className="w-full px-2 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="none">Unassigned</option>
                <option value="perimeter">Foundation-Point</option>
                <option value="branch">Foundation-Branch</option>
                <option value="anchor">Foundation-Anchor</option>
                <option value="seed">Workable-Seed</option>
              </select>
            </div>
          </div>
        </div>

        {/* Tagging */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <label
            htmlFor="note-tag-input"
            className="block text-xs font-medium text-slate-500 dark:text-slate-400"
          >
            Tags
          </label>
          <div className="flex items-center gap-1.5">
            <input
              id="note-tag-input"
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ',') {
                  e.preventDefault();
                  handleAddTag(tagInput);
                }
              }}
              placeholder="Add tag + Enter..."
              className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <button
              type="button"
              onClick={() => handleAddTag(tagInput)}
              disabled={!tagInput.trim()}
              className="px-2.5 py-1.5 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              Add
            </button>
          </div>

          {note.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {note.tags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => handleRemoveTag(tag)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/50 dark:hover:text-red-300 transition-colors"
                  title="Click to remove tag"
                >
                  <span>#{tag}</span>
                  <X className="w-3 h-3" />
                </button>
              ))}
            </div>
          )}

          {suggestedTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] text-slate-400 dark:text-slate-500">Quick add:</span>
              {suggestedTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => handleAddTag(tag)}
                  className="text-[11px] text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 underline-offset-2 hover:underline"
                >
                  +{tag}
                </button>
              ))}
            </div>
          )}

          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowAnchorPicker((v) => !v)}
              className="text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline"
            >
              {showAnchorPicker ? 'Hide Domain Anchor Nodes' : 'Browse Domain Anchor Nodes (P.1)'}
            </button>

            {showAnchorPicker && (
              <div className="mt-2 p-2.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-wrap gap-1">
                {DOMAIN_ANCHOR_NODES.map((anchor) => {
                  const active = note.tags.includes(anchor);
                  return (
                    <button
                      key={anchor}
                      type="button"
                      onClick={() =>
                        active ? handleRemoveTag(anchor) : handleAddTag(anchor)
                      }
                      className={`px-2 py-0.5 rounded text-[11px] border transition-colors ${
                        active
                          ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100 font-medium'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400'
                      }`}
                    >
                      {anchor}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Structured Brainstorming Prose */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
          <label
            htmlFor="note-body-textarea"
            className="block text-xs font-medium text-slate-500 dark:text-slate-400"
          >
            Brainstorming Notes & Operational Context
          </label>
          <textarea
            id="note-body-textarea"
            value={note.body}
            rows={7}
            onChange={(e) => onUpdate(note.id, { body: e.target.value })}
            placeholder="Write out core reasoning, constraints, dependencies, or rough operational ideas..."
            className="w-full px-3 py-2.5 text-sm leading-relaxed rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900"
          />
        </div>

        {/* Operational Steps / Checklist */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Action Steps
            </span>
            {note.checklist.length > 0 && (
              <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {doneSteps}/{note.checklist.length}
              </span>
            )}
          </div>

          <div className="space-y-1.5">
            {note.checklist.map((item) => (
              <div key={item.id} className="flex items-center gap-2 group">
                <button
                  type="button"
                  onClick={() => toggleChecklistItem(item.id)}
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 shrink-0"
                  aria-label="Toggle step"
                >
                  {item.done ? (
                    <CheckSquare className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <Square className="w-4 h-4" />
                  )}
                </button>
                <input
                  type="text"
                  value={item.text}
                  onChange={(e) => updateChecklistText(item.id, e.target.value)}
                  className={`flex-1 min-w-0 text-xs bg-transparent border-0 p-1 focus:outline-none focus:bg-slate-50 dark:focus:bg-slate-950 rounded ${
                    item.done
                      ? 'line-through text-slate-400 dark:text-slate-500'
                      : 'text-slate-800 dark:text-slate-200'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => removeChecklistItem(item.id)}
                  className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 text-slate-400 hover:text-red-600 transition-opacity"
                  aria-label="Remove step"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddChecklistStep} className="flex items-center gap-1.5">
            <input
              type="text"
              value={newStepText}
              onChange={(e) => setNewStepText(e.target.value)}
              placeholder="Add concrete step..."
              className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <button
              type="submit"
              disabled={!newStepText.trim()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Step</span>
            </button>
          </form>
        </div>
      </div>

      {/* Inspector Footer Actions */}
      <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0 bg-slate-50/70 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => {
              onSaveAsTemplate(note);
              setSavedTplFeedback(true);
              setTimeout(() => setSavedTplFeedback(false), 2000);
            }}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            title="Save this note structure as a reusable template"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            <span>{savedTplFeedback ? 'Saved Template' : 'Save Template'}</span>
          </button>

          <button
            type="button"
            onClick={() => onDuplicate(note.id)}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Duplicate</span>
          </button>

          <button
            type="button"
            onClick={() => onUpdate(note.id, { archived: !note.archived })}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            {note.archived ? (
              <>
                <ArchiveRestore className="w-3.5 h-3.5" />
                <span>Restore</span>
              </>
            ) : (
              <>
                <Archive className="w-3.5 h-3.5" />
                <span>Archive</span>
              </>
            )}
          </button>
        </div>

        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete</span>
          </button>
        ) : (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onDelete(note.id)}
              className="px-2.5 py-1.5 rounded-md text-xs font-medium bg-red-600 text-white hover:bg-red-700 whitespace-nowrap"
            >
              Confirm
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="px-2 py-1.5 rounded-md text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
