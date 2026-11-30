import { RecognitionLevel } from '../types/notes';

export const DOMAIN_ANCHOR_NODES: string[] = [
  'linguistic',
  'phonologic',
  'graphemic',
  'semantic',
  'analytic',
  'psychologic',
  'lexic',
  'syntactic',
  'phrasic',
  'semiotic',
  'codic',
  'orthographic',
  'orthologic',
  'metalinguistic',
  'ontologic',
  'phonosemantic',
  'epistemic',
  'psycholinguistic',
  'morphologic',
  'psychosemantic',
  'sublemmic',
  'neurolinguistic',
  'psychoanalytic',
  'cryptic',
];

export const EXACT_PROPERTIES_LIST = [
  'Linguistic',
  'Phonetic',
  'Morphologic',
  'Lexemic',
  'Semantic',
  'Graphemic',
] as const;

export const DISTINCT_TYPES_LIST = [
  'Palindrome',
  'Homophone',
  'Homograph',
  'Anagram',
  'Engram',
  'Hexagram',
  'Lexigram',
  'Phonogram',
] as const;

export interface WordAnalysisResult {
  word: string;
  normalized: string;
  recognitionLevel: RecognitionLevel;
  totalLetters: number;
  vowels: string[];
  consonants: string[];
  vowelsInAlphabeticOrder: boolean;
  consonantsInAlphabeticOrder: boolean;
  allLettersInAlphabeticOrder: boolean;
  estimatedSyllables: number;
  consecutiveDoubles: Array<{ pair: string; letter: string }>;
  repeatedLetters: Array<{ letter: string; count: number }>;
  consonantClusters: Array<{ cluster: string; length: number; kind: string }>;
  isPalindrome: boolean;
}

const VOWEL_SET = new Set(['a', 'e', 'i', 'o', 'u', 'y']);
const STRICT_VOWELS = new Set(['a', 'e', 'i', 'o', 'u']);

function isStrictlyOrWeaklyOrdered(letters: string[]): boolean {
  if (letters.length <= 1) return true;
  for (let i = 1; i < letters.length; i++) {
    if (letters[i] < letters[i - 1]) return false;
  }
  return true;
}

function estimateSyllableCount(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!clean) return 0;
  if (clean.length <= 3) return 1;

  let trimmed = clean.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
  trimmed = trimmed.replace(/^y/, '');
  const matches = trimmed.match(/[aeiouy]{1,2}/g);
  return Math.max(1, matches ? matches.length : 1);
}

function clusterLabel(length: number): string {
  if (length === 2) return 'Double cluster';
  if (length === 3) return 'Triple cluster';
  if (length === 4) return 'Quadruple cluster';
  return `${length}-letter cluster`;
}

export function analyzeWord(
  rawWord: string,
  recognitionLevel: RecognitionLevel = 'Well-Known'
): WordAnalysisResult {
  const word = rawWord.trim();
  const normalized = word.toLowerCase().replace(/[^a-z]/g, '');
  const chars = normalized.split('');

  const vowels = chars.filter((c) => VOWEL_SET.has(c));
  const consonants = chars.filter((c) => !STRICT_VOWELS.has(c) && c !== 'y');

  const vowelsInAlphabeticOrder = isStrictlyOrWeaklyOrdered(vowels);
  const consonantsInAlphabeticOrder = isStrictlyOrWeaklyOrdered(consonants);
  const allLettersInAlphabeticOrder = isStrictlyOrWeaklyOrdered(chars);

  // Consecutive double letters (e.g., 'tt', 'ee')
  const consecutiveDoubles: Array<{ pair: string; letter: string }> = [];
  for (let i = 0; i < chars.length - 1; i++) {
    if (chars[i] === chars[i + 1]) {
      consecutiveDoubles.push({ pair: `${chars[i]}${chars[i + 1]}`, letter: chars[i] });
    }
  }

  // Overall letter repeats (count >= 2)
  const freq = new Map<string, number>();
  for (const ch of chars) {
    freq.set(ch, (freq.get(ch) ?? 0) + 1);
  }
  const repeatedLetters = Array.from(freq.entries())
    .filter(([, count]) => count > 1)
    .map(([letter, count]) => ({ letter, count }));

  // Consecutive consonant clusters (length >= 2, using strict non-vowel aeiouy)
  const consonantClusters: Array<{ cluster: string; length: number; kind: string }> = [];
  const clusterMatches = normalized.match(/[^aeiouy]{2,}/g) ?? [];
  for (const cluster of clusterMatches) {
    consonantClusters.push({
      cluster,
      length: cluster.length,
      kind: clusterLabel(cluster.length),
    });
  }

  const isPalindrome =
    normalized.length >= 2 && normalized === normalized.split('').reverse().join('');

  return {
    word,
    normalized,
    recognitionLevel,
    totalLetters: normalized.length,
    vowels,
    consonants,
    vowelsInAlphabeticOrder,
    consonantsInAlphabeticOrder,
    allLettersInAlphabeticOrder,
    estimatedSyllables: estimateSyllableCount(normalized),
    consecutiveDoubles,
    repeatedLetters,
    consonantClusters,
    isPalindrome,
  };
}

export function formatWordAnalysisAsNoteBody(
  analysis: WordAnalysisResult,
  selectedProperties: string[],
  selectedTypes: string[],
  definitionNote: string
): string {
  const doubleSummary =
    analysis.consecutiveDoubles.length === 0
      ? 'None (0)'
      : `${analysis.consecutiveDoubles.map((d) => d.pair).join(', ')} (${analysis.consecutiveDoubles.length} total)`;

  const repeatSummary =
    analysis.repeatedLetters.length === 0
      ? 'None'
      : analysis.repeatedLetters.map((r) => `${r.letter} (x${r.count})`).join(', ');

  const clusterSummary =
    analysis.consonantClusters.length === 0
      ? 'None'
      : analysis.consonantClusters
          .map((c) => `${c.kind}: -${c.cluster}-`)
          .join('; ');

  const lines = [
    definitionNote ? `Definition / Gloss: ${definitionNote}` : null,
    `1. Recognition Level: ${analysis.recognitionLevel}`,
    `2. Total Letters: ${analysis.totalLetters} (Syllables: ~${analysis.estimatedSyllables})`,
    `3. Alphabetic Order: Vowels [${analysis.vowelsInAlphabeticOrder ? 'Yes' : 'No'}] (${analysis.vowels.join(', ') || 'none'}) | Consonants [${analysis.consonantsInAlphabeticOrder ? 'Yes' : 'No'}] (${analysis.consonants.join(', ') || 'none'})`,
    `4. Double Letters: ${doubleSummary}`,
    `5. Letter Repeats: ${repeatSummary}`,
    `6. Consonant Clusters: ${clusterSummary}`,
    `7. Exact Properties: ${selectedProperties.length > 0 ? selectedProperties.join(', ') : 'Unspecified'}`,
    `8. Distinct Types: ${selectedTypes.length > 0 ? selectedTypes.join(', ') : 'None flagged'}`,
  ].filter(Boolean);

  return lines.join('\n');
}
