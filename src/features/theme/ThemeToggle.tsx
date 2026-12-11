import { useTranslation } from 'react-i18next';
import { MoonIcon, SunIcon } from '../ui/icons';
import type { Theme } from './useTheme';

interface ThemeToggleProps {
  readonly theme: Theme;
  readonly onToggle: () => void;
}

/** A single sun/moon icon button that toggles between light and dark. */
export function ThemeToggle({ theme, onToggle }: ThemeToggleProps): JSX.Element {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      className="icon-btn"
      onClick={onToggle}
      aria-label={t('theme.toggle')}
      title={t('theme.toggle')}
    >
      {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}
