import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

/**
 * Always-visible light/dark toggle for the Navbar.
 * Uses the existing ThemeContext (theme + toggleTheme) — the choice is
 * persisted by the provider to localStorage ('theme').
 * Shows a Sun in dark mode (tap for light) and a Moon in light mode
 * (tap for dark), so the icon always shows where you'll go.
 */
function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="btn-press shrink-0 w-11 h-11 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center border border-palm-900/10 dark:border-white/15 bg-cream-100/80 dark:bg-white/10 text-gold-600 dark:text-gold-400 hover:text-gold-500 dark:hover:text-gold-300 hover:bg-cream-200 dark:hover:bg-white/20 shadow-soft transition-all duration-300"
    >
      {isDark ? <Sun size={20} /> : <Moon size={20} />}
    </button>
  );
}

export default ThemeToggle;
