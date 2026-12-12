export const progressKey = "chinese-revision.v5";
export const migratedKey = progressKey + ".migrated";
export const themeKey = "chinese-revision.theme";
export const hanFontKey = "chinese-revision.han-font";
export type HanFont = "hei" | "song";
type Theme = "dark" | "light";
export const isTheme = (value: unknown): value is Theme => value === "dark" || value === "light";

export function previousSave() {
  for (const key of ["chinese-revision.v4", "chinese-revision.v3", "chinese-revision.v2"]) {
    const previous = localStorage.getItem(key);
    if (previous !== null || localStorage.getItem(key + ".migrated") !== null) return previous;
  }
  return localStorage.getItem("chinese-revision.v1");
}

export function readTheme(): Theme | null {
  try {
    const value = localStorage.getItem(themeKey);
    if (isTheme(value)) return value;
    if (localStorage.getItem(migratedKey) !== null) return null;
    const legacy = JSON.parse(previousSave() ?? "null")?.theme;
    return isTheme(legacy) ? legacy : null;
  } catch {
    return null;
  }
}
export function readHanFont(): HanFont {
  try {
    return localStorage.getItem(hanFontKey) === "song" ? "song" : "hei";
  } catch {
    return "hei";
  }
}

function savePreference(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function saveTheme(value: Theme) {
  return savePreference(themeKey, value);
}

export function saveHanFont(value: HanFont) {
  return savePreference(hanFontKey, value);
}
