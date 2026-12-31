import { useMemo, useState } from 'react';
import { AtlasView } from './components/AtlasView';
import { BottomNav } from './components/BottomNav';
import { CompareSheet } from './components/CompareSheet';
import { CompareTray } from './components/CompareTray';
import { GlossaryPopover } from './components/GlossaryPopover';
import { KitRoomView } from './components/KitRoomView';
import { StudioView } from './components/StudioView';
import { SubjectsView } from './components/SubjectsView';
import { AppStateProvider, useAppState } from './context/AppStateContext';
import { GlossaryProvider } from './context/GlossaryContext';
import { SETUP_BY_ID } from './data/setups';
import type { LightingSetup } from './types/lighting';
import type { AppTab } from './types/user';

function AppShell() {
  const { state, toast, removeCompare, clearCompare, openSetupInStudio } = useAppState();
  const [activeTab, setActiveTab] = useState<AppTab>('atlas');
  const [compareOpen, setCompareOpen] = useState(false);

  const selectedSetups = useMemo<LightingSetup[]>(
    () => state.compareIds.map((id) => SETUP_BY_ID[id]).filter((s): s is LightingSetup => Boolean(s)),
    [state.compareIds],
  );

  return (
    <div className="min-h-dvh bg-[#000000] text-[#F5F5F7]">
      <BottomNav
        activeTab={activeTab}
        onChange={(tab) => {
          setActiveTab(tab);
          setCompareOpen(false);
        }}
        presetCount={state.customPresets.length}
      />

      {activeTab === 'atlas' ? (
        <AtlasView onNavigateStudio={() => setActiveTab('studio')} />
      ) : activeTab === 'studio' ? (
        <StudioView onBackToAtlas={() => setActiveTab('atlas')} />
      ) : activeTab === 'subjects' ? (
        <SubjectsView onNavigateStudio={() => setActiveTab('studio')} />
      ) : (
        <KitRoomView onNavigateStudio={() => setActiveTab('studio')} />
      )}

      {activeTab === 'atlas' && !compareOpen ? (
        <CompareTray
          setups={selectedSetups}
          onRemove={removeCompare}
          onClear={clearCompare}
          onOpenCompare={() => setCompareOpen(true)}
        />
      ) : null}

      {compareOpen ? (
        <CompareSheet
          setups={selectedSetups}
          onClose={() => setCompareOpen(false)}
          onRemove={(id) => {
            removeCompare(id);
            if (selectedSetups.length <= 1) setCompareOpen(false);
          }}
          onOpenStudio={(id) => {
            openSetupInStudio(id, false);
            setActiveTab('studio');
          }}
        />
      ) : null}

      <GlossaryPopover />

      {toast ? (
        <div className="pointer-events-none fixed inset-x-0 top-16 z-50 flex justify-center px-4 md:top-20">
          <div className="rounded-xl border border-[#2C2C2E] bg-[#18181C]/95 px-4 py-2 text-xs font-medium text-[#F5F5F7] shadow-2xl backdrop-blur-md">
            {toast}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function App() {
  return (
    <GlossaryProvider>
      <AppStateProvider>
        <AppShell />
      </AppStateProvider>
    </GlossaryProvider>
  );
}
