import { useEffect, useRef } from 'react';
import type { RadarFrameData } from '../game/types';
import { LAND_MASSES, ROADS } from '../game/worldData';

interface MinimapRadarProps {
  radarRef: React.MutableRefObject<RadarFrameData | null>;
  districtName: string;
  onOpenMap: () => void;
}

export function MinimapRadar({ radarRef, districtName, onOpenMap }: MinimapRadarProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let id = 0;
    const draw = () => {
      const canvas = canvasRef.current;
      const data = radarRef.current;
      if (canvas && data) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          const scale = 0.62; // px per meter
          ctx.clearRect(0, 0, w, h);

          // Ocean background
          ctx.fillStyle = '#0d3f54';
          ctx.fillRect(0, 0, w, h);

          ctx.save();
          ctx.translate(w / 2, h / 2);
          ctx.rotate(data.playerHeading - Math.PI);
          ctx.translate(-data.playerX * scale, -data.playerZ * scale);

          // Land masses
          ctx.fillStyle = '#2d4739';
          for (const m of LAND_MASSES) {
            ctx.fillRect(
              (m.cx - m.hw) * scale,
              (m.cz - m.hd) * scale,
              m.hw * 2 * scale,
              m.hd * 2 * scale
            );
          }

          // Sandy Vice Beach strip highlight
          ctx.fillStyle = '#9c8659';
          ctx.fillRect(103 * scale, -145 * scale, 46 * scale, 250 * scale);

          // Roads
          ctx.strokeStyle = '#6b7280';
          ctx.lineCap = 'square';
          for (const r of ROADS) {
            ctx.lineWidth = r.width * scale * 0.72;
            ctx.beginPath();
            if (r.axis === 'z') {
              ctx.moveTo(r.pos * scale, r.from * scale);
              ctx.lineTo(r.pos * scale, r.to * scale);
            } else {
              ctx.moveTo(r.from * scale, r.pos * scale);
              ctx.lineTo(r.to * scale, r.pos * scale);
            }
            ctx.stroke();
          }

          // Blips
          for (const b of data.blips) {
            const bx = b.x * scale;
            const by = b.z * scale;
            if (b.kind === 'mission') {
              ctx.fillStyle = '#ffbe3b';
              ctx.beginPath();
              ctx.arc(bx, by, 5.2, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = '#140f1f';
              ctx.lineWidth = 1.5;
              ctx.stroke();
            } else if (b.kind === 'waypoint') {
              ctx.fillStyle = '#2dd4bf';
              ctx.beginPath();
              ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
              ctx.fill();
            } else if (b.kind === 'police') {
              ctx.fillStyle = data.wantedStars > 0 ? '#ef4444' : '#60a5fa';
              ctx.beginPath();
              ctx.arc(bx, by, 3.6, 0, Math.PI * 2);
              ctx.fill();
            } else if (b.kind === 'collectible') {
              ctx.fillStyle = '#4ade80';
              ctx.fillRect(bx - 2.2, by - 2.2, 4.4, 4.4);
            } else if (b.kind === 'parked') {
              ctx.fillStyle = '#e2e8f0';
              ctx.fillRect(bx - 1.5, by - 1.5, 3, 3);
            } else {
              ctx.fillStyle = 'rgba(255,255,255,0.45)';
              ctx.fillRect(bx - 1.2, by - 1.2, 2.4, 2.4);
            }
          }

          ctx.restore();

          // Player directional chevron centered on radar
          ctx.save();
          ctx.translate(w / 2, h / 2);
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(0, -6);
          ctx.lineTo(5, 5);
          ctx.lineTo(0, 2.5);
          ctx.lineTo(-5, 5);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
      id = requestAnimationFrame(draw);
    };
    id = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(id);
  }, [radarRef]);

  return (
    <button
      type="button"
      onClick={onOpenMap}
      title="Open Leonida Map (M)"
      className="pointer-events-auto group text-left rounded-lg overflow-hidden hud-surface shadow-lg transition-transform active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
    >
      <div className="relative w-[132px] h-[94px] sm:w-[164px] sm:h-[112px]">
        <canvas ref={canvasRef} width={164} height={112} className="w-full h-full block" />
        <div className="absolute bottom-0 inset-x-0 px-2 py-0.5 bg-black/75 flex items-center justify-between">
          <span className="text-[10px] font-semibold tracking-wide text-white truncate">
            {districtName}
          </span>
          <span className="text-[9px] text-amber-300 font-medium shrink-0 ml-1">MAP</span>
        </div>
      </div>
    </button>
  );
}
