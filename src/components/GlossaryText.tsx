import { Fragment, useMemo, type ReactNode } from 'react';
import { GLOSSARY_ENTRIES } from '../data/glossary';
import { useGlossary } from '../context/GlossaryContext';

interface TermMatcher {
  id: string;
  regex: RegExp;
}

const MATCHERS: TermMatcher[] = GLOSSARY_ENTRIES.flatMap((entry) => {
  const terms = [entry.term, ...(entry.aliases ?? [])]
    .filter((t) => t.length >= 3)
    .map((t) => ({ id: entry.id, raw: t }));
  return terms;
})
  .sort((a, b) => b.raw.length - a.raw.length)
  .map(({ id, raw }) => {
    const escaped = raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return {
      id,
      regex: new RegExp(`(^|[^a-zA-Z])(${escaped})(?=$|[^a-zA-Z])`, 'i'),
    };
  });

/**
 * Automatically highlights the first occurrence of known optical/portrait terms
 * inside prose paragraphs with dotted glossary popover buttons (Emulsion pattern).
 */
export function GlossaryText({ text }: { text: string }) {
  const { openGlossary } = useGlossary();

  const nodes = useMemo<ReactNode[]>(() => {
    let remaining = text;
    const matchedIds = new Set<string>();
    const out: ReactNode[] = [];
    let key = 0;

    while (remaining.length > 0 && matchedIds.size < 4) {
      let best: { id: string; start: number; end: number; prefix: string; word: string } | null = null;
      for (const m of MATCHERS) {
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
  }, [text, openGlossary]);

  return <>{nodes}</>;
}
