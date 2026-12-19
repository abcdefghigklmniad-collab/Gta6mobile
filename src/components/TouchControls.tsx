import { useRef, useState } from 'react';
import { CarFront, Flame, Users, Zap } from 'lucide-react';
import type { ControlInputState } from '../game/types';

interface TouchControlsProps {
  inVehicle: boolean;
  nearbyVehicle: boolean;
  onInput: (partial: Partial<ControlInputState>) => void;
  onToggleVehicle: () => void;
  onSwitchCharacter: () => void;
  onAction: () => void;
}

export function TouchControls({
  inVehicle,
  nearbyVehicle,
  onInput,
  onToggleVehicle,
  onSwitchCharacter,
  onAction,
}: TouchControlsProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const updateStick = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.4;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    onInput({
      moveX: dx / maxR,
      moveY: inVehicle ? 0 : -dy / maxR,
    });
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    onInput({ moveX: 0, moveY: inVehicle ? undefined : 0 });
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex items-end justify-between safe-area-pad">
      {/* Left virtual thumbstick */}
      <div className="mb-[114px] sm:mb-[128px] ml-1 pointer-events-auto">
        <div
          ref={padRef}
          onPointerDown={(e) => {
            pointerIdRef.current = e.pointerId;
            e.currentTarget.setPointerCapture(e.pointerId);
            updateStick(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (pointerIdRef.current === e.pointerId) {
              updateStick(e.clientX, e.clientY);
            }
          }}
          onPointerUp={resetStick}
          onPointerCancel={resetStick}
          className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full hud-surface touch-none flex items-center justify-center"
        >
          <div className="w-16 h-16 rounded-full border border-white/15" />
          <div
            className="absolute w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/85 shadow-md"
            style={{
              transform: `translate(${knob.x}px, ${knob.y}px)`,
            }}
          />
        </div>
      </div>

      {/* Right mobile action cluster */}
      <div className="pointer-events-auto flex flex-col items-end gap-2.5 mb-2 mr-1">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onSwitchCharacter();
            }}
            className="w-12 h-12 rounded-full hud-surface flex items-center justify-center text-white active:scale-95 transition-transform"
            aria-label="Switch Character"
          >
            <Users className="w-5 h-5" />
          </button>

          {(inVehicle || nearbyVehicle) && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onToggleVehicle();
              }}
              className="h-12 px-4 rounded-full bg-[#ff5e8e] text-white font-semibold text-xs flex items-center gap-1.5 shadow-lg active:scale-95 transition-transform whitespace-nowrap"
            >
              <CarFront className="w-4 h-4" />
              {inVehicle ? 'Exit' : 'Drive'}
            </button>
          )}

          <button
            type="button"
            onPointerDown={() => {
              onAction();
              onInput({ boost: true });
            }}
            onPointerUp={() => onInput({ boost: false })}
            onPointerCancel={() => onInput({ boost: false })}
            className="w-12 h-12 rounded-full bg-amber-400 text-[#140f1f] flex items-center justify-center shadow-lg active:scale-95 transition-transform"
            aria-label={inVehicle ? 'Boost' : 'Action'}
          >
            {inVehicle ? <Flame className="w-5 h-5" /> : <Zap className="w-5 h-5" />}
          </button>
        </div>

        {inVehicle && (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onPointerDown={() => onInput({ moveY: -1, brake: true })}
              onPointerUp={() => onInput({ moveY: 0, brake: false })}
              onPointerCancel={() => onInput({ moveY: 0, brake: false })}
              className="w-16 h-14 rounded-xl hud-surface text-xs font-bold tracking-wide text-rose-300 active:scale-95 transition-transform"
            >
              BRAKE
            </button>
            <button
              type="button"
              onPointerDown={() => onInput({ moveY: 1 })}
              onPointerUp={() => onInput({ moveY: 0 })}
              onPointerCancel={() => onInput({ moveY: 0 })}
              className="w-20 h-16 rounded-xl bg-emerald-400 text-[#110d1b] text-sm font-extrabold tracking-wide shadow-lg active:scale-95 transition-transform"
            >
              GAS
            </button>
          </div>
        )}

        {!inVehicle && (
          <button
            type="button"
            onPointerDown={() => onInput({ sprint: true })}
            onPointerUp={() => onInput({ sprint: false })}
            onPointerCancel={() => onInput({ sprint: false })}
            className="h-11 px-5 rounded-full hud-surface text-xs font-semibold tracking-wide text-white active:scale-95 transition-transform"
          >
            Hold Sprint
          </button>
        )}
      </div>
    </div>
  );
}
