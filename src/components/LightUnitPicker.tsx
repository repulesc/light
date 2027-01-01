import { LIGHT_BRANDS, STROBE_UNIT_LIST, STROBE_UNITS } from '../data/gear';
import { useAppState } from '../context/AppStateContext';
import type { LightBrandId, StrobeUnitId } from '../types/lighting';
import type { CustomLightSpec } from '../types/user';

interface LightUnitPickerProps {
  value: StrobeUnitId | null;
  onChange: (next: StrobeUnitId | null) => void;
  allowNone?: boolean;
  label?: string;
  compact?: boolean;
  idPrefix?: string;
  customLight?: CustomLightSpec;
  onChangeCustomLight?: (next: CustomLightSpec) => void;
  showSpecs?: boolean;
}

const DEFAULT_CUSTOM: CustomLightSpec = {
  name: 'Custom Flash',
  wattSeconds: 60,
  guideNumber50m: 36,
  isLed: false,
};

export function LightUnitPicker({
  value,
  onChange,
  allowNone = false,
  label,
  compact = false,
  idPrefix = 'light-picker',
  customLight,
  onChangeCustomLight,
  showSpecs = true,
}: LightUnitPickerProps) {
  const { t } = useAppState();
  const activeSpec = value ? (STROBE_UNITS[value] ?? STROBE_UNITS.custom) : null;
  const activeBrand: LightBrandId | 'none' = value ? (activeSpec?.brand ?? 'custom') : 'none';
  const brandModels =
    activeBrand === 'none'
      ? []
      : STROBE_UNIT_LIST.filter((u) => u.brand === activeBrand);

  const customVal: CustomLightSpec = customLight ?? DEFAULT_CUSTOM;

  const handleBrandChange = (raw: string) => {
    if (raw === 'none') {
      onChange(null);
      return;
    }
    const nextBrand = raw as LightBrandId;
    if (nextBrand === 'custom') {
      onChange('custom');
      return;
    }
    const firstModel = STROBE_UNIT_LIST.find((u) => u.brand === nextBrand);
    if (firstModel) onChange(firstModel.id);
  };

  const selectHeight = compact ? 'h-[34px] text-[12px]' : 'h-[40px] text-[13px]';
  const inputHeight = compact ? 'h-[32px] text-[12px]' : 'h-[36px] text-[12.5px]';

  const specLine = (() => {
    if (!activeSpec || !showSpecs) return null;
    if (activeSpec.id === 'custom' && customLight) {
      const displayName = customLight.name.trim() || activeSpec.shortName;
      if (customLight.isLed) {
        return `${displayName} · LED eq. GN ${customLight.guideNumber50m} · 1% min`;
      }
      return `${displayName} · ${customLight.wattSeconds} Ws · GN ${customLight.guideNumber50m} · min 1/128`;
    }
    const powerText =
      activeSpec.category === 'led'
        ? `${activeSpec.shortName} · eq. GN ${activeSpec.guideNumber50m}`
        : `${activeSpec.wattSeconds} Ws · GN ${activeSpec.guideNumber50m}`;
    const minText =
      activeSpec.category === 'led'
        ? `min ${activeSpec.minPowerLabel}`
        : `min ${activeSpec.minPowerLabel} · ${activeSpec.recycleSec.toFixed(1)}s`;
    return `${powerText} · ${minText} · ${activeSpec.mountSystem}`;
  })();

  return (
    <div className={compact ? 'space-y-2' : 'space-y-2.5'}>
      {label ? (
        <div className="font-mono-tech text-[11px] uppercase tracking-[0.06em] text-[#8E8E93]">
          {label}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <label className="block min-w-0">
          <span className="mb-1 block text-[11px] text-[#8E8E93]">{t.kit.brandLabel}</span>
          <select
            id={`${idPrefix}-brand`}
            value={activeBrand}
            onChange={(e) => handleBrandChange(e.target.value)}
            className={`${selectHeight} w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 text-[#F5F5F7] focus:border-[#F5F5F7] focus:outline-none`}
          >
            {allowNone ? <option value="none">{t.kit.none}</option> : null}
            {LIGHT_BRANDS.map((b) => (
              <option key={b} value={b}>
                {t.kit.brandNames[b]}
              </option>
            ))}
          </select>
        </label>

        {activeBrand !== 'none' && activeBrand !== 'custom' ? (
          <label className="block min-w-0">
            <span className="mb-1 block text-[11px] text-[#8E8E93]">{t.kit.modelLabel}</span>
            <select
              id={`${idPrefix}-model`}
              value={value ?? brandModels[0]?.id ?? 'custom'}
              onChange={(e) => onChange(e.target.value as StrobeUnitId)}
              className={`${selectHeight} w-full rounded-[8px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 text-[#F5F5F7] focus:border-[#F5F5F7] focus:outline-none`}
            >
              {brandModels.map((u) => (
                <option key={u.id} value={u.id}>
                  {compact ? u.shortName : u.name}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>

      {activeBrand === 'custom' && onChangeCustomLight ? (
        <div className="space-y-2 rounded-[8px] border border-[#1C1C1E] bg-[#060608] p-2.5">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto] sm:items-end">
            <label className="block min-w-0">
              <span className="mb-1 block text-[11px] text-[#8E8E93]">{t.kit.customName}</span>
              <input
                type="text"
                value={customVal.name}
                placeholder={t.kit.customNamePlaceholder}
                onChange={(e) => onChangeCustomLight({ ...customVal, name: e.target.value })}
                className={`${inputHeight} w-full rounded-[7px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 text-[#F5F5F7] placeholder:text-[#6E6E73] focus:border-[#F5F5F7] focus:outline-none`}
              />
            </label>
            <button
              type="button"
              aria-pressed={Boolean(customVal.isLed)}
              onClick={() => onChangeCustomLight({ ...customVal, isLed: !customVal.isLed })}
              className={`font-mono-tech ${inputHeight} shrink-0 rounded-[7px] border px-2.5 text-[11px] font-medium transition-colors ${
                customVal.isLed
                  ? 'border-[#F5F5F7] bg-[#F5F5F7] text-[#000000]'
                  : 'border-[#2C2C2E] bg-[#0A0A0C] text-[#A1A1A6] hover:text-[#F5F5F7]'
              }`}
            >
              {t.kit.customIsLed}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="block min-w-0">
              <span className="mb-1 block text-[11px] text-[#8E8E93]">{t.kit.customWs}</span>
              <input
                type="number"
                min={0}
                max={3200}
                step={10}
                disabled={Boolean(customVal.isLed)}
                value={customVal.isLed ? 0 : customVal.wattSeconds}
                onChange={(e) =>
                  onChangeCustomLight({
                    ...customVal,
                    wattSeconds: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className={`font-mono-tech ${inputHeight} w-full rounded-[7px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 text-[#F5F5F7] disabled:opacity-40 focus:border-[#F5F5F7] focus:outline-none`}
              />
            </label>
            <label className="block min-w-0">
              <span className="mb-1 block text-[11px] text-[#8E8E93]">{t.kit.customGn}</span>
              <input
                type="number"
                min={1}
                max={200}
                step={1}
                value={customVal.guideNumber50m}
                onChange={(e) =>
                  onChangeCustomLight({
                    ...customVal,
                    guideNumber50m: Math.max(1, Number(e.target.value) || 1),
                  })
                }
                className={`font-mono-tech ${inputHeight} w-full rounded-[7px] border border-[#2C2C2E] bg-[#0A0A0C] px-2.5 text-[#F5F5F7] focus:border-[#F5F5F7] focus:outline-none`}
              />
            </label>
          </div>
        </div>
      ) : null}

      {specLine ? (
        <p className="font-mono-tech text-[11px] leading-snug text-[#8E8E93]">{specLine}</p>
      ) : null}
    </div>
  );
}
