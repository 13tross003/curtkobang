import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Columns3,
  LayoutGrid,
  ListOrdered,
  PanelRightClose,
  PanelRightOpen,
  Plus,
} from 'lucide-react';
import { DeskSpaceView } from './components/DeskSpaceView';
import { NoteInspector } from './components/NoteInspector';
import { OrderedListView } from './components/OrderedListView';
import { AndroidAccessModal, OfflineIndicator } from './components/PWAInstallButton';
import { PriorityLanesView } from './components/PriorityLanesView';
import { QuickCaptureBar } from './components/QuickCaptureBar';
import { Sidebar } from './components/Sidebar';
import { TemplateManagerModal } from './components/TemplateManagerModal';
import { TopBar } from './components/TopBar';
import { WordDashboardView } from './components/WordDashboardView';
import { SEED_STATE, SEED_TEMPLATES } from './data/seedData';
import {
  BrainstormNote,
  DeskZone,
  LaneGrouping,
  NoteStage,
  NoteTemplate,
  PriorityLevel,
  SidebarScope,
  ViewMode,
  WorkbenchState,
} from './types/notes';
import {
  computeGridArrangement,
  createId,
  getNextDeskSpawnPosition,
  isValidWorkbenchState,
  PRIORITY_META,
  PRIORITY_ORDER,
  resequenceOrders,
  sortNotesByDeskSpatialOrder,
} from './utils/noteHelpers';
import {
  loadWorkspaceFromIndexedDB,
  requestPersistentDeviceStorage,
  saveWorkspaceOffline,
} from './utils/offlineStorage';

const STORAGE_KEY = 'workbench_notes_state_v2';
const LEGACY_STORAGE_KEY = 'workbench_notes_state_v1';
const THEME_KEY = 'workbench_theme_v1';

function loadInitialState(): WorkbenchState {
  try {
    const rawV2 = localStorage.getItem(STORAGE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2);
      if (isValidWorkbenchState(parsed)) {
        return parsed;
      }
    }
    const rawV1 = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (rawV1) {
      const parsedV1 = JSON.parse(rawV1);
      if (isValidWorkbenchState(parsedV1)) {
        // Preserve any non-seed custom notes created by the user while loading new P.1-P.5 contextual samples
        const customNotes = parsedV1.notes.filter((n) => !n.id.startsWith('note_seed_'));
        const customTemplates = (parsedV1.templates ?? []).filter(
          (t) => !['tpl_meeting', 'tpl_todo', 'tpl_brainstorm'].includes(t.id)
        );
        return {
          categories: SEED_STATE.categories,
          deskZones: SEED_STATE.deskZones,
          templates: [...SEED_TEMPLATES, ...customTemplates],
          notes: resequenceOrders([...customNotes, ...SEED_STATE.notes]),
        };
      }
    }
  } catch {
    // Fallback to seed state if localStorage is unavailable or corrupted
  }
  return SEED_STATE;
}

function loadInitialTheme(): boolean {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
  } catch {
    // Ignore
  }
  return false;
}

