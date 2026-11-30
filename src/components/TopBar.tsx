import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, FileText, Menu, Plus, Search, Settings2, X } from 'lucide-react';
import { NoteTemplate } from '../types/notes';
import { PWAInstallButton } from './PWAInstallButton';

interface TopBarProps {
  breadcrumb: string;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  templates: NoteTemplate[];
  onNewNote: () => void;
  onNewNoteFromTemplate: (template: NoteTemplate) => void;
  onOpenTemplateManager: () => void;
  onOpenMobileSidebar: () => void;
  onOpenAndroidGuide: () => void;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
}

export const TopBar: React.FC<TopBarProps> = ({
  breadcrumb,
  searchQuery,
  onSearchChange,
  templates,
  onNewNote,
  onNewNoteFromTemplate,
  onOpenTemplateManager,
  onOpenMobileSidebar,
  onOpenAndroidGuide,
  searchInputRef,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handleClickOutside);
    return () => window.removeEventListener('mousedown', handleClickOutside);
  }, [menuOpen]);

  return (
    <header className="h-14 px-3 sm:px-4 lg:px-6 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 sm:gap-4 shrink-0">
      {/* Left: Mobile toggle + Breadcrumb trail */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center -ml-1 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Open navigation"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
          {breadcrumb}
        </div>
      </div>

      {/* Right: Search + Install/Phone App + Split New Note / Template Menu */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <div className="relative w-32 sm:w-52 md:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search..."
            className="w-full pl-8 pr-7 py-2 text-xs sm:text-sm rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white dark:focus:bg-slate-900 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-1"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <PWAInstallButton onOpenGuide={onOpenAndroidGuide} />

        <div ref={menuRef} className="relative inline-flex rounded-md shrink-0">
          <button
            type="button"
            onClick={onNewNote}
            className="inline-flex items-center justify-center gap-1.5 pl-3 pr-2.5 min-h-[40px] rounded-l-md text-xs sm:text-sm font-medium bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">New Note</span>
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="inline-flex items-center justify-center px-2 min-h-[40px] rounded-r-md border-l border-blue-500 bg-blue-600 text-white hover:bg-blue-700 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            aria-label="New note from template"
            title="New note from template"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-11 z-40 w-60 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg py-1.5">
              <button
                type="button"
                onClick={() => {
                  onNewNote();
                  setMenuOpen(false);
                }}
                className="w-full px-3 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
              >
                <Plus className="w-3.5 h-3.5 text-slate-400" />
                <span>Blank Note</span>
              </button>

              {templates.length > 0 && (
                <div className="my-1 border-t border-slate-100 dark:border-slate-800">
                  <div className="px-3 py-1 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                    From Template
                  </div>
                  {templates.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => {
                        onNewNoteFromTemplate(tpl);
                        setMenuOpen(false);
                      }}
                      className="w-full px-3 py-2 text-left text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
                    >
                      <FileText className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                      <span className="truncate font-medium">{tpl.name}</span>
                    </button>
                  ))}
                </div>
              )}

              <div className="mt-1 pt-1 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    onOpenTemplateManager();
                    setMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 text-left text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
                >
                  <Settings2 className="w-3.5 h-3.5" />
                  <span>Manage Templates...</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
