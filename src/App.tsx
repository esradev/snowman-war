/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { GameOverModal } from './components/GameOverModal';
import { GameTour, TOUR_DONE_KEY } from './components/GameTour';
import { HudOverlay } from './components/HudOverlay';
import { LanguageSelector } from './components/LanguageSelector';
import { LevelCompleteModal } from './components/LevelCompleteModal';
import { LevelRoadmapModal } from './components/LevelRoadmapModal';
import { SettingsModal } from './components/SettingsModal';
import { TitleScreen } from './components/TitleScreen';
import {
  TRANSLATIONS,
  isRtl,
  loadSavedLanguage,
  saveLanguage,
  type Language,
} from './game/i18n';
import {
  LEVELS,
  loadProgress,
  saveProgress,
  type LevelProgress,
} from './game/levels';
import type { HudSnapshot } from './game/types';
import { Frosthole3DEngine } from './game3d/engine3d';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<Frosthole3DEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [tourOpen, setTourOpen] = useState(false);
  const [roadmapOpen, setRoadmapOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [progress, setProgress] = useState<LevelProgress>(() => loadProgress());

  const [savedLang, setSavedLang] = useState<Language | null>(() => loadSavedLanguage());
  const [langPickerOpen, setLangPickerOpen] = useState<boolean>(() => loadSavedLanguage() === null);
  const lang: Language = savedLang ?? 'en';

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    const engine = new Frosthole3DEngine(
      container,
      (snapshot) => {
        setHud(snapshot);
      },
      (completedLevelId, starsEarned) => {
        setProgress((prev) => {
          const prevStars = prev.starsByLevel[completedLevelId] ?? 0;
          const next: LevelProgress = {
            highestUnlocked: Math.min(
              LEVELS.length,
              Math.max(prev.highestUnlocked, completedLevelId + 1)
            ),
            starsByLevel: {
              ...prev.starsByLevel,
              [completedLevelId]: Math.max(prevStars, starsEarned),
            },
          };
          saveProgress(next);
          return next;
        });
      }
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = isRtl(lang) ? 'rtl' : 'ltr';
    document.title = TRANSLATIONS[lang].appTitle;
  }, [lang]);

  useEffect(() => {
    const overlayBlocking = langPickerOpen || roadmapOpen || settingsOpen;
    engineRef.current?.setTitleStartBlocked(overlayBlocking);
    if (overlayBlocking || tourOpen) {
      engineRef.current?.setTourPaused(true);
    } else {
      engineRef.current?.setTourPaused(false);
    }
  }, [langPickerOpen, roadmapOpen, settingsOpen, tourOpen]);

  const handleSelectLanguage = (nextLang: Language) => {
    setSavedLang(nextLang);
    saveLanguage(nextLang);
    setLangPickerOpen(false);
  };

  const openLanguagePicker = () => {
    setLangPickerOpen(true);
  };

  const openSettings = () => {
    setTourOpen(false);
    setSettingsOpen(true);
  };

  const openRoadmap = () => {
    setSettingsOpen(false);
    setTourOpen(false);
    setRoadmapOpen(true);
  };

  const openTour = () => {
    setSettingsOpen(false);
    if (hud?.mode === 'PAUSED') engineRef.current?.togglePause();
    engineRef.current?.setTourPaused(true);
    setTourOpen(true);
  };

  const closeTour = () => {
    setTourOpen(false);
    if (!langPickerOpen && !roadmapOpen && !settingsOpen) {
      engineRef.current?.setTourPaused(false);
    }
    try {
      localStorage.setItem(TOUR_DONE_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  const maybeStartTour = () => {
    let seen = false;
    try {
      seen = localStorage.getItem(TOUR_DONE_KEY) === '1';
    } catch {
      seen = false;
    }
    if (!seen) {
      window.setTimeout(() => openTour(), 120);
    }
  };

  const handleStart = (levelId?: number) => {
    setRoadmapOpen(false);
    setSettingsOpen(false);
    engineRef.current?.startGame(levelId);
    maybeStartTour();
  };

  const handlePreviewLevel = (levelId: number) => {
    if (hud?.mode === 'TITLE_MENU') {
      engineRef.current?.previewLevel(levelId);
    }
  };

  const currentLevelId = hud?.levelId ?? 1;

  return (
    <main className="relative h-full w-full overflow-hidden bg-[#0a1822]">
      {/* Dedicated isolated container for Three.js WebGL canvas */}
      <div
        ref={mountRef}
        className="h-full w-full"
        aria-label={TRANSLATIONS[lang].worldAria}
      />

      {hud?.mode === 'TITLE_MENU' && !langPickerOpen && !roadmapOpen && (
        <TitleScreen
          lang={lang}
          currentLevelId={currentLevelId}
          character={hud.character}
          stats={hud.stats}
          onSelectCharacter={(gender) => engineRef.current?.setCharacter(gender)}
          onStart={() => handleStart(currentLevelId)}
          onOpenRoadmap={openRoadmap}
          onOpenLanguage={openLanguagePicker}
        />
      )}

      {hud && (hud.mode === 'PLAYING' || hud.mode === 'PAUSED') && (
        <HudOverlay
          lang={lang}
          hud={hud}
          onSelectTool={(tool) => engineRef.current?.selectTool(tool)}
          onTogglePause={() => {
            if (settingsOpen) setSettingsOpen(false);
            else openSettings();
          }}
          onPrimaryAction={() => engineRef.current?.triggerPrimaryAction()}
          onAttack={() => engineRef.current?.triggerAttack()}
          onRotateWall={() => engineRef.current?.rotateBuild()}
          onToggleTorch={() => engineRef.current?.toggleTorch()}
          onRemoveNearest={() => engineRef.current?.triggerRemoveNearest()}
          onOpenSettings={openSettings}
          onMoveVector={(x, y) => engineRef.current?.setMoveVector(x, y)}
        />
      )}

      {(settingsOpen || hud?.mode === 'PAUSED') && hud && (hud.mode === 'PLAYING' || hud.mode === 'PAUSED') && !langPickerOpen && !roadmapOpen && (
        <SettingsModal
          lang={lang}
          muted={hud.muted}
          onSelectLanguage={(l) => {
            setSavedLang(l);
            saveLanguage(l);
          }}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onOpenGuide={openTour}
          onOpenRoadmap={openRoadmap}
          onRestart={() => handleStart(hud.levelId)}
          onResume={() => {
            setSettingsOpen(false);
            if (hud.mode === 'PAUSED') engineRef.current?.togglePause();
          }}
        />
      )}

      <GameTour
        lang={lang}
        open={tourOpen && !langPickerOpen && !roadmapOpen && !settingsOpen && hud?.mode === 'PLAYING'}
        onClose={closeTour}
      />

      {hud?.mode === 'LEVEL_COMPLETE' && !langPickerOpen && !roadmapOpen && (
        <LevelCompleteModal
          lang={lang}
          levelId={hud.levelId}
          stars={hud.levelStarsEarned}
          hasNext={hud.levelHasNext}
          stats={hud.stats}
          onNextLevel={() => handleStart(hud.levelId + 1)}
          onReplay={() => handleStart(hud.levelId)}
          onOpenRoadmap={openRoadmap}
        />
      )}

      {hud?.mode === 'GAME_OVER' && !langPickerOpen && !roadmapOpen && (
        <GameOverModal
          lang={lang}
          reasonKey={hud.gameOverReasonKey}
          stats={hud.stats}
          onRestart={() => handleStart(hud.levelId)}
          onOpenRoadmap={openRoadmap}
        />
      )}

      {roadmapOpen && !langPickerOpen && (
        <LevelRoadmapModal
          lang={lang}
          currentLevelId={currentLevelId}
          progress={progress}
          onSelectLevel={handlePreviewLevel}
          onPlayLevel={(id) => handleStart(id)}
          onClose={() => setRoadmapOpen(false)}
        />
      )}

      {langPickerOpen && (
        <LanguageSelector current={savedLang} onSelect={handleSelectLanguage} />
      )}
    </main>
  );
}
