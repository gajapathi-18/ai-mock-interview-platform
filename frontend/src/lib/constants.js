import {
  Coffee, Terminal, Database, Network, Boxes, Leaf, Atom, LayoutTemplate, Braces, Users, Shuffle, FileText,
} from 'lucide-react';

export const CATEGORIES = [
  { key: 'JAVA', label: 'Java', icon: Coffee, desc: 'Core Java, collections, JVM, exceptions', tone: 'bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300' },
  { key: 'PYTHON', label: 'Python', icon: Terminal, desc: 'Syntax, data types, functions, libraries', tone: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300' },
  { key: 'SQL', label: 'SQL', icon: Database, desc: 'Queries, joins, indexes, normalization', tone: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300' },
  { key: 'DSA', label: 'Data Structures & Algorithms', icon: Network, desc: 'Arrays, trees, graphs, complexity', tone: 'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300' },
  { key: 'OOP', label: 'OOP', icon: Boxes, desc: 'Classes, inheritance, polymorphism, SOLID', tone: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300' },
  { key: 'SPRING_BOOT', label: 'Spring Boot', icon: Leaf, desc: 'REST, DI, JPA, configuration', tone: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' },
  { key: 'REACT', label: 'React', icon: Atom, desc: 'Components, hooks, state, rendering', tone: 'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300' },
  { key: 'HTML_CSS', label: 'HTML & CSS', icon: LayoutTemplate, desc: 'Semantics, layout, flexbox, responsive', tone: 'bg-pink-100 text-pink-700 dark:bg-pink-500/15 dark:text-pink-300' },
  { key: 'JAVASCRIPT', label: 'JavaScript', icon: Braces, desc: 'ES6+, closures, async, the DOM', tone: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-500/15 dark:text-yellow-300' },
  { key: 'HR', label: 'HR Interview', icon: Users, desc: 'Behavioural and personality questions', tone: 'bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-500/15 dark:text-fuchsia-300' },
  { key: 'MIXED', label: 'Mixed Technical Interview', icon: Shuffle, desc: 'A bit of everything, like a real round', tone: 'bg-teal-100 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300' },
  { key: 'RESUME', label: 'Resume Interview', icon: FileText, desc: 'Questions from your own resume & projects', tone: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300' },
];

export const DIFFICULTIES = [
  { key: 'BEGINNER', label: 'Beginner', desc: 'Fundamentals and definitions' },
  { key: 'INTERMEDIATE', label: 'Intermediate', desc: 'Practical usage and scenarios' },
  { key: 'ADVANCED', label: 'Advanced', desc: 'Internals, trade-offs, edge cases' },
];

export const QUESTION_COUNTS = [5, 10, 15];

export const QUICK_STARTS = [
  { title: 'Java warm-up', category: 'JAVA', difficulty: 'BEGINNER', count: 5 },
  { title: 'SQL practice', category: 'SQL', difficulty: 'INTERMEDIATE', count: 10 },
  { title: 'Spring Boot round', category: 'SPRING_BOOT', difficulty: 'INTERMEDIATE', count: 10 },
  { title: 'DSA challenge', category: 'DSA', difficulty: 'ADVANCED', count: 10 },
  { title: 'HR round', category: 'HR', difficulty: 'BEGINNER', count: 5 },
  { title: 'Full mock round', category: 'MIXED', difficulty: 'INTERMEDIATE', count: 15 },
];

export const categoryMeta = (key) => CATEGORIES.find((c) => c.key === key) || CATEGORIES[0];
export const difficultyLabel = (key) => DIFFICULTIES.find((d) => d.key === key)?.label || key;

/** percent is 0-100 */
export function scoreTone(percent) {
  if (percent >= 75) return { text: 'text-emerald-600 dark:text-emerald-400', soft: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300', bar: 'bg-emerald-500', hex: '#10b981' };
  if (percent >= 50) return { text: 'text-amber-600 dark:text-amber-400', soft: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300', bar: 'bg-amber-500', hex: '#f59e0b' };
  return { text: 'text-rose-600 dark:text-rose-400', soft: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300', bar: 'bg-rose-500', hex: '#f43f5e' };
}

export const fmtDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '';

export const fmtDateTime = (iso) =>
  iso ? new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';

export function fmtDuration(totalSeconds) {
  const s = Math.max(0, Math.round(totalSeconds || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m > 0 ? `${m}m ${String(r).padStart(2, '0')}s` : `${r}s`;
}

export function fmtClock(totalSeconds) {
  const s = Math.max(0, Math.round(totalSeconds || 0));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