export default function App() {
  const [state, setState] = useState<WorkbenchState>(loadInitialState);
  const [isDark, setIsDark] = useState<boolean>(loadInitialTheme);

  const [scope, setScope] = useState<SidebarScope>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('ordered');
  const [laneGrouping, setLaneGrouping] = useState<LaneGrouping>('priority');
  const [sortBy, setSortBy] = useState<'manual' | 'priority' | 'updated'>('manual');

  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [priorityFilter, setPriorityFilter] = useState<PriorityLevel | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(
    () => loadInitialState().notes[0]?.id ?? null
  );
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);
  const [androidModalOpen, setAndroidModalOpen] = useState<boolean>(false);
  const [templateModalOpen, setTemplateModalOpen] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const templates = state.templates ?? SEED_TEMPLATES;

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const quickCaptureInputRef = useRef<HTMLInputElement | null>(null);
  const hasHydratedIdb = useRef(false);

  // Hydrate from IndexedDB on mount & request persistent device storage
  useEffect(() => {
    let active = true;
    requestPersistentDeviceStorage().catch(() => {});
    loadWorkspaceFromIndexedDB().then((idbState) => {
      if (!active) return;
      const hadLocal = Boolean(localStorage.getItem(STORAGE_KEY));
      if (idbState && !hadLocal) {
        setState(idbState);
      }
      hasHydratedIdb.current = true;
    });
    return () => {
      active = false;
    };
  }, []);

  // Persist workspace state to both IndexedDB and localStorage
  useEffect(() => {
    saveWorkspaceOffline(state);
  }, [state]);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore
    }
  }, [isDark]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === '/' && !isTyping) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape') {
        if (searchQuery && document.activeElement === searchInputRef.current) {
          setSearchQuery('');
        } else if (inspectorOpen && window.innerWidth < 1024) {
          setInspectorOpen(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchQuery, inspectorOpen]);

  const showToast = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 3000);
  };

  // Handle Android home-screen shortcut intents & Web Share Target params
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const action = params.get('action');
    const urlScope = params.get('scope');
    const urlView = params.get('view');
    const urlPriority = params.get('priority');
    const shareTitle = params.get('share_title');
    const shareText = params.get('share_text');
    const shareUrl = params.get('share_url');

    let handled = false;

    if (urlScope === 'today') {
      setScope('today');
      handled = true;
    }
    if (urlView === 'desk') {
      setViewMode('desk');
      handled = true;
    }
    if (urlPriority === 'p1') {
      setPriorityFilter('p1');
      setViewMode('ordered');
      handled = true;
    }
    if (action === 'capture') {
      setScope('all');
      setViewMode('ordered');
      setTimeout(() => {
        quickCaptureInputRef.current?.focus();
        quickCaptureInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 120);
      handled = true;
    }

    if (shareTitle || shareText || shareUrl) {
      const title = (shareTitle || shareText || shareUrl || 'Shared thought').slice(0, 120);
      const bodyParts = [shareText, shareUrl].filter(Boolean);
      const body = bodyParts.join('\n\n');
      const nowIso = new Date().toISOString();
      const newId = createId('note');

      setState((prev) => {
        const activeDesk = prev.notes.filter((n) => !n.archived && n.onDesk);
        const spawn = getNextDeskSpawnPosition(activeDesk);
        const minOrder = prev.notes.reduce((min, n) => Math.min(min, n.order), 0);
        const sharedNote: BrainstormNote = {
          id: newId,
          title,
          body,
          categoryId: prev.categories[0]?.id ?? 'cat_capture',
          tags: ['shared'],
          priority: 'p2',
          stage: 'raw',
          order: minOrder - 1,
          pinnedToday: true,
          onDesk: false,
          deskPos: { x: spawn.x, y: spawn.y, size: 'standard' },
          checklist: [],
          createdAt: nowIso,
          updatedAt: nowIso,
          archived: false,
        };
        return { ...prev, notes: resequenceOrders([sharedNote, ...prev.notes]) };
      });
      setSelectedNoteId(newId);
      setInspectorOpen(true);
      showToast('Captured shared item to your notes.');
      handled = true;
    }

    if (handled) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  // Counts for Sidebar
  const counts = useMemo(() => {
    const active = state.notes.filter((n) => !n.archived);
    const byCategory: Record<string, number> = {};
    for (const c of state.categories) byCategory[c.id] = 0;
    for (const n of active) {
      byCategory[n.categoryId] = (byCategory[n.categoryId] ?? 0) + 1;
    }
    return {
      all: active.length,
      today: active.filter((n) => n.pinnedToday).length,
      desk: active.filter((n) => n.onDesk).length,
      archive: state.notes.filter((n) => n.archived).length,
      byCategory,
    };
  }, [state.notes, state.categories]);

  // Tag inventory across active (or archived if in archive) notes
  const allTags = useMemo(() => {
    const pool = state.notes.filter((n) => (scope === 'archive' ? n.archived : !n.archived));
    const map = new Map<string, number>();
    for (const note of pool) {
      for (const tag of note.tags) {
        map.set(tag, (map.get(tag) ?? 0) + 1);
      }
    }
    return Array.from(map.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
  }, [state.notes, scope]);

  // Filtered & sorted notes
  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = state.notes.filter((note) => {
      if (scope === 'archive') {
        if (!note.archived) return false;
      } else {
        if (note.archived) return false;
        if (scope === 'today' && !note.pinnedToday) return false;
        if (scope === 'desk' && !note.onDesk) return false;
      }

      if (selectedCategoryId && note.categoryId !== selectedCategoryId) {
        return false;
      }

      if (priorityFilter !== 'all' && note.priority !== priorityFilter) {
        return false;
      }

      if (selectedTags.length > 0) {
        const hasAll = selectedTags.every((t) => note.tags.includes(t));
        if (!hasAll) return false;
      }

      if (q) {
        const catName =
          state.categories.find((c) => c.id === note.categoryId)?.name.toLowerCase() ?? '';
        const haystack = [
          note.title,
          note.body,
          catName,
          ...note.tags.map((t) => `#${t}`),
          ...note.checklist.map((c) => c.text),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    if (sortBy === 'priority') {
      return [...list].sort(
        (a, b) =>
          PRIORITY_META[a.priority].rank - PRIORITY_META[b.priority].rank ||
          a.order - b.order
      );
    }
    if (sortBy === 'updated') {
      return [...list].sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
    }
    return [...list].sort((a, b) => a.order - b.order);
  }, [
    state.notes,
    state.categories,
    scope,
    selectedCategoryId,
    priorityFilter,
    selectedTags,
    searchQuery,
    sortBy,
  ]);

  const deskNotes = useMemo(
    () => filteredNotes.filter((n) => n.onDesk),
    [filteredNotes]
  );

  const offDeskNotes = useMemo(
    () =>
      state.notes
        .filter((n) => !n.archived && !n.onDesk)
        .sort((a, b) => a.order - b.order),
    [state.notes]
  );

  const selectedNote = useMemo(
    () => state.notes.find((n) => n.id === selectedNoteId) ?? null,
    [state.notes, selectedNoteId]
  );

  // Contextual breadcrumb
  const breadcrumb = useMemo(() => {
    const scopeNames: Record<SidebarScope, string> = {
      all: 'All Notes',
      today: "Today's Focus",
      desk: 'On Desk-Space',
      archive: 'Archive',
    };
    const parts = ['Workbench', scopeNames[scope]];
    if (selectedCategoryId) {
      const cat = state.categories.find((c) => c.id === selectedCategoryId);
      if (cat) parts.push(cat.name);
    }
    if (selectedTags.length > 0) {
      parts.push(selectedTags.map((t) => `#${t}`).join(' + '));
    }
    return parts.join(' / ');
  }, [scope, selectedCategoryId, selectedTags, state.categories]);

  // Handlers
  const handleSelectScope = (nextScope: SidebarScope) => {
    setScope(nextScope);
    if (nextScope === 'desk') {
      setViewMode('desk');
    } else if (nextScope === 'archive' && viewMode === 'desk') {
      setViewMode('ordered');
    }
  };

  const handleCaptureNote = (payload: {
    title: string;
    body: string;
    categoryId: string;
    priority: PriorityLevel;
    tags: string[];
    pinnedToday: boolean;
    onDesk: boolean;
  }) => {
    const nowIso = new Date().toISOString();
    setState((prev) => {
      const activeDesk = prev.notes.filter((n) => !n.archived && n.onDesk);
      const spawn = getNextDeskSpawnPosition(activeDesk);
      const minOrder = prev.notes.reduce((min, n) => Math.min(min, n.order), 0);

      const newNote: BrainstormNote = {
        id: createId('note'),
        title: payload.title,
        body: payload.body,
        categoryId: payload.categoryId,
        tags: payload.tags,
        priority: payload.priority,
        stage: 'raw',
        order: minOrder - 1,
        pinnedToday: payload.pinnedToday,
        onDesk: payload.onDesk,
        deskPos: { x: spawn.x, y: spawn.y, size: 'standard' },
        checklist: [],
        createdAt: nowIso,
        updatedAt: nowIso,
        archived: false,
      };

      const nextNotes = resequenceOrders([newNote, ...prev.notes]);
      setSelectedNoteId(newNote.id);
      return { ...prev, notes: nextNotes };
    });
  };

  const handleCreateBlankNote = (overrides?: Partial<BrainstormNote>) => {
    const nowIso = new Date().toISOString();
    const defaultCat =
      selectedCategoryId ?? state.categories[0]?.id ?? 'cat_ops';
    const newId = createId('note');

    setState((prev) => {
      const activeDesk = prev.notes.filter((n) => !n.archived && n.onDesk);
      const spawn = getNextDeskSpawnPosition(activeDesk);
      const minOrder = prev.notes.reduce((min, n) => Math.min(min, n.order), 0);

      const newNote: BrainstormNote = {
        id: newId,
        title: 'Untitled operational thought',
        body: '',
        categoryId: defaultCat,
        tags: [...selectedTags],
        priority: priorityFilter === 'all' ? 'p2' : priorityFilter,
        stage: 'raw',
        order: minOrder - 1,
        pinnedToday: scope === 'today',
        onDesk: scope === 'desk' || viewMode === 'desk',
        deskPos: { x: spawn.x, y: spawn.y, size: 'standard' },
        checklist: [],
        createdAt: nowIso,
        updatedAt: nowIso,
        archived: false,
        ...overrides,
      };

      return {
        ...prev,
        notes: resequenceOrders([newNote, ...prev.notes]),
      };
    });

    setSelectedNoteId(newId);
    setInspectorOpen(true);
  };

  const handleUpdateNote = (id: string, patch: Partial<BrainstormNote>) => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      notes: prev.notes.map((n) => {
        if (n.id !== id) return n;
        const becomingDesk = patch.onDesk === true && !n.onDesk;
        let nextDeskPos = patch.deskPos ?? n.deskPos;
        if (becomingDesk && !patch.deskPos) {
          const activeDesk = prev.notes.filter((x) => !x.archived && x.onDesk);
          const spawn = getNextDeskSpawnPosition(activeDesk);
          nextDeskPos = { ...n.deskPos, x: spawn.x, y: spawn.y };
        }
        return {
          ...n,
          ...patch,
          deskPos: nextDeskPos,
          updatedAt: nowIso,
        };
      }),
    }));
  };

  const handleReorderNotes = (draggedId: string, targetId: string) => {
    if (draggedId === targetId) return;
    setState((prev) => {
      const sorted = [...prev.notes].sort((a, b) => a.order - b.order);
      const fromIndex = sorted.findIndex((n) => n.id === draggedId);
      const toIndex = sorted.findIndex((n) => n.id === targetId);
      if (fromIndex === -1 || toIndex === -1) return prev;
      const [moved] = sorted.splice(fromIndex, 1);
      sorted.splice(toIndex, 0, moved);
      return {
        ...prev,
        notes: sorted.map((n, idx) => ({ ...n, order: idx })),
      };
    });
  };

  const handleMoveNoteStep = (id: string, direction: 'up' | 'down' | 'top') => {
    setState((prev) => {
      const sorted = [...prev.notes].sort((a, b) => a.order - b.order);
      const idx = sorted.findIndex((n) => n.id === id);
      if (idx === -1) return prev;

      if (direction === 'top') {
        const [item] = sorted.splice(idx, 1);
        sorted.unshift(item);
      } else if (direction === 'up' && idx > 0) {
        [sorted[idx - 1], sorted[idx]] = [sorted[idx], sorted[idx - 1]];
      } else if (direction === 'down' && idx < sorted.length - 1) {
        [sorted[idx + 1], sorted[idx]] = [sorted[idx], sorted[idx + 1]];
      }

      return {
        ...prev,
        notes: sorted.map((n, i) => ({ ...n, order: i })),
      };
    });
  };

  const handleBatchAction = (
    ids: string[],
    action:
      | { type: 'priority'; priority: PriorityLevel }
      | { type: 'category'; categoryId: string }
      | { type: 'desk'; onDesk: boolean }
      | { type: 'archive'; archived: boolean }
      | { type: 'delete' }
  ) => {
    const idSet = new Set(ids);
    const nowIso = new Date().toISOString();

    setState((prev) => {
      if (action.type === 'delete') {
        const remaining = prev.notes.filter((n) => !idSet.has(n.id));
        if (selectedNoteId && idSet.has(selectedNoteId)) {
          setSelectedNoteId(remaining[0]?.id ?? null);
        }
        return { ...prev, notes: resequenceOrders(remaining) };
      }

      return {
        ...prev,
        notes: prev.notes.map((n) => {
          if (!idSet.has(n.id)) return n;
          if (action.type === 'priority') {
            return { ...n, priority: action.priority, updatedAt: nowIso };
          }
          if (action.type === 'category') {
            return { ...n, categoryId: action.categoryId, updatedAt: nowIso };
          }
          if (action.type === 'desk') {
            return { ...n, onDesk: action.onDesk, updatedAt: nowIso };
          }
          if (action.type === 'archive') {
            return { ...n, archived: action.archived, updatedAt: nowIso };
          }
          return n;
        }),
      };
    });
  };

  const handleDuplicateNote = (id: string) => {
    const original = state.notes.find((n) => n.id === id);
    if (!original) return;
    const nowIso = new Date().toISOString();
    const copyId = createId('note');
    const copy: BrainstormNote = {
      ...original,
      id: copyId,
      title: `${original.title} (Copy)`,
      checklist: original.checklist.map((c) => ({ ...c, id: createId('chk') })),
      deskPos: {
        ...original.deskPos,
        x: original.deskPos.x + 28,
        y: original.deskPos.y + 28,
      },
      order: original.order + 0.5,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setState((prev) => ({
      ...prev,
      notes: resequenceOrders([...prev.notes, copy]),
    }));
    setSelectedNoteId(copyId);
  };

  const handleDeleteNote = (id: string) => {
    setState((prev) => {
      const remaining = prev.notes.filter((n) => n.id !== id);
      if (selectedNoteId === id) {
        setSelectedNoteId(remaining[0]?.id ?? null);
      }
      return { ...prev, notes: resequenceOrders(remaining) };
    });
  };

  const handleAddCategory = (name: string) => {
    const newCat = {
      id: createId('cat'),
      name,
      description: '',
    };
    setState((prev) => ({
      ...prev,
      categories: [...prev.categories, newCat],
    }));
  };

  const handleDeleteCategory = (id: string) => {
    setState((prev) => {
      if (prev.categories.length <= 1) return prev;
      const remaining = prev.categories.filter((c) => c.id !== id);
      const fallbackId = remaining[0].id;
      if (selectedCategoryId === id) setSelectedCategoryId(null);
      return {
        ...prev,
        categories: remaining,
        notes: prev.notes.map((n) =>
          n.categoryId === id ? { ...n, categoryId: fallbackId } : n
        ),
      };
    });
  };

  // Desk-Space Handlers
  const handleAutoArrangeDesk = (mode: 'grid' | 'priority' | 'category') => {
    const activeDesk = state.notes.filter((n) => !n.archived && n.onDesk);
    const placements = computeGridArrangement(activeDesk, mode, state.categories);
    setState((prev) => ({
      ...prev,
      notes: prev.notes.map((n) => {
        const pos = placements.get(n.id);
        if (!pos) return n;
        return { ...n, deskPos: { ...n.deskPos, x: pos.x, y: pos.y } };
      }),
    }));
  };

  const handleSyncOrderFromDesk = () => {
    setState((prev) => {
      const activeDesk = prev.notes.filter((n) => !n.archived && n.onDesk);
      const orderedDesk = sortNotesByDeskSpatialOrder(activeDesk);
      const offDesk = prev.notes
        .filter((n) => n.archived || !n.onDesk)
        .sort((a, b) => a.order - b.order);

      const combined = [...orderedDesk, ...offDesk].map((note, idx) => ({
        ...note,
        order: idx,
      }));
      return { ...prev, notes: combined };
    });
    setSortBy('manual');
  };

  const handleAddDeskZone = () => {
    const count = state.deskZones.length;
    const newZone: DeskZone = {
      id: createId('zone'),
      label: `Cluster Zone ${count + 1}`,
      x: 32 + (count % 2) * 320,
      y: 32 + Math.floor(count / 2) * 240,
      width: 440,
      height: 240,
    };
    setState((prev) => ({ ...prev, deskZones: [...prev.deskZones, newZone] }));
  };

  const handleUpdateDeskZone = (id: string, patch: Partial<DeskZone>) => {
    setState((prev) => ({
      ...prev,
      deskZones: prev.deskZones.map((z) => (z.id === id ? { ...z, ...patch } : z)),
    }));
  };

  const handleDeleteDeskZone = (id: string) => {
    setState((prev) => ({
      ...prev,
      deskZones: prev.deskZones.filter((z) => z.id !== id),
    }));
  };

  const handlePullToDesk = (id: string) => {
    const activeDesk = state.notes.filter((n) => !n.archived && n.onDesk);
    const spawn = getNextDeskSpawnPosition(activeDesk);
    handleUpdateNote(id, {
      onDesk: true,
      deskPos: { x: spawn.x, y: spawn.y, size: 'standard' },
    });
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `workbench-notes-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported workspace backup JSON.');
  };

  const handleImportJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!isValidWorkbenchState(parsed)) {
          showToast('Invalid JSON format. Import skipped.');
          return;
        }
        setState(parsed);
        setSelectedNoteId(parsed.notes[0]?.id ?? null);
        showToast(`Imported ${parsed.notes.length} notes.`);
      } catch {
        showToast('Could not parse JSON file.');
      }
    };
    reader.readAsText(file);
  };

  const handleResetDemo = () => {
    setState(SEED_STATE);
    setSelectedCategoryId(null);
    setSelectedTags([]);
    setPriorityFilter('all');
    setSearchQuery('');
    setScope('all');
    setSelectedNoteId(SEED_STATE.notes[0]?.id ?? null);
    showToast('Restored starter brainstorming workspace.');
  };

  // Note Template Handlers
  const handleNewNoteFromTemplate = (tpl: NoteTemplate) => {
    handleCreateBlankNote({
      title: tpl.title || tpl.name,
      body: tpl.body,
      tags: [...tpl.tags],
      ...(tpl.categoryId && state.categories.some((c) => c.id === tpl.categoryId)
        ? { categoryId: tpl.categoryId }
        : {}),
      ...(tpl.priority ? { priority: tpl.priority } : {}),
      ...(tpl.saveFormat ? { saveFormat: tpl.saveFormat } : {}),
      ...(tpl.unitType ? { unitType: tpl.unitType } : {}),
      ...(tpl.foundationRole ? { foundationRole: tpl.foundationRole } : {}),
    });
    showToast(`Created note from "${tpl.name}".`);
  };

  const handleSaveTemplate = (tpl: NoteTemplate) => {
    setState((prev) => {
      const existing = prev.templates ?? SEED_TEMPLATES;
      const idx = existing.findIndex((t) => t.id === tpl.id);
      const nextTemplates =
        idx >= 0
          ? existing.map((t) => (t.id === tpl.id ? tpl : t))
          : [...existing, tpl];
      return { ...prev, templates: nextTemplates };
    });
    showToast(`Saved template "${tpl.name}".`);
  };

  const handleDeleteTemplate = (id: string) => {
    setState((prev) => {
      const existing = prev.templates ?? SEED_TEMPLATES;
      return { ...prev, templates: existing.filter((t) => t.id !== id) };
    });
  };

  const handleSaveNoteAsTemplate = (note: BrainstormNote) => {
    const templateName = (note.title || 'Custom Template').slice(0, 40);
    const tpl: NoteTemplate = {
      id: createId('tpl'),
      name: templateName,
      title: note.title,
      body: note.body,
      tags: [...note.tags],
      categoryId: note.categoryId,
      priority: note.priority,
    };
    handleSaveTemplate(tpl);
  };

  return (
    <div className="h-screen w-full flex overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Sidebar Navigation */}
      <Sidebar
        scope={scope}
        onSelectScope={handleSelectScope}
        categories={state.categories}
        selectedCategoryId={selectedCategoryId}
        onSelectCategory={setSelectedCategoryId}
        onAddCategory={handleAddCategory}
        onDeleteCategory={handleDeleteCategory}
        allTags={allTags}
        selectedTags={selectedTags}
        onToggleTag={(tag) =>
          setSelectedTags((prev) =>
            prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
          )
        }
        onClearTags={() => setSelectedTags([])}
        counts={counts}
        isDark={isDark}
        onToggleDark={() => setIsDark((v) => !v)}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onResetDemo={handleResetDemo}
        onOpenAndroidGuide={() => setAndroidModalOpen(true)}
        templatesCount={templates.length}
        onOpenTemplateManager={() => setTemplateModalOpen(true)}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      {/* Main Workspace Area */}
      <div className="flex-1 min-w-0 flex flex-col h-full">
        <TopBar
          breadcrumb={breadcrumb}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          templates={templates}
          onNewNote={() => handleCreateBlankNote()}
          onNewNoteFromTemplate={handleNewNoteFromTemplate}
          onOpenTemplateManager={() => setTemplateModalOpen(true)}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          onOpenAndroidGuide={() => setAndroidModalOpen(true)}
          searchInputRef={searchInputRef}
        />

        {/* Workspace Toolbar & Quick Capture */}
        <div className="flex-1 overflow-y-auto px-3 sm:px-4 lg:px-6 py-4 pb-20 lg:pb-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* View Mode Switcher */}
            <div className="inline-flex p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setViewMode('ordered')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'ordered'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <ListOrdered className="w-3.5 h-3.5" />
                <span>Ordered Queue</span>
              </button>

              <button
                type="button"
                onClick={() => setViewMode('lanes')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'lanes'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Columns3 className="w-3.5 h-3.5" />
                <span>Priority Lanes</span>
              </button>

              <button
                type="button"
                onClick={() => setViewMode('desk')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'desk'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Desk-Space</span>
              </button>

              <button
                type="button"
                onClick={() => setViewMode('wordstats')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'wordstats'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Word Stats</span>
              </button>
            </div>

            {/* Priority Quick Filter + Notes Inspector Toggle */}
            <div className="flex flex-wrap items-center gap-2">
              {statusMessage && (
                <span className="text-xs font-medium text-blue-700 dark:text-blue-400 px-2">
                  {statusMessage}
                </span>
              )}

              <div className="inline-flex p-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setPriorityFilter('all')}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                    priorityFilter === 'all'
                      ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  All
                </button>
                {PRIORITY_ORDER.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriorityFilter(p)}
                    className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                      priorityFilter === p
                        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {PRIORITY_META[p].code}
                  </button>
                ))}
              </div>

              {selectedNote && (
                <button
                  type="button"
                  onClick={() => setInspectorOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                  title="Toggle Notes-Area Editor"
                >
                  {inspectorOpen ? (
                    <PanelRightClose className="w-3.5 h-3.5" />
                  ) : (
                    <PanelRightOpen className="w-3.5 h-3.5" />
                  )}
                  <span>{inspectorOpen ? 'Hide Notes Area' : 'Open Notes Area'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Quick Daily Brainstorming Capture Bar */}
          {scope !== 'archive' && (
            <QuickCaptureBar
              categories={state.categories}
              templates={templates}
              defaultCategoryId={selectedCategoryId ?? state.categories[0]?.id ?? 'cat_ops'}
              defaultOnDesk={viewMode === 'desk' || scope === 'desk'}
              defaultPinnedToday={scope === 'today'}
              inputRef={quickCaptureInputRef}
              onOpenTemplateManager={() => setTemplateModalOpen(true)}
              onCapture={handleCaptureNote}
            />
          )}

          {/* Active Workspace View */}
          {viewMode === 'ordered' && (
            <OrderedListView
              notes={filteredNotes}
              allNotesCount={state.notes.filter((n) => !n.archived).length}
              categories={state.categories}
              selectedNoteId={inspectorOpen ? selectedNoteId : null}
              onSelectNote={(id) => {
                setSelectedNoteId(id);
                setInspectorOpen(true);
              }}
              onUpdateNote={handleUpdateNote}
              onReorderNotes={handleReorderNotes}
              onMoveNoteStep={handleMoveNoteStep}
              onBatchAction={handleBatchAction}
              onCreateFirst={() => handleCreateBlankNote()}
              sortBy={sortBy}
              onChangeSortBy={setSortBy}
            />
          )}

          {viewMode === 'lanes' && (
            <PriorityLanesView
              notes={filteredNotes}
              categories={state.categories}
              selectedNoteId={inspectorOpen ? selectedNoteId : null}
              laneGrouping={laneGrouping}
              onChangeLaneGrouping={setLaneGrouping}
              onSelectNote={(id) => {
                setSelectedNoteId(id);
                setInspectorOpen(true);
              }}
              onUpdateNote={handleUpdateNote}
              onReorderNotes={handleReorderNotes}
              onQuickAddInLane={(laneKey) => {
                if (laneGrouping === 'priority') {
                  handleCreateBlankNote({ priority: laneKey as PriorityLevel });
                } else {
                  handleCreateBlankNote({ stage: laneKey as NoteStage });
                }
              }}
            />
          )}

          {viewMode === 'desk' && (
            <DeskSpaceView
              deskNotes={deskNotes}
              offDeskNotes={offDeskNotes}
              categories={state.categories}
              deskZones={state.deskZones}
              selectedNoteId={inspectorOpen ? selectedNoteId : null}
              onSelectNote={(id) => {
                setSelectedNoteId(id);
                setInspectorOpen(true);
              }}
              onUpdateNote={handleUpdateNote}
              onAutoArrange={handleAutoArrangeDesk}
              onSyncOrderFromDesk={handleSyncOrderFromDesk}
              onAddZone={handleAddDeskZone}
              onUpdateZone={handleUpdateDeskZone}
              onDeleteZone={handleDeleteDeskZone}
              onPullToDesk={handlePullToDesk}
            />
          )}

          {viewMode === 'wordstats' && (
            <WordDashboardView
              categories={state.categories}
              existingNotes={state.notes}
              onSaveWordNote={(payload) => {
                handleCreateBlankNote({
                  title: payload.title,
                  body: payload.body,
                  categoryId: payload.categoryId,
                  priority: payload.priority,
                  tags: payload.tags,
                  saveFormat: payload.saveFormat,
                  unitType: payload.unitType,
                  wordTarget: payload.wordTarget,
                  onDesk: payload.onDesk,
                });
                showToast(
                  payload.onDesk
                    ? `Added [${payload.wordTarget}] to Desk-Space.`
                    : `Saved [${payload.wordTarget}] to Queue.`
                );
              }}
            />
          )}
        </div>
      </div>

      {/* Split Notes-Area Editor */}
      {inspectorOpen && selectedNote && (
        <NoteInspector
          note={selectedNote}
          categories={state.categories}
          templates={templates}
          existingTags={allTags.map((t) => t.tag)}
          onUpdate={handleUpdateNote}
          onMoveStep={handleMoveNoteStep}
          onDuplicate={handleDuplicateNote}
          onSaveAsTemplate={handleSaveNoteAsTemplate}
          onDelete={handleDeleteNote}
          onClose={() => setInspectorOpen(false)}
        />
      )}

      {/* Mobile Bottom Thumb Navigation Bar (Android Phone Ergonomics) */}
      <nav
        aria-label="Mobile workspace navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-14 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 items-center px-1"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <button
          type="button"
          onClick={() => setViewMode('ordered')}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
            viewMode === 'ordered'
              ? 'text-blue-600 dark:text-blue-400'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <ListOrdered className="w-4 h-4" />
          <span>Queue</span>
        </button>

        <button
          type="button"
          onClick={() => setViewMode('lanes')}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
            viewMode === 'lanes'
              ? 'text-blue-600 dark:text-blue-400'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Columns3 className="w-4 h-4" />
          <span>Lanes</span>
        </button>

        <button
          type="button"
          onClick={() => setViewMode('desk')}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
            viewMode === 'desk'
              ? 'text-blue-600 dark:text-blue-400'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <LayoutGrid className="w-4 h-4" />
          <span>Desk</span>
        </button>

        <button
          type="button"
          onClick={() => setViewMode('wordstats')}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
            viewMode === 'wordstats'
              ? 'text-blue-600 dark:text-blue-400'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>Stats</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (scope === 'archive') setScope('all');
            if (viewMode === 'wordstats') setViewMode('ordered');
            setInspectorOpen(false);
            setTimeout(() => {
              quickCaptureInputRef.current?.focus();
              quickCaptureInputRef.current?.scrollIntoView({
                behavior: 'smooth',
                block: 'center',
              });
            }, 60);
          }}
          className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-blue-600 dark:text-blue-400"
        >
          <Plus className="w-4 h-4" />
          <span>Capture</span>
        </button>
      </nav>

      {/* Offline Connectivity Indicator */}
      <OfflineIndicator />

      {/* Android Install, Shortcuts & Offline Setup Modal */}
      <AndroidAccessModal
        open={androidModalOpen}
        onClose={() => setAndroidModalOpen(false)}
        onTriggerShortcut={(shortcut) => {
          if (shortcut === 'capture') {
            setScope('all');
            setViewMode('ordered');
            setTimeout(() => {
              quickCaptureInputRef.current?.focus();
            }, 80);
          } else if (shortcut === 'today') {
            setScope('today');
            setViewMode('ordered');
          } else if (shortcut === 'desk') {
            setViewMode('desk');
          } else if (shortcut === 'p1') {
            setScope('all');
            setPriorityFilter('p1');
            setViewMode('ordered');
          }
        }}
      />

      {/* Note Templates Manager Modal */}
      <TemplateManagerModal
        open={templateModalOpen}
        templates={templates}
        categories={state.categories}
        onClose={() => setTemplateModalOpen(false)}
        onSaveTemplate={handleSaveTemplate}
        onDeleteTemplate={handleDeleteTemplate}
        onUseTemplate={handleNewNoteFromTemplate}
      />
    </div>
  );
}
