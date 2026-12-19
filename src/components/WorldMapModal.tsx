import { MapPin, Navigation, X, Check } from 'lucide-react';
import type { HudSnapshot } from '../game/types';
import { DISTRICTS, LAND_MASSES, MISSIONS, ROADS } from '../game/worldData';

interface WorldMapModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onSetWaypoint: (x: number | null, z: number | null, label: string | null) => void;
  onStartChapter: (index: number) => void;
}

const MAP_MIN_X = -245;
const MAP_MAX_X = 160;
const MAP_MIN_Z = -255;
const MAP_MAX_Z = 235;

function toPct(x: number, z: number) {
  return {
    left: ((x - MAP_MIN_X) / (MAP_MAX_X - MAP_MIN_X)) * 100,
    top: ((z - MAP_MIN_Z) / (MAP_MAX_Z - MAP_MIN_Z)) * 100,
  };
}

export function WorldMapModal({
  hud,
  onClose,
  onSetWaypoint,
  onStartChapter,
}: WorldMapModalProps) {
  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const nz = (e.clientY - rect.top) / rect.height;
    const wx = MAP_MIN_X + nx * (MAP_MAX_X - MAP_MIN_X);
    const wz = MAP_MIN_Z + nz * (MAP_MAX_Z - MAP_MIN_Z);
    onSetWaypoint(wx, wz, 'Custom GPS Pin');
  };

  const playerPos = toPct(hud.playerX, hud.playerZ);
  const wpPos = hud.waypointX !== null && hud.waypointZ !== null ? toPct(hud.waypointX, hud.waypointZ) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
      <div className="w-full max-w-4xl max-h-[90vh] rounded-xl hud-surface overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-wide text-white leading-none">
              State of Leonida Map
            </h2>
            <p className="text-xs text-white/65 mt-1">
              Click anywhere to set a GPS pin · {hud.collectedIds.length}/{hud.totalCollectibles} stashes found
            </p>
          </div>
          <div className="flex items-center gap-2">
            {hud.waypointX !== null && (
              <button
                type="button"
                onClick={() => onSetWaypoint(null, null, null)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/20 text-white whitespace-nowrap"
              >
                Clear Pin
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white"
              aria-label="Close Map"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
          {/* Interactive Map Canvas */}
          <div className="md:col-span-7 relative min-h-[280px] bg-[#0b394d] cursor-crosshair overflow-hidden" onClick={handleMapClick}>
            {/* Land masses */}
            {LAND_MASSES.map((m, idx) => {
              const tl = toPct(m.cx - m.hw, m.cz - m.hd);
              const br = toPct(m.cx + m.hw, m.cz + m.hd);
              return (
                <div
                  key={idx}
                  className="absolute bg-[#2d4a3a] border border-[#b8a274]/40"
                  style={{
                    left: `${tl.left}%`,
                    top: `${tl.top}%`,
                    width: `${br.left - tl.left}%`,
                    height: `${br.top - tl.top}%`,
                  }}
                />
              );
            })}

            {/* Roads */}
            {ROADS.map((r, i) => {
              if (r.axis === 'z') {
                const p1 = toPct(r.pos, r.from);
                const p2 = toPct(r.pos, r.to);
                return (
                  <div
                    key={i}
                    className={`absolute ${r.bridge ? 'bg-amber-300/75' : 'bg-slate-400/65'}`}
                    style={{
                      left: `${p1.left - 0.6}%`,
                      top: `${p1.top}%`,
                      width: '1.2%',
                      height: `${p2.top - p1.top}%`,
                    }}
                  />
                );
              }
              const p1 = toPct(r.from, r.pos);
              const p2 = toPct(r.to, r.pos);
              return (
                <div
                  key={i}
                  className="absolute bg-slate-400/65"
                  style={{
                    left: `${p1.left}%`,
                    top: `${p1.top - 0.6}%`,
                    width: `${p2.left - p1.left}%`,
                    height: '1.2%',
                  }}
                />
              );
            })}

            {/* District Labels */}
            {DISTRICTS.map((d) => {
              const p = toPct(d.centerX, d.centerZ);
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSetWaypoint(d.centerX, d.centerZ, d.name);
                  }}
                  style={{ left: `${p.left}%`, top: `${p.top}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 px-2 py-0.5 rounded bg-black/65 hover:bg-black/85 text-[10px] font-semibold whitespace-nowrap border border-white/15"
                >
                  <span style={{ color: d.color }}>{d.name}</span>
                </button>
              );
            })}

            {/* Waypoint Pin */}
            {wpPos && (
              <div
                style={{ left: `${wpPos.left}%`, top: `${wpPos.top}%` }}
                className="absolute -translate-x-1/2 -translate-y-full text-teal-300 drop-shadow"
              >
                <MapPin className="w-5 h-5 fill-teal-300/30" />
              </div>
            )}

            {/* Player Arrow */}
            <div
              style={{ left: `${playerPos.left}%`, top: `${playerPos.top}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-white text-[#110d1b] flex items-center justify-center shadow-lg"
            >
              <Navigation className="w-3 h-3 fill-current" />
            </div>
          </div>

          {/* Chapters & Districts Drawer */}
          <div className="md:col-span-5 p-4 overflow-y-auto space-y-4 border-t md:border-t-0 md:border-l border-white/10">
            <div>
              <h3 className="text-xs font-semibold text-white/60 mb-2">Story Chapters</h3>
              <div className="space-y-1.5">
                {MISSIONS.map((m, idx) => {
                  const done = hud.completedMissions.includes(m.id);
                  const active = hud.missionIndex === idx && !done;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        onStartChapter(idx);
                        onClose();
                      }}
                      className={`w-full text-left p-2.5 rounded-lg border transition-colors ${
                        active
                          ? 'bg-amber-400/15 border-amber-300/50'
                          : 'bg-white/5 hover:bg-white/10 border-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-white truncate">
                          {m.chapter}: {m.title}
                        </span>
                        <span className="text-[10px] font-mono-num text-amber-300 shrink-0 flex items-center gap-1">
                          {done ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-400" />
                              Done
                            </>
                          ) : (
                            `$${(m.reward / 1000).toFixed(0)}k`
                          )}
                        </span>
                      </div>
                      <p className="text-[11px] text-white/65 mt-0.5 line-clamp-1">{m.briefing}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-white/60 mb-2">Districts</h3>
              <div className="grid grid-cols-2 gap-1.5">
                {DISTRICTS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      onSetWaypoint(d.centerX, d.centerZ, d.name);
                      onClose();
                    }}
                    className="p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-left"
                  >
                    <div className="text-[11px] font-semibold truncate" style={{ color: d.color }}>
                      {d.name}
                    </div>
                    <div className="text-[10px] text-white/55 truncate">{d.subtitle}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
