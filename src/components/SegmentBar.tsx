interface SegmentBarProps {
  value: number; // 1..10
  max?: number;
  tone?: 'neutral' | 'pro' | 'caution' | 'warn';
  label?: string;
}

export function SegmentBar({ value, max = 10, tone = 'neutral', label }: SegmentBarProps) {
  const filled = Math.max(0, Math.min(max, Math.round(value)));
  const fillColor =
    tone === 'pro'
      ? 'bg-[#5CC994]'
      : tone === 'caution'
        ? 'bg-[#E09F5A]'
        : tone === 'warn'
          ? 'bg-[#E06C65]'
          : 'bg-[#F5F5F7]';

  return (
    <div className="flex items-center gap-2">
      {label ? <span className="w-24 shrink-0 text-[11px] text-[#A1A1A6]">{label}</span> : null}
      <div className="flex flex-1 items-center gap-[2px]" aria-label={`${value} out of ${max}`}>
        {Array.from({ length: max }).map((_, idx) => (
          <span
            key={idx}
            className={`h-[5px] flex-1 rounded-[1px] ${idx < filled ? fillColor : 'bg-[#232327]'}`}
          />
        ))}
      </div>
      <span className="font-mono-tech w-6 shrink-0 text-right text-[11px] text-[#A1A1A6]">{value}</span>
    </div>
  );
}
