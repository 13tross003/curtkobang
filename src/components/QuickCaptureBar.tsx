import React, { useState } from 'react';
import { LayoutGrid, Pin, Plus } from 'lucide-react';
import { Category, NoteTemplate, PriorityLevel } from '../types/notes';
import { parseTagsInput, PRIORITY_META, PRIORITY_ORDER } from '../utils/noteHelpers';

interface QuickCaptureBarProps {
  categories: Category[];
  templates: NoteTemplate[];
  defaultCategoryId: string;
  defaultOnDesk: boolean;
  defaultPinnedToday: boolean;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  onOpenTemplateManager: () => void;
  onCapture: (payload: {
    title: string;
    body: string;
    categoryId: string;
    priority: PriorityLevel;
    tags: string[];
    pinnedToday: boolean;
    onDesk: boolean;
  }) => void;
}

export const QuickCaptureBar: React.FC<QuickCaptureBarProps> = ({
  categories,
  templates,
  defaultCategoryId,
  defaultOnDesk,
  defaultPinnedToday,
  inputRef,
  onOpenTemplateManager,
  onCapture,
}) => {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [tagsRaw, setTagsRaw] = useState('');
  const [categoryId, setCategoryId] = useState(defaultCategoryId);
  const [priority, setPriority] = useState<PriorityLevel>('p2');
  const [pinnedToday, setPinnedToday] = useState(defaultPinnedToday);
  const [onDesk, setOnDesk] = useState(defaultOnDesk);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [expanded, setExpanded] = useState(false);

  const effectiveCategoryId = categories.some((c) => c.id === categoryId)
    ? categoryId
    : categories[0]?.id ?? 'cat_ops';

  const handleTemplateSelect = (val: string) => {
    if (val === '__manage__') {
      onOpenTemplateManager();
      return;
    }
    setSelectedTemplateId(val);
    if (!val) return;
    const tpl = templates.find((t) => t.id === val);
    if (!tpl) return;

    setTitle(tpl.title);
    setBody(tpl.body);
    setTagsRaw(tpl.tags.join(', '));
    if (tpl.categoryId && categories.some((c) => c.id === tpl.categoryId)) {
      setCategoryId(tpl.categoryId);
    }
    if (tpl.priority) {
      setPriority(tpl.priority);
    }
    setExpanded(true);
    setTimeout(() => {
      inputRef?.current?.focus();
    }, 20);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    onCapture({
      title: trimmed,
      body: body.trim(),
      categoryId: effectiveCategoryId,
      priority,
      tags: parseTagsInput(tagsRaw),
      pinnedToday,
      onDesk,
    });
    setTitle('');
    setBody('');
    setTagsRaw('');
    setSelectedTemplateId('');
    setExpanded(false);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3 transition-colors"
    >
      <div className="flex flex-col md:flex-row md:items-center gap-2.5">
        <input
          ref={inputRef}
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onFocus={() => setExpanded(true)}
          placeholder="Capture a brainstorming thought, operational bottleneck, or next action..."
          className="flex-1 min-w-0 px-3 py-2 text-sm rounded-md bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900"
        />

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            value={selectedTemplateId}
            onChange={(e) => handleTemplateSelect(e.target.value)}
            aria-label="Apply note template"
            className="px-2.5 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="">Template...</option>
            {templates.map((tpl) => (
              <option key={tpl.id} value={tpl.id}>
                {tpl.name}
              </option>
            ))}
            <option value="__manage__">Manage Templates...</option>
          </select>

          <select
            value={effectiveCategoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            aria-label="Category"
            className="px-2.5 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as PriorityLevel)}
            aria-label="Priority"
            className="px-2.5 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            {PRIORITY_ORDER.map((p) => (
              <option key={p} value={p}>
                {PRIORITY_META[p].label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setPinnedToday((v) => !v)}
            className={`px-2.5 py-2 rounded-md text-xs font-medium border transition-colors inline-flex items-center gap-1 whitespace-nowrap ${
              pinnedToday
                ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                : 'bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300'
            }`}
            title="Pin to Today's Focus"
          >
            <Pin className="w-3.5 h-3.5" />
            <span>Today</span>
          </button>

          <button
            type="button"
            onClick={() => setOnDesk((v) => !v)}
            className={`px-2.5 py-2 rounded-md text-xs font-medium border transition-colors inline-flex items-center gap-1 whitespace-nowrap ${
              onDesk
                ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800'
                : 'bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300'
            }`}
            title="Place directly onto Desk-Space"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Desk</span>
          </button>

          <button
            type="submit"
            disabled={!title.trim()}
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-md text-xs font-medium bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Capture</span>
          </button>
        </div>
      </div>

      {expanded && (
        <div className="mt-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-2.5">
          <input
            type="text"
            value={tagsRaw}
            onChange={(e) => setTagsRaw(e.target.value)}
            placeholder="Tags (comma or space separated, e.g. workflow, sop, q4)"
            className="px-3 py-1.5 text-xs rounded-md bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <div className="flex items-start gap-2">
            <textarea
              rows={body.includes('\n') ? 3 : 1}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Optional context or key constraint..."
              className="flex-1 min-w-0 px-3 py-1.5 text-xs rounded-md bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 resize-y"
            />
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="px-2.5 py-1.5 text-xs text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 whitespace-nowrap"
            >
              Collapse
            </button>
          </div>
        </div>
      )}
    </form>
  );
};
