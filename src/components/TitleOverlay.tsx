import { Play } from 'lucide-react';
import type { CharacterId } from '../game/types';
import { CHARACTERS } from '../game/worldData';

interface TitleOverlayProps {
  selectedCharacter: CharacterId;
  completedCount: number;
  totalChapters: number;
  onSelectCharacter: (who: CharacterId) => void;
  onStart: () => void;
}

export function TitleOverlay({
  selectedCharacter,
  completedCount,
  totalChapters,
  onSelectCharacter,
  onStart,
}: TitleOverlayProps) {
  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between safe-area-pad pointer-events-none bg-gradient-to-t from-[#110d1b]/80 via-transparent to-[#110d1b]/45">
      {/* Subtle top row */}
      <div className="flex items-center justify-between text-xs text-white/80">
        <span>Leonida Open World</span>
        <span className="font-mono-num">
          {completedCount}/{totalChapters} Chapters
        </span>
      </div>

      {/* Main Title Lockup over calm negative space */}
      <div className="max-w-xl space-y-5 mb-4 sm:mb-8">
        <svg
          viewBox="0 0 560 150"
          className="w-[300px] sm:w-[440px] h-auto drop-shadow-[0_10px_28px_rgba(0,0,0,0.65)]"
          role="img"
          aria-label="Leonida Nights"
        >
          <defs>
            <linearGradient id="lnSun" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ffe58f" />
              <stop offset="48%" stopColor="#ff8a65" />
              <stop offset="100%" stopColor="#e84a72" />
            </linearGradient>
            <linearGradient id="lnPalm" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#2dd4bf" />
              <stop offset="100%" stopColor="#ff5e8e" />
            </linearGradient>
          </defs>
          <text
            x="4"
            y="84"
            fontFamily="Barlow Condensed, sans-serif"
            fontWeight="800"
            fontStyle="italic"
            fontSize="94"
            letterSpacing="2"
            fill="url(#lnSun)"
            stroke="#140f1f"
            strokeWidth="4"
            paintOrder="stroke"
          >
            LEONIDA
          </text>
          <rect x="6" y="96" width="245" height="5" rx="2.5" fill="url(#lnPalm)" />
          <text
            x="265"
            y="132"
            fontFamily="Barlow Condensed, sans-serif"
            fontWeight="700"
            fontSize="54"
            letterSpacing="10"
            fill="#ffffff"
            stroke="#140f1f"
            strokeWidth="3"
            paintOrder="stroke"
          >
            NIGHTS
          </text>
        </svg>

        {/* Character Selector */}
        <div className="pointer-events-auto flex items-center gap-2">
          {(['lucia', 'jason'] as CharacterId[]).map((id) => {
            const p = CHARACTERS[id];
            const active = selectedCharacter === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectCharacter(id)}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white text-[#140f1f]'
                    : 'hud-surface text-white/85 hover:text-white'
                }`}
              >
                {p.name} · {p.role}
              </button>
            );
          })}
        </div>

        {/* Single Primary Start CTA */}
        <div className="pointer-events-auto flex items-center gap-4">
          <button
            type="button"
            onClick={onStart}
            className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-lg bg-[#ff5e8e] hover:bg-[#ff739c] text-white font-display text-2xl font-bold tracking-wider shadow-xl transition-transform active:scale-95 whitespace-nowrap"
          >
            <Play className="w-5 h-5 fill-current" />
            PLAY
          </button>
        </div>

        {/* Flat Single-Line Control Hint */}
        <p className="text-xs text-white/80 tracking-wide">
          WASD / Stick Move · E Drive / Exit · Q Switch Lucia/Jason · Space Drift · F Boost · M Map
        </p>
      </div>
    </div>
  );
}
