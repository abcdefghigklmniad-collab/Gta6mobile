import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, Play, Map, Trophy } from 'lucide-react';
import { LeonidaEngine } from './game/engine';
import type { HudSnapshot, RadarFrameData, SavedProgress } from './game/types';
import { MISSIONS } from './game/worldData';
import { TitleOverlay } from './components/TitleOverlay';
import { GameHud } from './components/GameHud';
import { TouchControls } from './components/TouchControls';
import { WorldMapModal } from './components/WorldMapModal';

const STORAGE_KEY = 'leonida_nights_save_v1';

const DEFAULT_SAVE: SavedProgress = {
  cash: 12500,
  completedMissions: [],
  collectedIds: [],
  character: 'lucia',
  timeOfDay: 'sunset',
  muted: false,
  bestRunSec: null,
};

function loadSave(): SavedProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SAVE;
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    return {
      cash: typeof parsed.cash === 'number' ? parsed.cash : DEFAULT_SAVE.cash,
      completedMissions: Array.isArray(parsed.completedMissions) ? parsed.completedMissions : [],
      collectedIds: Array.isArray(parsed.collectedIds) ? parsed.collectedIds : [],
      character: parsed.character === 'jason' ? 'jason' : 'lucia',
      timeOfDay:
        parsed.timeOfDay === 'noon' || parsed.timeOfDay === 'night' ? parsed.timeOfDay : 'sunset',
      muted: Boolean(parsed.muted),
      bestRunSec: typeof parsed.bestRunSec === 'number' ? parsed.bestRunSec : null,
    };
  } catch {
    return DEFAULT_SAVE;
  }
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<LeonidaEngine | null>(null);
  const radarRef = useRef<RadarFrameData | null>(null);

  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [webglError, setWebglError] = useState(false);
  const [showTouch, setShowTouch] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(pointer: coarse)').matches : false
  );

  const handleSave = useCallback((p: SavedProgress) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
    } catch {
      // storage quota unavailable
    }
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    try {
      const save = loadSave();
      const engine = new LeonidaEngine(
        container,
        save,
        (snap) => setHud(snap),
        (radar) => {
          radarRef.current = radar;
        },
        handleSave
      );
      engineRef.current = engine;
    } catch {
      setWebglError(true);
    }

    return () => {
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, [handleSave]);

  // Global map shortcut (M)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyM' && hud?.mode === 'playing') {
        setMapOpen((prev) => !prev);
      } else if (e.code === 'Escape' && mapOpen) {
        setMapOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hud?.mode, mapOpen]);

  const engine = engineRef.current;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#110d1b]">
      {/* Isolated WebGL Viewport Container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Fallback Poster if WebGL fails */}
      {webglError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#110d1b]">
          <img
            src="/src/assets/images/leonida_sunset_poster_1797722866246.jpg"
            alt="Leonida coastal sunset boulevard"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
          <div className="relative z-10 p-6 rounded-xl hud-surface text-center max-w-md mx-4">
            <h1 className="font-display text-4xl font-bold text-amber-300">Leonida Nights</h1>
            <p className="text-sm text-white/85 mt-2">
              3D graphics could not initialize on this browser. Enable hardware acceleration or open on a WebGL-capable mobile or desktop device.
            </p>
          </div>
        </div>
      )}

      {/* Title Screen */}
      {hud && hud.mode === 'title' && (
        <TitleOverlay
          selectedCharacter={hud.character}
          completedCount={hud.completedMissions.length}
          totalChapters={MISSIONS.length}
          onSelectCharacter={(who) => engine?.switchCharacter(who)}
          onStart={() => engine?.start()}
        />
      )}

      {/* Playing HUD + Optional Touch Controls */}
      {hud && hud.mode === 'playing' && (
        <>
          <GameHud
            hud={hud}
            radarRef={radarRef}
            showTouch={showTouch}
            onToggleTouch={() => setShowTouch((v) => !v)}
            onPause={() => engine?.pause()}
            onOpenMap={() => setMapOpen(true)}
            onCycleTime={() => engine?.cycleTime()}
            onCycleRadio={() => engine?.cycleRadio()}
            onToggleMute={() => engine?.toggleMute()}
            onSwitchCharacter={() => engine?.switchCharacter()}
          />
          {showTouch && !mapOpen && (
            <TouchControls
              inVehicle={hud.inVehicle}
              nearbyVehicle={hud.nearbyVehicle}
              onInput={(p) => engine?.setTouchInput(p)}
              onToggleVehicle={() => engine?.toggleVehicle()}
              onSwitchCharacter={() => engine?.switchCharacter()}
              onAction={() => engine?.triggerAction()}
            />
          )}
        </>
      )}

      {/* Full Leonida World Map Modal */}
      {hud && mapOpen && (
        <WorldMapModal
          hud={hud}
          onClose={() => setMapOpen(false)}
          onSetWaypoint={(x, z, label) => engine?.setWaypoint(x, z, label)}
          onStartChapter={(idx) => engine?.startChapter(idx)}
        />
      )}

      {/* Pause Modal */}
      {hud && hud.mode === 'paused' && !mapOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/70">
          <div className="w-full max-w-sm rounded-xl hud-surface p-6 text-center space-y-4">
            <h2 className="font-display text-4xl font-bold tracking-wider text-white">Paused</h2>
            <p className="text-xs text-white/70">
              {hud.districtName} · ${hud.cash.toLocaleString()} · {hud.completedMissions.length}/{MISSIONS.length} Chapters
            </p>
            <div className="flex flex-col gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => engine?.resume()}
                className="w-full py-3 rounded-lg bg-[#ff5e8e] hover:bg-[#ff739c] text-white font-semibold flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4 fill-current" />
                Resume
              </button>
              <button
                type="button"
                onClick={() => setMapOpen(true)}
                className="w-full py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium flex items-center justify-center gap-2"
              >
                <Map className="w-4 h-4" />
                Leonida Map & Chapters
              </button>
              <button
                type="button"
                onClick={() => engine?.restart()}
                className="w-full py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                Respawn on Ocean Drive
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Wasted Modal */}
      {hud && hud.mode === 'wasted' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/78">
          <div className="w-full max-w-sm rounded-xl hud-surface p-6 text-center space-y-4">
            <h2 className="font-display text-5xl font-extrabold tracking-widest text-rose-400">
              BUSTED
            </h2>
            <p className="text-xs text-white/75">
              Heat caught up with {hud.character === 'lucia' ? 'Lucia' : 'Jason'} in {hud.districtName}.
            </p>
            <button
              type="button"
              onClick={() => engine?.restart()}
              className="w-full py-3 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-semibold flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              Try Again
            </button>
          </div>
        </div>
      )}

      {/* Victory Modal */}
      {hud && hud.mode === 'victory' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/78">
          <div className="w-full max-w-sm rounded-xl hud-surface p-6 text-center space-y-4">
            <Trophy className="w-10 h-10 text-amber-300 mx-auto" />
            <h2 className="font-display text-4xl font-extrabold tracking-wide text-amber-300">
              Leonida Cleared
            </h2>
            <p className="text-xs text-white/80">
              All {MISSIONS.length} chapters completed · Cash{' '}
              <span className="font-mono-num text-emerald-300">${hud.cash.toLocaleString()}</span> · Stashes{' '}
              <span className="font-mono-num">
                {hud.collectedIds.length}/{hud.totalCollectibles}
              </span>
            </p>
            <div className="flex flex-col gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => engine?.resume()}
                className="w-full py-3 rounded-lg bg-[#ff5e8e] text-white font-semibold"
              >
                Continue Free Roam
              </button>
              <button
                type="button"
                onClick={() => engine?.startChapter(0)}
                className="w-full py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium"
              >
                Replay Chapter 1
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
