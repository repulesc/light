import { Fragment, useMemo, type ReactNode } from 'react';
import { GLOSSARY_ENTRIES } from '../data/glossary';
import { GLOSSARY_HU } from '../data/glossaryHu';
import { useAppState } from '../context/AppStateContext';
import { useGlossary } from '../context/GlossaryContext';

interface TermMatcher {
  id: string;
  regex: RegExp;
}

function buildMatchers(terms: Array<{ id: string; raw: string }>): TermMatcher[] {
  return terms
    .filter((t) => t.raw.length >= 3)
    .sort((a, b) => b.raw.length - a.raw.length)
    .map(({ id, raw }) => {
      const escaped = raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return {
        id,
        regex: new RegExp(`(^|[^\\p{L}\\p{N}])(${escaped})(?=$|[^\\p{L}\\p{N}])`, 'iu'),
      };
    });
}

const MATCHERS_EN = buildMatchers(
  GLOSSARY_ENTRIES.flatMap((entry) => [entry.term, ...(entry.aliases ?? [])].map((raw) => ({ id: entry.id, raw }))),
);

const MATCHERS_HU = buildMatchers(
  GLOSSARY_ENTRIES.flatMap((entry) => {
    const hu = GLOSSARY_HU[entry.id];
    const all = hu ? [hu.term, ...(hu.aliases ?? []), ...(entry.aliases ?? [])] : [entry.term, ...(entry.aliases ?? [])];
    return all.map((raw) => ({ id: entry.id, raw }));
  }),
);

export function GlossaryText({ text }: { text: string }) {
  const { openGlossary } = useGlossary();
  const { locale } = useAppState();

  const nodes = useMemo<ReactNode[]>(() => {
    const matchers = locale === 'hu' ? MATCHERS_HU : MATCHERS_EN;
    let remaining = text;
    const matchedIds = new Set<string>();
    const out: ReactNode[] = [];
    let key = 0;

    while (remaining.length > 0 && matchedIds.size < 4) {
      let best: { id: string; start: number; end: number; prefix: string; word: string } | null = null;
      for (const m of matchers) {
        if (matchedIds.has(m.id)) continue;
        const hit = m.regex.exec(remaining);
        if (!hit) continue;
        const prefix = hit[1];
        const word = hit[2];
        const start = hit.index + prefix.length;
        const end = start + word.length;
        if (!best || start < best.start || (start === best.start && word.length > best.word.length)) {
          best = { id: m.id, start, end, prefix, word };
        }
      }
      if (!best) break;
      if (best.start > 0) {
        out.push(<Fragment key={key++}>{remaining.slice(0, best.start)}</Fragment>);
      }
      const termId = best.id;
      out.push(
        <button
          key={key++}
          type="button"
          className="glossary-term"
          onClick={(e) => {
            e.stopPropagation();
            openGlossary(termId);
          }}
        >
          {best.word}
        </button>,
      );
      matchedIds.add(termId);
      remaining = remaining.slice(best.end);
    }

    if (remaining.length > 0) {
      out.push(<Fragment key={key++}>{remaining}</Fragment>);
    }
    return out;
  }, [text, openGlossary, locale]);

  return <>{nodes}</>;
}
