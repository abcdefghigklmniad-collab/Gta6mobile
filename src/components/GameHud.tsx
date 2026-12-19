import {
  Map,
  Moon,
  Pause,
  Radio,
  Smartphone,
  Star,
  Sun,
  Sunset,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { HudSnapshot, RadarFrameData } from '../game/types';
import { CHARACTERS } from '../game/worldData';
import { MinimapRadar } from './MinimapRadar';

interface GameHudProps {
  hud: HudSnapshot;
  radarRef: React.MutableRefObject<RadarFrameData | null>;
  showTouch: boolean;
  onToggleTouch: () => void;
  onPause: () => void;
  onOpenMap: () => void;
  onCycleTime: () => void;
  onCycleRadio: () => void;
  onToggleMute: () => void;
  onSwitchCharacter: () => void;
}

export function GameHud({
  hud,
  radarRef,
  showTouch,
  onToggleTouch,
  onPause,
  onOpenMap,
  onCycleTime,
  onCycleRadio,
  onToggleMute,
  onSwitchCharacter,
}: GameHudProps) {
  const char = CHARACTERS[hud.character];
  const TimeIcon = hud.timeOfDay === 'sunset' ? Sunset : hud.timeOfDay === 'noon' ? Sun : Moon;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between safe-area-pad">
      {/* TOP PERIMETER */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-Left: Protagonist Status & Wanted Stars */}
        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={onSwitchCharacter}
            className="pointer-events-auto flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hud-surface active:scale-95 transition-transform"
            title="Switch protagonist (Q)"
          >
            <div
              className="w-7 h-7 rounded-md flex items-center justify-center font-display text-sm font-extrabold text-white"
              style={{ backgroundColor: char.accent }}
            >
              {char.name[0]}
            </div>
            <div className="text-left min-w-[104px]">
              <div className="flex items-center justify-between text-[11px] font-semibold leading-none mb-1">
                <span>{char.name}</span>
                <span className="text-[10px] text-white/55 font-mono-num">Q</span>
              </div>
              <div className="h-1.5 w-full bg-white/15 rounded-full overflow-hidden mb-1">
                <div
                  className="h-full bg-emerald-400 transition-all duration-150"
                  style={{ width: `${Math.max(0, Math.min(100, (hud.health / hud.maxHealth) * 100))}%` }}
                />
              </div>
              <div className="h-1 w-full bg-white/15 rounded-full overflow-hidden">
                <div
                  className="h-full bg-sky-400 transition-all duration-150"
                  style={{ width: `${Math.max(0, Math.min(100, (hud.armor / hud.maxArmor) * 100))}%` }}
                />
              </div>
            </div>
          </button>

          {/* Wanted Stars */}
          {hud.wantedVisible && (
            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg hud-surface w-fit">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  className={`w-3.5 h-3.5 ${
                    s <= hud.wantedStars
                      ? 'text-amber-400 fill-amber-400'
                      : 'text-white/20'
                  }`}
                />
              ))}
              {hud.wantedHeat < 0.9 && (
                <span className="ml-1 text-[10px] text-sky-300 font-medium">Cooling</span>
              )}
            </div>
          )}
        </div>

        {/* Top-Right: Cash & Compact Utility Strip */}
        <div className="flex flex-col items-end gap-1.5">
          <div className="px-3 py-1 rounded-lg hud-surface font-mono-num text-base sm:text-lg font-bold text-emerald-300 leading-none">
            ${hud.cash.toLocaleString()}
          </div>

          <div className="pointer-events-auto flex items-center gap-1">
            <button
              type="button"
              onClick={onCycleRadio}
              className="h-8 px-2 rounded-lg hud-surface text-white/90 hover:text-white flex items-center gap-1.5 text-[11px] font-medium whitespace-nowrap"
              title="Switch Radio (R)"
            >
              <Radio className="w-3.5 h-3.5 text-[#ff6b9d]" />
              <span className="hidden sm:inline">{hud.radioName}</span>
            </button>
            <button
              type="button"
              onClick={onCycleTime}
              className="w-8 h-8 rounded-lg hud-surface text-amber-300 flex items-center justify-center"
              title="Time of Day (T)"
              aria-label="Switch time of day"
            >
              <TimeIcon className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onToggleTouch}
              className={`w-8 h-8 rounded-lg hud-surface flex items-center justify-center ${
                showTouch ? 'text-teal-300' : 'text-white/60'
              }`}
              title="Toggle mobile touch controls"
              aria-label="Toggle touch controls"
            >
              <Smartphone className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="w-8 h-8 rounded-lg hud-surface text-white/85 flex items-center justify-center"
              title="Toggle Audio"
              aria-label="Toggle mute"
            >
              {hud.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={onOpenMap}
              className="w-8 h-8 rounded-lg hud-surface text-white/85 flex items-center justify-center"
              title="Map (M)"
              aria-label="Open map"
            >
              <Map className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onPause}
              className="w-8 h-8 rounded-lg hud-surface text-white/85 flex items-center justify-center"
              title="Pause (Esc)"
              aria-label="Pause"
            >
              <Pause className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* CENTER-TOP: Transient Mission / District Banner */}
      {hud.bannerText && (
        <div className="self-center mt-2 mb-auto px-5 py-2.5 rounded-lg hud-surface-warm text-center max-w-md shadow-xl">
          <div
            className={`font-display text-xl sm:text-2xl font-bold tracking-wide leading-tight ${
              hud.bannerTone === 'red'
                ? 'text-rose-400'
                : hud.bannerTone === 'cyan'
                  ? 'text-teal-300'
                  : hud.bannerTone === 'pink'
                    ? 'text-[#ff7aa2]'
                    : 'text-amber-300'
            }`}
          >
            {hud.bannerText}
          </div>
          {hud.bannerSub && (
            <div className="text-xs text-white/85 mt-0.5">{hud.bannerSub}</div>
          )}
        </div>
      )}

      {/* BOTTOM PERIMETER */}
      <div className="flex items-end justify-between gap-3">
        {/* Bottom-Left: Rotating Minimap Radar */}
        <MinimapRadar
          radarRef={radarRef}
          districtName={hud.districtName}
          onOpenMap={onOpenMap}
        />

        {/* Bottom-Right: Mission Objective + Speedometer (hidden only when touch controls cover corner) */}
        <div className={`flex flex-col items-end gap-1.5 ${showTouch ? 'mb-[118px] sm:mb-[132px]' : ''}`}>
          {hud.inVehicle && (
            <div className="px-3 py-1.5 rounded-lg hud-surface flex items-center gap-3">
              <div className="text-right">
                <div className="font-mono-num text-2xl font-bold leading-none text-white">
                  {hud.speedMph}
                </div>
                <div className="text-[9px] tracking-widest text-white/55">MPH</div>
              </div>
              <div className="w-16">
                <div className="text-[10px] text-white/80 truncate mb-1">{hud.vehicleName}</div>
                <div className="h-1.5 bg-white/15 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-400 transition-all duration-100"
                    style={{ width: `${Math.round(hud.boostCharge * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {!hud.inVehicle && hud.nearbyVehicle && !showTouch && (
            <div className="px-3 py-1 rounded-lg bg-[#ff5e8e] text-white text-xs font-semibold">
              Press E to Drive
            </div>
          )}

          {/* Compact Mission Tracker */}
          <div className="px-3 py-2 rounded-lg hud-surface max-w-[230px] text-right">
            <div className="flex items-center justify-end gap-2 text-[10px] text-amber-300 font-semibold">
              <span>{hud.missionChapter}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">{hud.missionDistance}m</span>
              {hud.missionTimerSec !== null && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num text-rose-300">{hud.missionTimerSec}s</span>
                </>
              )}
            </div>
            <div className="text-xs font-semibold text-white truncate">{hud.missionObjective}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
