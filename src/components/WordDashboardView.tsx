import React, { useMemo, useState } from 'react';
import { Check, LayoutGrid, Plus } from 'lucide-react';
import {
  BrainstormNote,
  Category,
  ListingUnitType,
  PriorityLevel,
  RecognitionLevel,
  SaveFormat,
} from '../types/notes';
import {
  analyzeWord,
  DISTINCT_TYPES_LIST,
  EXACT_PROPERTIES_LIST,
  formatWordAnalysisAsNoteBody,
} from '../utils/wordAnalyzer';

interface WordDashboardViewProps {
  categories: Category[];
  onSaveWordNote: (payload: {
    title: string;
    body: string;
    categoryId: string;
    priority: PriorityLevel;
    tags: string[];
    saveFormat: SaveFormat;
    unitType: ListingUnitType;
    wordTarget: string;
    onDesk: boolean;
  }) => void;
  existingNotes: BrainstormNote[];
}

const RECOGNITION_LEVELS: RecognitionLevel[] = [
  'Well-Known',
  'Commonly Known',
  'Historically Known',
];

const SAMPLE_WORDS: Array<{
  word: string;
  level: RecognitionLevel;
  gloss: string;
  props: string[];
  types: string[];
}> = [
  {
    word: 'Facetiously',
    level: 'Well-Known',
    gloss: 'In a deliberately humorous or flippant manner; contains all six vowels (a-e-i-o-u-y) strictly in alphabetic order.',
    props: ['Linguistic', 'Phonetic', 'Morphologic', 'Lexemic', 'Semantic', 'Graphemic'],
    types: ['Lexigram', 'Phonogram'],
  },
  {
    word: 'Bookkeeper',
    level: 'Well-Known',
    gloss: 'Person who keeps financial accounts; features three consecutive double-letter pairs (oo, kk, ee).',
    props: ['Linguistic', 'Morphologic', 'Lexemic', 'Graphemic'],
    types: ['Lexigram'],
  },
  {
    word: 'Abstemiously',
    level: 'Commonly Known',
    gloss: 'Marked by restraint; contains all six vowels in strict alphabetic order with a triple consonant cluster (-bst-).',
    props: ['Linguistic', 'Phonetic', 'Morphologic', 'Semantic', 'Graphemic'],
    types: ['Phonogram'],
  },
  {
    word: 'Deified',
    level: 'Historically Known',
    gloss: 'Exalted or regarded as a deity; exact 7-letter palindrome.',
    props: ['Linguistic', 'Morphologic', 'Semantic', 'Graphemic'],
    types: ['Palindrome'],
  },
];

