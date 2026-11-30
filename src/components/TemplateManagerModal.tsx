import React, { useState } from 'react';
import { Check, Edit3, FileText, Plus, Trash2, X } from 'lucide-react';
import { Category, NoteTemplate, PriorityLevel } from '../types/notes';
import {
  createId,
  parseTagsInput,
  PRIORITY_META,
  PRIORITY_ORDER,
} from '../utils/noteHelpers';

interface TemplateManagerModalProps {
  open: boolean;
  templates: NoteTemplate[];
  categories: Category[];
  onClose: () => void;
  onSaveTemplate: (template: NoteTemplate) => void;
  onDeleteTemplate: (id: string) => void;
  onUseTemplate: (template: NoteTemplate) => void;
}

export const TemplateManagerModal: React.FC<TemplateManagerModalProps> = ({
  open,
  templates,
  categories,
  onClose,
  onSaveTemplate,
  onDeleteTemplate,
  onUseTemplate,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [tagsRaw, setTagsRaw] = useState('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [priority, setPriority] = useState<PriorityLevel | ''>('');
  const [showForm, setShowForm] = useState(false);

  if (!open) return null;

  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  const startCreate = () => {
    setEditingId(null);
    setName('');
    setTitle('');
    setBody('');
    setTagsRaw('');
    setCategoryId('');
    setPriority('');
    setShowForm(true);
  };

  const startEdit = (tpl: NoteTemplate) => {
    setEditingId(tpl.id);
    setName(tpl.name);
    setTitle(tpl.title);
    setBody(tpl.body);
    setTagsRaw(tpl.tags.join(', '));
    setCategoryId(tpl.categoryId ?? '');
    setPriority(tpl.priority ?? '');
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;

    const template: NoteTemplate = {
      id: editingId ?? createId('tpl'),
      name: cleanName,
      title: title,
      body: body,
      tags: parseTagsInput(tagsRaw),
      categoryId: categoryId || undefined,
      priority: priority || undefined,
    };

    onSaveTemplate(template);
    setShowForm(false);
    setEditingId(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 p-0 sm:p-4">
      <div className="w-full sm:max-w-2xl rounded-t-2xl sm:rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Note Templates
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {!showForm && (
              <button
                type="button"
                onClick={startCreate}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Template</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Close templates dialog"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {showForm ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {editingId ? 'Edit Template' : 'Create Template'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                >
                  Back to list
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="tpl-name"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                  >
                    Template Name
                  </label>
                  <input
                    id="tpl-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Meeting Notes, Daily Review..."
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="tpl-title"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                  >
                    Pre-populated Title (or prefix)
                  </label>
                  <input
                    id="tpl-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Meeting: "
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="tpl-body"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                >
                  Pre-populated Body
                </label>
                <textarea
                  id="tpl-body"
                  rows={5}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Structured outline, prompts, or default note body..."
                  className="w-full px-3 py-2 text-xs sm:text-sm leading-relaxed rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="tpl-tags"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                  >
                    Default Tags
                  </label>
                  <input
                    id="tpl-tags"
                    type="text"
                    value={tagsRaw}
                    onChange={(e) => setTagsRaw(e.target.value)}
                    placeholder="meeting, notes, weekly"
                    className="w-full px-3 py-2 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="tpl-cat"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                  >
                    Default Category
                  </label>
                  <select
                    id="tpl-cat"
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="">Keep current</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="tpl-prio"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                  >
                    Default Priority
                  </label>
                  <select
                    id="tpl-prio"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as PriorityLevel | '')}
                    className="w-full px-2.5 py-2 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="">Keep current</option>
                    {PRIORITY_ORDER.map((p) => (
                      <option key={p} value={p}>
                        {PRIORITY_META[p].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-3.5 py-2 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-medium bg-blue-600 text-white hover:bg-blue-700 transition-colors"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{editingId ? 'Save Changes' : 'Create Template'}</span>
                </button>
              </div>
            </form>
          ) : templates.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                No templates defined yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                Create reusable templates to pre-populate title, body structure, and tags on new notes.
              </p>
              <button
                type="button"
                onClick={startCreate}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-medium bg-blue-600 text-white hover:bg-blue-700"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create First Template</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
              {templates.map((tpl) => {
                const catName = tpl.categoryId ? categoryMap.get(tpl.categoryId) : null;
                const prioLabel = tpl.priority ? PRIORITY_META[tpl.priority].label : null;
                return (
                  <div
                    key={tpl.id}
                    className="p-3.5 bg-white dark:bg-slate-900 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {tpl.name}
                      </div>

                      {tpl.title && (
                        <div className="text-xs text-slate-600 dark:text-slate-300">
                          Title: <span className="font-medium">{tpl.title}</span>
                        </div>
                      )}

                      {tpl.body && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 whitespace-pre-line">
                          {tpl.body}
                        </p>
                      )}

                      <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5 pt-0.5">
                        {prioLabel && (
                          <span className={PRIORITY_META[tpl.priority!].textClass}>
                            {prioLabel}
                          </span>
                        )}
                        {catName && (
                          <>
                            {prioLabel && <span aria-hidden="true">·</span>}
                            <span>{catName}</span>
                          </>
                        )}
                        {tpl.tags.length > 0 && (
                          <>
                            {(prioLabel || catName) && <span aria-hidden="true">·</span>}
                            <span>{tpl.tags.map((t) => `#${t}`).join(', ')}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onUseTemplate(tpl);
                          onClose();
                        }}
                        className="px-3 py-1.5 rounded-md text-xs font-medium bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200 transition-colors whitespace-nowrap"
                      >
                        Use Template
                      </button>
                      <button
                        type="button"
                        onClick={() => startEdit(tpl)}
                        className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Edit template"
                        aria-label={`Edit ${tpl.name}`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTemplate(tpl.id)}
                        className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                        title="Delete template"
                        aria-label={`Delete ${tpl.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
