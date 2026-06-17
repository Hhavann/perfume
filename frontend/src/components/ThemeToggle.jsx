import { useTheme } from '../context/ThemeContext';

/**
 * ThemeToggle — Sun / Moon icon button.
 * Renders a circular icon-only button that switches between Light and Dark themes.
 * Designed to look premium and match other navbar icons.
 */
export default function ThemeToggle({ style = {}, className = "nav-icon-btn" }) {
  const { theme, toggleTheme } = useTheme();
  const isLight = theme === 'light';

  return (
    <button
      id="theme-toggle"
      className={className}
      onClick={toggleTheme}
      aria-label={isLight ? 'Switch to Dark Theme' : 'Switch to Light Theme'}
      title={isLight ? 'Switch to Dark Theme' : 'Switch to Light Theme'}
      style={{
        ...style,
      }}
    >
      {isLight ? (
        /* Moon icon – switch to dark */
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      ) : (
        /* Sun icon – switch to light */
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="5" />
          <line x1="12" y1="1" x2="12" y2="3" />
          <line x1="12" y1="21" x2="12" y2="23" />
          <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
          <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
          <line x1="1" y1="12" x2="3" y2="12" />
          <line x1="21" y1="12" x2="23" y2="12" />
          <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
          <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
        </svg>
      )}
    </button>
  );
}

