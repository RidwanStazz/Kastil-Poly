import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import {
  BOARD_THEME_ORDER,
  BOARD_THEMES,
  BOARD_VIEW_STORAGE_KEY,
  BoardThemeDef,
  BoardViewMode,
  getThemedBuildingLabel,
  getThemedColorGroup,
  getThemedTileCopy,
  isValidThemeId,
  THEME_STORAGE_KEY,
  ThemeId,
} from '../data/boardThemes';
import type { BuildingLevel, ColorGroupId } from '../data/boardData';
import type { Language } from './LanguageContext';

interface ThemeContextValue {
  themeId: ThemeId;
  theme: BoardThemeDef;
  setThemeId: (id: ThemeId) => void;
  boardViewMode: BoardViewMode;
  setBoardViewMode: (mode: BoardViewMode) => void;
  toggleBoardViewMode: () => void;
  getTileName: (tileIndex: number, language: Language) => { name: string; shortName: string };
  getGroupMeta: (groupId: ColorGroupId, language: Language) => { hex: string; label: string };
  getBuildingLabel: (level: BuildingLevel, language: Language) => { label: string; short: string };
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function loadInitialTheme(): ThemeId {
  if (typeof window === 'undefined') return 'world_tour';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isValidThemeId(saved)) return saved;
  } catch {
    // Ignore storage read error
  }
  return 'world_tour';
}

function loadInitialBoardView(): BoardViewMode {
  if (typeof window === 'undefined') return '3d';
  try {
    const saved = window.localStorage.getItem(BOARD_VIEW_STORAGE_KEY);
    if (saved === '2d' || saved === '3d') return saved;
  } catch {
    // Ignore storage read error
  }
  return '3d';
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [themeId, setThemeIdState] = useState<ThemeId>(loadInitialTheme);
  const [boardViewMode, setBoardViewModeState] = useState<BoardViewMode>(loadInitialBoardView);

  const setThemeId = useCallback((id: ThemeId) => {
    setThemeIdState(id);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, id);
    } catch {
      // Ignore storage write error
    }
  }, []);

  const setBoardViewMode = useCallback((mode: BoardViewMode) => {
    setBoardViewModeState(mode);
    try {
      window.localStorage.setItem(BOARD_VIEW_STORAGE_KEY, mode);
    } catch {
      // Ignore storage write error
    }
  }, []);

  const toggleBoardViewMode = useCallback(() => {
    setBoardViewModeState((prev) => {
      const next: BoardViewMode = prev === '3d' ? '2d' : '3d';
      try {
        window.localStorage.setItem(BOARD_VIEW_STORAGE_KEY, next);
      } catch {
        // Ignore storage write error
      }
      return next;
    });
  }, []);

  const theme = BOARD_THEMES[themeId] ?? BOARD_THEMES.world_tour;

  const getTileName = useCallback(
    (tileIndex: number, language: Language) => getThemedTileCopy(themeId, tileIndex, language),
    [themeId]
  );

  const getGroupMeta = useCallback(
    (groupId: ColorGroupId, language: Language) => getThemedColorGroup(themeId, groupId, language),
    [themeId]
  );

  const getBuildingLabel = useCallback(
    (level: BuildingLevel, language: Language) => getThemedBuildingLabel(themeId, level, language),
    [themeId]
  );

  const value = useMemo(
    () => ({
      themeId,
      theme,
      setThemeId,
      boardViewMode,
      setBoardViewMode,
      toggleBoardViewMode,
      getTileName,
      getGroupMeta,
      getBuildingLabel,
    }),
    [
      themeId,
      theme,
      setThemeId,
      boardViewMode,
      setBoardViewMode,
      toggleBoardViewMode,
      getTileName,
      getGroupMeta,
      getBuildingLabel,
    ]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}

export { BOARD_THEME_ORDER, BOARD_THEMES };
