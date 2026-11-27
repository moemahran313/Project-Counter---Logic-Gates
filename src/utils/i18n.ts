export type UiLocale = 'en' | 'ar';
export type ManualLangMode = 'en' | 'dual' | 'ar';

const UI_LOCALE_KEY = 'bcd_project_ui_locale_v1';

export function readStoredLocale(): UiLocale {
  try {
    const val = window.localStorage.getItem(UI_LOCALE_KEY);
    return val === 'ar' ? 'ar' : 'en';
  } catch {
    return 'en';
  }
}

export function writeStoredLocale(locale: UiLocale): void {
  try {
    window.localStorage.setItem(UI_LOCALE_KEY, locale);
  } catch {
    // Ignore storage restrictions
  }
}
