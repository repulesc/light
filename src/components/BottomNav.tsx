import { BookOpen, Box, Layers, SlidersHorizontal } from 'lucide-react';
import { APP_NAME } from '../config/app';
import type { AppTab } from '../types/user';

interface BottomNavProps {
  activeTab: AppTab;
  onChange: (tab: AppTab) => void;
  presetCount: number;
}

const ITEMS: Array<{ id: AppTab; label: string; Icon: typeof BookOpen }> = [
  { id: 'atlas', label: 'Atlas', Icon: BookOpen },
  { id: 'studio', label: 'Studio 3D', Icon: Box },
  { id: 'subjects', label: 'Subjects', Icon: Layers },
  { id: 'kit', label: 'My Kit', Icon: SlidersHorizontal },
];

export function BottomNav({ activeTab, onChange, presetCount }: BottomNavProps) {
  return (
    <>
      {/* Desktop top bar */}
      <header className="sticky top-0 z-30 hidden border-b border-[#1C1C1E] bg-black/90 backdrop-blur-md md:block">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between px-6">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#2C2C2E] bg-[#0A0A0C]">
              <span className="h-3.5 w-3.5 rounded-full bg-gradient-to-r from-[#18181B] from-50% to-[#F5F5F7] to-50%" />
            </span>
            <span className="text-sm font-semibold tracking-[0.2em] text-[#F5F5F7]">{APP_NAME}</span>
            <span className="font-mono-tech text-[11px] text-[#6E6E73]">V1 · OPTICAL LAB</span>
          </div>
          <nav className="flex items-center gap-1">
            {ITEMS.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChange(id)}
                  className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#1C1C1E] text-[#F5F5F7]'
                      : 'text-[#A1A1A6] hover:bg-[#111114] hover:text-[#F5F5F7]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                  {id === 'kit' && presetCount > 0 ? (
                    <span className="font-mono-tech ml-0.5 rounded bg-[#2C2C2E] px-1.5 py-0 text-[10px] text-[#F5F5F7]">
                      {presetCount}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Mobile / tablet bottom bar */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-[#1C1C1E] bg-black/95 backdrop-blur-md md:hidden">
        <div className="grid h-[60px] grid-cols-4">
          {ITEMS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChange(id)}
                className={`relative flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors ${
                  active ? 'text-[#F5F5F7]' : 'text-[#6E6E73]'
                }`}
              >
                <Icon className="h-4 w-4" strokeWidth={active ? 2.2 : 1.7} />
                <span>{label}</span>
                {id === 'kit' && presetCount > 0 ? (
                  <span className="font-mono-tech absolute right-[24%] top-2 h-3.5 min-w-3.5 rounded-full bg-[#2C2C2E] px-1 text-[9px] leading-[14px] text-[#F5F5F7]">
                    {presetCount}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
