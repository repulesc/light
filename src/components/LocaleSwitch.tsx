import { useAppState } from '../context/AppStateContext';

/**
 * Consistent monochrome top-right EN / HU language toggle rendered
 * identically across Atlas, Studio, Subjects, and Profile headers.
 */
export function LocaleSwitch() {
  const { locale, setLocale } = useAppState();

  return (
    <div
      className="font-mono-tech flex shrink-0 items-center gap-1 text-[11.5px] tracking-[0.06em]"
      role="group"
      aria-label="Language"
    >
      <button
        type="button"
        onClick={() => setLocale('en')}
        aria-pressed={locale === 'en'}
        className={
          locale === 'en'
            ? 'font-semibold text-[#F5F5F7]'
            : 'text-[#6E6E73] hover:text-[#A1A1A6]'
        }
      >
        EN
      </button>
      <span className="text-[#3A3A3E]" aria-hidden="true">
        /
      </span>
      <button
        type="button"
        onClick={() => setLocale('hu')}
        aria-pressed={locale === 'hu'}
        className={
          locale === 'hu'
            ? 'font-semibold text-[#F5F5F7]'
            : 'text-[#6E6E73] hover:text-[#A1A1A6]'
        }
      >
        HU
      </button>
    </div>
  );
}
