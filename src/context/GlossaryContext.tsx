import { createContext, useContext, useState, type ReactNode } from 'react';
import { GLOSSARY_BY_ID } from '../data/glossary';
import type { GlossaryEntry } from '../types/lighting';

interface GlossaryContextValue {
  activeEntry: GlossaryEntry | null;
  openGlossary: (idOrTerm: string) => void;
  closeGlossary: () => void;
}

const GlossaryContext = createContext<GlossaryContextValue | null>(null);

export function GlossaryProvider({ children }: { children: ReactNode }) {
  const [activeId, setActiveId] = useState<string | null>(null);

  const openGlossary = (id: string) => {
    if (GLOSSARY_BY_ID[id]) {
      setActiveId(id);
    }
  };

  return (
    <GlossaryContext.Provider
      value={{
        activeEntry: activeId ? GLOSSARY_BY_ID[activeId] ?? null : null,
        openGlossary,
        closeGlossary: () => setActiveId(null),
      }}
    >
      {children}
    </GlossaryContext.Provider>
  );
}

export function useGlossary() {
  const ctx = useContext(GlossaryContext);
  if (!ctx) throw new Error('useGlossary must be used within GlossaryProvider');
  return ctx;
}
