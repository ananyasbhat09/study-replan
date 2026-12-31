// Remembers if the student chose dark or light mode. It has its own place in
// localStorage, so "Clear all data" does not change it.

export const THEME_KEY = "canitake-theme";

// Returns "dark", "light" or null. null means "follow the device".
export function loadTheme() {
  try {
    const theme = window.localStorage.getItem(THEME_KEY);
    return ["dark", "light"].includes(theme) ? theme : null;
  } catch {
    return null;
  }
}

export function saveTheme(theme) {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // The browser blocks saving. The choice still works until the page closes.
  }
}

// layout.js puts this small script at the top of the page. It runs before the
// browser draws anything, so the wrong mode is never shown. The colours for
// data-theme are in app/globals.css.
export const THEME_SCRIPT = `try {
  const theme = localStorage.getItem("${THEME_KEY}");
  if (theme === "dark" || theme === "light") {
    document.documentElement.dataset.theme = theme;
  }
} catch {}`;