export const WordDashboardView: React.FC<WordDashboardViewProps> = ({
  categories,
  onSaveWordNote,
  existingNotes,
}) => {
  const [wordInput, setWordInput] = useState('Facetiously');
  const [recognitionLevel, setRecognitionLevel] = useState<RecognitionLevel>('Well-Known');
  const [definitionNote, setDefinitionNote] = useState(
    'In a deliberately humorous or flippant manner; all 6 vowels appear in strict alphabetic order.'
  );
  const [selectedProperties, setSelectedProperties] = useState<string[]>([
    'Linguistic',
    'Phonetic',
    'Morphologic',
    'Lexemic',
    'Semantic',
    'Graphemic',
  ]);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [saveFormat, setSaveFormat] = useState<SaveFormat>('word-definition');
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

  const analysis = useMemo(
    () => analyzeWord(wordInput, recognitionLevel),
    [wordInput, recognitionLevel]
  );

  const toggleProp = (prop: string) => {
    setSelectedProperties((prev) =>
      prev.includes(prop) ? prev.filter((p) => p !== prop) : [...prev, prop]
    );
  };

  const toggleType = (typeName: string) => {
    setSelectedTypes((prev) =>
      prev.includes(typeName) ? prev.filter((t) => t !== typeName) : [...prev, typeName]
    );
  };

  const effectiveTypes = useMemo(() => {
    if (analysis.isPalindrome && !selectedTypes.includes('Palindrome')) {
      return ['Palindrome', ...selectedTypes];
    }
    return selectedTypes;
  }, [analysis.isPalindrome, selectedTypes]);

  const handleLoadSample = (sample: (typeof SAMPLE_WORDS)[number]) => {
    setWordInput(sample.word);
    setRecognitionLevel(sample.level);
    setDefinitionNote(sample.gloss);
    setSelectedProperties(sample.props);
    setSelectedTypes(sample.types);
  };

  const handleSave = (onDesk: boolean) => {
    if (!analysis.normalized) return;
    const defaultCat =
      categories.find((c) => c.id === 'cat_units')?.id ?? categories[0]?.id ?? 'cat_units';
    const wordCount = wordInput.trim().split(/\s+/).filter(Boolean).length;
    const unitType: ListingUnitType =
      wordCount === 1
        ? 'single-word'
        : wordCount === 2
        ? 'double-word'
        : wordCount === 3
        ? 'triple-word'
        : 'quadruple-word';

    const body = formatWordAnalysisAsNoteBody(
      analysis,
      selectedProperties,
      effectiveTypes,
      saveFormat === 'word' ? '' : definitionNote.trim()
    );

    const tags = Array.from(
      new Set([
        'word-stats',
        ...selectedProperties.slice(0, 3).map((p) => p.toLowerCase()),
        ...(analysis.consecutiveDoubles.length > 0 ? ['double-letters'] : []),
        ...(analysis.consonantClusters.length > 0 ? ['consonant-cluster'] : []),
      ])
    );

    onSaveWordNote({
      title:
        saveFormat === 'definition'
          ? `Definition: ${definitionNote.trim() || analysis.word}`
          : `[${analysis.word}] — Word Dashboard Stats`,
      body,
      categoryId: defaultCat,
      priority: 'p2',
      tags,
      saveFormat,
      unitType,
      wordTarget: analysis.word,
      onDesk,
    });

    setSavedFeedback(onDesk ? 'Placed on Desk-Space' : 'Saved to Queue');
    setTimeout(() => setSavedFeedback(null), 2200);
  };

  const matchedExisting = existingNotes.filter(
    (n) =>
      n.wordTarget &&
      n.wordTarget.toLowerCase() === analysis.word.toLowerCase() &&
      !n.archived
  );

  return (
    <div className="space-y-4">
      {/* Input & Controls Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Word Dashboard Stats
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Present Word-Input to System-Output with orthographic, alphabetic, and structural criteria.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-slate-400 dark:text-slate-500 mr-1">Samples:</span>
            {SAMPLE_WORDS.map((sample) => (
              <button
                key={sample.word}
                type="button"
                onClick={() => handleLoadSample(sample)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                  wordInput.toLowerCase() === sample.word.toLowerCase()
                    ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                    : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                }`}
              >
                {sample.word}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-1">
          <div className="md:col-span-5">
            <label
              htmlFor="word-dashboard-input"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Word-Input (User Action)
            </label>
            <input
              id="word-dashboard-input"
              type="text"
              value={wordInput}
              onChange={(e) => setWordInput(e.target.value)}
              placeholder="Enter a word (e.g. Facetiously)..."
              className="w-full px-3 py-2 text-sm font-display font-semibold rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="word-recognition-level"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Recognition Level
            </label>
            <select
              id="word-recognition-level"
              value={recognitionLevel}
              onChange={(e) => setRecognitionLevel(e.target.value as RecognitionLevel)}
              className="w-full px-2.5 py-2 text-xs sm:text-sm rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {RECOGNITION_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4">
            <label
              htmlFor="word-save-format"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Save Format (P.3)
            </label>
            <select
              id="word-save-format"
              value={saveFormat}
              onChange={(e) => setSaveFormat(e.target.value as SaveFormat)}
              className="w-full px-2.5 py-2 text-xs sm:text-sm rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="word-definition">1. Save as Word + Definition</option>
              <option value="word">2. Save as A Word</option>
              <option value="definition">3. Save as A Definition</option>
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="word-definition-input"
            className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
          >
            Definition / Context Gloss
          </label>
          <input
            id="word-definition-input"
            type="text"
            value={definitionNote}
            onChange={(e) => setDefinitionNote(e.target.value)}
            placeholder="Concise definition or linguistic observation..."
            className="w-full px-3 py-2 text-xs sm:text-sm rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {/* System Output Grid (8 Criteria from P.4) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
        <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
            System Output for{' '}
            <span className="font-display font-bold text-slate-900 dark:text-slate-100">
              [{analysis.word || '—'}]
            </span>
          </div>
          {matchedExisting.length > 0 && (
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {matchedExisting.length} saved note{matchedExisting.length > 1 ? 's' : ''} linked
            </span>
          )}
        </div>

        {/* 1. Recognition Level & 2. Total Letters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 dark:divide-slate-800">
          <div className="px-4 py-3">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              1. Recognition Level
            </div>
            <div className="mt-1 font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              {analysis.recognitionLevel}
            </div>
          </div>

          <div className="px-4 py-3">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              2. Total Letters
            </div>
            <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {analysis.totalLetters}{' '}
              <span className="font-sans text-xs font-normal text-slate-500 dark:text-slate-400">
                ({analysis.vowels.length} vowel-pos · {analysis.consonants.length} strict consonants · ~{analysis.estimatedSyllables} syllables)
              </span>
            </div>
          </div>
        </div>

        {/* 3. Alphabetic Order */}
        <div className="px-4 py-3">
          <div className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">
            3. Alphabetic Order
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="flex items-center justify-between sm:justify-start gap-2">
              <span className="text-slate-600 dark:text-slate-300">Vowels:</span>
              <span
                className={`font-semibold ${
                  analysis.vowelsInAlphabeticOrder
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                {analysis.vowelsInAlphabeticOrder ? 'Yes' : 'No'}
              </span>
              <span className="font-mono text-slate-400">
                ({analysis.vowels.join('-') || '—'})
              </span>
            </div>

            <div className="flex items-center justify-between sm:justify-start gap-2">
              <span className="text-slate-600 dark:text-slate-300">Consonants:</span>
              <span
                className={`font-semibold ${
                  analysis.consonantsInAlphabeticOrder
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                {analysis.consonantsInAlphabeticOrder ? 'Yes' : 'No'}
              </span>
              <span className="font-mono text-slate-400">
                ({analysis.consonants.join('-') || '—'})
              </span>
            </div>

            <div className="flex items-center justify-between sm:justify-start gap-2">
              <span className="text-slate-600 dark:text-slate-300">All Letters:</span>
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                {analysis.allLettersInAlphabeticOrder ? 'Yes' : 'No'}
              </span>
            </div>
          </div>
        </div>

        {/* 4. Double Letters, 5. Letter Repeats, 6. Consonant Clusters */}
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-100 dark:divide-slate-800">
          <div className="px-4 py-3">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              4. Double Letters (Consecutive)
            </div>
            <div className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100 tabular-nums">
              {analysis.consecutiveDoubles.length === 0
                ? 'None (0)'
                : `${analysis.consecutiveDoubles.map((d) => d.pair).join(', ')} (${analysis.consecutiveDoubles.length} total)`}
            </div>
          </div>

          <div className="px-4 py-3">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              5. Letter Repeats
            </div>
            <div className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100 tabular-nums">
              {analysis.repeatedLetters.length === 0
                ? 'None'
                : analysis.repeatedLetters
                    .map((r) => `${r.letter} (x${r.count})`)
                    .join(', ')}
            </div>
          </div>

          <div className="px-4 py-3">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              6. Consonant Clusters
            </div>
            <div className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
              {analysis.consonantClusters.length === 0
                ? 'None'
                : analysis.consonantClusters
                    .map((c) => `${c.kind} (-${c.cluster}-)`)
                    .join(' · ')}
            </div>
          </div>
        </div>

        {/* 7. Exact Properties & 8. Distinct Types */}
        <div className="px-4 py-3 space-y-3">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">
              7. Exact Properties
            </div>
            <div className="flex flex-wrap gap-1.5">
              {EXACT_PROPERTIES_LIST.map((prop) => {
                const active = selectedProperties.includes(prop);
                return (
                  <button
                    key={prop}
                    type="button"
                    onClick={() => toggleProp(prop)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                        : 'bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {prop}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">
              8. Distinct Types
            </div>
            <div className="flex flex-wrap gap-1.5">
              {DISTINCT_TYPES_LIST.map((typeName) => {
                const active = effectiveTypes.includes(typeName);
                return (
                  <button
                    key={typeName}
                    type="button"
                    onClick={() => toggleType(typeName)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                      active
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {typeName}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Save Action Bar */}
        <div className="px-4 py-3 bg-slate-50/70 dark:bg-slate-900 flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {savedFeedback ? (
              <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                <Check className="w-3.5 h-3.5" />
                <span>{savedFeedback}</span>
              </span>
            ) : (
              <span>Save this word record directly into your contextual notes workspace.</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!analysis.normalized}
              onClick={() => handleSave(false)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Save to Queue</span>
            </button>
            <button
              type="button"
              disabled={!analysis.normalized}
              onClick={() => handleSave(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 transition-colors whitespace-nowrap"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Place on Desk-Space</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
