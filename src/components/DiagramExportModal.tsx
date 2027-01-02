import { useMemo, useState } from 'react';
import { Download, X } from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import {
  buildLightingDiagramSvg,
  downloadSvg,
  downloadSvgAsPng,
  type DiagramTheme,
} from '../lib/diagramExport';
import type { SceneConfig } from '../types/lighting';
import type { SceneEvaluation } from '../types/physics';

interface DiagramExportModalProps {
  scene: SceneConfig;
  evaluation: SceneEvaluation;
  title: string;
  subtitle?: string;
  provenance?: string;
  slug: string;
  onClose: () => void;
}

export function DiagramExportModal({
  scene,
  evaluation,
  title,
  subtitle,
  provenance,
  slug,
  onClose,
}: DiagramExportModalProps) {
  const { state, locale, t, showToast } = useAppState();
  const [theme, setTheme] = useState<DiagramTheme>('dark');
  const [busy, setBusy] = useState(false);

  const svg = useMemo(
    () =>
      buildLightingDiagramSvg({
        scene,
        evaluation,
        kit: state.kit,
        locale,
        title,
        subtitle,
        provenance,
        theme,
      }),
    [scene, evaluation, state.kit, locale, title, subtitle, provenance, theme],
  );

  const dataUri = useMemo(
    () => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
    [svg],
  );

  const fileBase = `light-${slug}-${theme}`;

  const handlePng = async () => {
    setBusy(true);
    try {
      await downloadSvgAsPng(svg, `${fileBase}.png`, 2);
      showToast(locale === 'hu' ? 'PNG kártya letöltve' : 'PNG card downloaded');
    } catch {
      showToast(locale === 'hu' ? 'PNG export hiba' : 'PNG export failed');
    } finally {
      setBusy(false);
    }
  };

  const handleSvg = () => {
    downloadSvg(svg, `${fileBase}.svg`);
    showToast(locale === 'hu' ? 'SVG letöltve' : 'SVG downloaded');
  };

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={t.studio.diagramTitle}
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-[12px] border border-[#2C2C2E] bg-[#0A0A0C] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#1C1C1E] px-4 py-3">
          <div className="min-w-0">
            <h3 className="truncate text-[15px] font-semibold text-[#F5F5F7]">
              {t.studio.diagramTitle}
            </h3>
            <p className="truncate text-[12px] text-[#8E8E93]">{title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.studio.diagramClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#A1A1A6] hover:bg-[#1C1C1E] hover:text-[#F5F5F7]"
          >
            <X className="h-4 w-4" strokeWidth={1.6} />
          </button>
        </div>

        {/* Live SVG preview */}
        <div className="thin-scroll flex min-h-0 flex-1 items-start justify-center overflow-y-auto bg-[#030304] p-4">
          <img
            src={dataUri}
            alt={t.studio.diagramTitle}
            className={`h-auto w-full max-w-[460px] rounded-[6px] border ${
              theme === 'dark' ? 'border-[#242429]' : 'border-[#D6D6D0]'
            }`}
          />
        </div>

        {/* Footer theme toggle + PNG/SVG download actions */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[#1C1C1E] bg-[#0A0A0C] px-4 py-3">
          <div className="flex rounded-full border border-[#2C2C2E] bg-[#000000] p-0.5 text-[12px]">
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`rounded-full px-3 py-1 font-medium transition-colors ${
                theme === 'dark' ? 'bg-[#F5F5F7] text-[#000000]' : 'text-[#A1A1A6] hover:text-white'
              }`}
            >
              {t.studio.diagramThemeDark}
            </button>
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`rounded-full px-3 py-1 font-medium transition-colors ${
                theme === 'light' ? 'bg-[#F5F5F7] text-[#000000]' : 'text-[#A1A1A6] hover:text-white'
              }`}
            >
              {t.studio.diagramThemeLight}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSvg}
              className="inline-flex h-[36px] items-center gap-1.5 rounded-[8px] border border-[#2C2C2E] bg-[#000000] px-3 text-[12.5px] font-medium text-[#D1D1D6] hover:border-[#8E8E93] hover:text-[#F5F5F7]"
            >
              {t.studio.diagramSaveSvg}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handlePng}
              className="inline-flex h-[36px] items-center gap-1.5 rounded-[8px] bg-[#F5F5F7] px-3.5 text-[12.5px] font-semibold text-[#000000] hover:bg-white disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" strokeWidth={2} />
              <span>{t.studio.diagramSavePng}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
