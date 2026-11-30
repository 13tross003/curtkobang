import React, { useRef, useState } from 'react';
import {
  Archive,
  Check,
  Download,
  FileText,
  FolderPlus,
  Inbox,
  LayoutGrid,
  Moon,
  Pin,
  RotateCcw,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Category, SidebarScope } from '../types/notes';

interface SidebarProps {
  scope: SidebarScope;
  onSelectScope: (scope: SidebarScope) => void;
  categories: Category[];
  selectedCategoryId: string | null;
  onSelectCategory: (id: string | null) => void;
  onAddCategory: (name: string) => void;
  onDeleteCategory: (id: string) => void;
  allTags: Array<{ tag: string; count: number }>;
  selectedTags: string[];
  onToggleTag: (tag: string) => void;
  onClearTags: () => void;
  counts: {
    all: number;
    today: number;
    desk: number;
    archive: number;
    byCategory: Record<string, number>;
  };
  isDark: boolean;
  onToggleDark: () => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onResetDemo: () => void;
  onOpenAndroidGuide: () => void;
  templatesCount: number;
  onOpenTemplateManager: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  scope,
  onSelectScope,
  categories,
  selectedCategoryId,
  onSelectCategory,
  onAddCategory,
  onDeleteCategory,
  allTags,
  selectedTags,
  onToggleTag,
  onClearTags,
  counts,
  isDark,
  onToggleDark,
  onExportJson,
  onImportJson,
  onResetDemo,
  onOpenAndroidGuide,
  templatesCount,
  onOpenTemplateManager,
  mobileOpen,
  onCloseMobile,
}) => {
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    onAddCategory(trimmed);
    setNewCategoryName('');
    setAddingCategory(false);
  };

  const scopeItems: Array<{
    id: SidebarScope;
    label: string;
    count: number;
    icon: React.ReactNode;
  }> = [
    { id: 'all', label: 'All Notes', count: counts.all, icon: <Inbox className="w-4 h-4" /> },
    { id: 'today', label: "Today's Focus", count: counts.today, icon: <Pin className="w-4 h-4" /> },
    { id: 'desk', label: 'On Desk-Space', count: counts.desk, icon: <LayoutGrid className="w-4 h-4" /> },
    { id: 'archive', label: 'Archive', count: counts.archive, icon: <Archive className="w-4 h-4" /> },
  ];

  const content = (
    <aside className="flex flex-col h-full w-64 shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 select-none">
      {/* Brand Wordmark */}
      <div className="h-14 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
        <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
          Workbench
        </span>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
          aria-label="Close sidebar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {/* Workspace Views */}
        <div>
          <div className="px-2 mb-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            Workspace
          </div>
          <nav className="space-y-0.5">
            {scopeItems.map((item) => {
              const active = scope === item.id && selectedCategoryId === null;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectScope(item.id);
                    onSelectCategory(null);
                    onCloseMobile();
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-md text-sm transition-colors ${
                    active
                      ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 font-medium'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <span className="flex items-center gap-2.5 whitespace-nowrap truncate">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  <span
                    className={`text-xs tabular-nums font-mono ${
                      active ? 'text-slate-300 dark:text-slate-600' : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {item.count}
                  </span>
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => {
              onOpenTemplateManager();
              onCloseMobile();
            }}
            className="mt-1 w-full flex items-center justify-between px-2.5 py-2 rounded-md text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors"
          >
            <span className="flex items-center gap-2.5 whitespace-nowrap truncate">
              <FileText className="w-4 h-4" />
              <span>Note Templates</span>
            </span>
            <span className="text-xs tabular-nums font-mono text-slate-400 dark:text-slate-500">
              {templatesCount}
            </span>
          </button>
        </div>

        {/* Categories */}
        <div>
          <div className="px-2 mb-1.5 flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Categories
            </span>
            <button
              type="button"
              onClick={() => setAddingCategory((v) => !v)}
              className="p-1 rounded text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Add category"
              aria-label="Add category"
            >
              <FolderPlus className="w-3.5 h-3.5" />
            </button>
          </div>

          {addingCategory && (
            <form onSubmit={handleCreateCategory} className="px-1 mb-2 flex items-center gap-1">
              <input
                type="text"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="Category name..."
                autoFocus
                className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <button
                type="submit"
                className="p-1.5 rounded-md bg-blue-600 text-white hover:bg-blue-700 transition-colors"
                aria-label="Save category"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setAddingCategory(false);
                  setNewCategoryName('');
                }}
                className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Cancel"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </form>
          )}

          <div className="space-y-0.5">
            {categories.map((cat) => {
              const active = selectedCategoryId === cat.id;
              const catCount = counts.byCategory[cat.id] ?? 0;
              return (
                <div
                  key={cat.id}
                  className={`group flex items-center justify-between rounded-md transition-colors ${
                    active
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 font-medium'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (scope === 'archive') {
                        onSelectScope('all');
                      }
                      onSelectCategory(active ? null : cat.id);
                      onCloseMobile();
                    }}
                    className="flex-1 min-w-0 flex items-center justify-between px-2.5 py-1.5 text-sm text-left"
                  >
                    <span className="truncate">{cat.name}</span>
                    <span className="text-xs tabular-nums font-mono text-slate-400 dark:text-slate-500 ml-2">
                      {catCount}
                    </span>
                  </button>
                  {categories.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteCategory(cat.id)}
                      className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 mr-1 rounded text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-opacity"
                      title={`Remove ${cat.name}`}
                      aria-label={`Remove category ${cat.name}`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Tags Filter */}
        <div>
          <div className="px-2 mb-2 flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Filter by Tags
            </span>
            {selectedTags.length > 0 && (
              <button
                type="button"
                onClick={onClearTags}
                className="text-xs text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
              >
                Clear ({selectedTags.length})
              </button>
            )}
          </div>

          {allTags.length === 0 ? (
            <p className="px-2 text-xs text-slate-400 dark:text-slate-500">
              No tags added yet.
            </p>
          ) : (
            <div className="px-1.5 flex flex-wrap gap-1.5">
              {allTags.map(({ tag, count }) => {
                const isSelected = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => onToggleTag(tag)}
                    className={`px-2 py-1 rounded-md text-xs transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 border ${
                      isSelected
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100 font-medium'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300 dark:bg-slate-800/60 dark:text-slate-300 dark:border-slate-700 dark:hover:border-slate-600'
                    }`}
                  >
                    <span>#{tag}</span>
                    <span
                      className={`tabular-nums font-mono text-[11px] ${
                        isSelected
                          ? 'text-slate-300 dark:text-slate-600'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Footer Utilities */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5 shrink-0">
        <button
          type="button"
          onClick={() => {
            onOpenAndroidGuide();
            onCloseMobile();
          }}
          className="w-full flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-md text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
        >
          <Smartphone className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          <span>Android, Widgets & Offline</span>
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onToggleDark}
            className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{isDark ? 'Light' : 'Dark'}</span>
          </button>
          <button
            type="button"
            onClick={onExportJson}
            className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            title="Export notes as JSON"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            title="Import notes JSON"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImportJson(file);
              e.target.value = '';
            }}
          />
        </div>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Starter Notes</span>
          </button>
        ) : (
          <div className="flex items-center gap-1 pt-0.5">
            <button
              type="button"
              onClick={() => {
                onResetDemo();
                setConfirmReset(false);
              }}
              className="flex-1 px-2 py-1.5 rounded-md text-xs font-medium bg-red-600 text-white hover:bg-red-700 transition-colors whitespace-nowrap"
            >
              Confirm Reset
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block h-full">{content}</div>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
};
