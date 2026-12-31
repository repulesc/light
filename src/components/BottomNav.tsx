import { Box, Layers, SlidersHorizontal, User } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import type { AppTab } from '../types/user';

interface BottomNavProps {
  activeTab: AppTab;
  onChange: (tab: AppTab) => void;
  presetCount: number;
}

export function BottomNav({ activeTab, onChange, presetCount }: BottomNavProps) {
  const { t } = useAppState();

  const items: Array<{ id: AppTab; label: string; icon: typeof Layers; badge?: number }> = [
    { id: 'atlas', label: t.nav.atlas, icon: Layers },
    { id: 'studio', label: t.nav.studio, icon: Box },
    { id: 'subjects', label: t.nav.subjects, icon: User },
    { id: 'kit', label: t.nav.kit, icon: SlidersHorizontal, badge: presetCount || undefined },
  ];

  return (
    <nav
      aria-label="Primary"
      className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-[#1C1C1E] bg-[#000000]/95 backdrop-blur-md"
    >
      <div className="mx-auto grid h-[60px] max-w-2xl grid-cols-4">
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors ${
                active ? 'text-[#F5F5F7]' : 'text-[#6E6E73] hover:text-[#A1A1A6]'
              }`}
            >
              <span className="relative flex items-center justify-center">
                <Icon className="h-[19px] w-[19px]" strokeWidth={active ? 1.75 : 1.5} />
                {item.badge ? (
                  <span className="font-mono-tech absolute -right-2.5 -top-1 flex h-[14px] min-w-[14px] items-center justify-center rounded-full bg-[#F5F5F7] px-1 text-[9px] font-semibold leading-none text-[#000000]">
                    {item.badge}
                  </span>
                ) : null}
              </span>
              <span className="text-[11px] font-medium tracking-[-0.01em]">{item.label}</span>
              {active ? (
                <span className="absolute inset-x-5 top-0 h-[1px] bg-[#F5F5F7]" aria-hidden="true" />
              ) : null}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
