"use client";

import { useMemo, useRef, useState } from "react";
import { formatDateIdShort, formatNumId } from "./analysis-badges";

export interface ChartSeriesInput {
  name: string;
  color: string;
  dashed?: boolean;
  points: Array<{ date: string; value: number }>;
}

export interface ChartMarkerInput {
  date: string;
  value: number;
  label: string;
}

interface NavLineChartProps {
  series: ChartSeriesInput[];
  markers?: ChartMarkerInput[];
  ariaLabel: string;
  yFormatter?: (val: number) => string;
  height?: number;
}

export function NavLineChart({
  series,
  markers = [],
  ariaLabel,
  yFormatter = (v) => formatNumId(v, 0),
  height = 250,
}: NavLineChartProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const W = 640;
  const H = height;
  const P = { l: 64, r: 16, t: 16, b: 28 };

  const computed = useMemo(() => {
    const parsedSeries = series.map((s) => ({
      ...s,
      pts: s.points.map((p) => ({
        date: p.date,
        t: Date.parse(`${p.date}T00:00:00Z`),
        v: p.value,
      })),
    }));

    const allPts = parsedSeries.flatMap((s) => s.pts);
    if (allPts.length === 0) return null;

    const t0 = Math.min(...allPts.map((p) => p.t));
    const t1 = Math.max(...allPts.map((p) => p.t));
    const rawMin = Math.min(...allPts.map((p) => p.v));
    let lo = rawMin;
    let hi = Math.max(...allPts.map((p) => p.v));
    const pad = (hi - lo) * 0.08 || 1;
    lo = rawMin >= 0 ? Math.max(0, lo - pad) : lo - pad;
    hi += pad;

    const X = (t: number) => P.l + ((t - t0) / (t1 - t0 || 1)) * (W - P.l - P.r);
    const Y = (v: number) => P.t + (1 - (v - lo) / (hi - lo)) * (H - P.t - P.b);

    const yTicks = [0, 1, 2, 3, 4].map((i) => {
      const val = lo + ((hi - lo) * i) / 4;
      return { val, y: Y(val) };
    });

    const xTicks = [0, 1, 2, 3].map((i) => {
      const t = t0 + ((t1 - t0) * i) / 3;
      const iso = new Date(t).toISOString().slice(0, 10);
      const anchor: "start" | "middle" | "end" =
        i === 0 ? "start" : i === 3 ? "end" : "middle";
      return {
        iso,
        x: X(t),
        anchor,
      };
    });

    const paths = parsedSeries.map((s) => {
      const step = Math.max(1, Math.ceil(s.pts.length / 260));
      const sampled = s.pts.filter(
        (_, idx) => idx % step === 0 || idx === s.pts.length - 1
      );
      const d = sampled
        .map((p, idx) => `${idx === 0 ? "M" : "L"}${X(p.t).toFixed(1)} ${Y(p.v).toFixed(1)}`)
        .join(" ");
      return { ...s, d };
    });

    const primaryPts = parsedSeries[0]?.pts ?? [];

    return { parsedSeries, t0, t1, X, Y, yTicks, xTicks, paths, primaryPts };
  }, [series, H, P.b, P.l, P.r, P.t]);

  if (!computed) {
    return (
      <div className="rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-6 text-center text-sm text-[#475569]">
        Data grafik tidak tersedia.
      </div>
    );
  }

  const handlePointer = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg || computed.primaryPts.length === 0) return;
    const rect = svg.getBoundingClientRect();
    const xSvg = ((clientX - rect.left) / rect.width) * W;
    const tTarget =
      computed.t0 +
      ((xSvg - P.l) / (W - P.l - P.r)) * (computed.t1 - computed.t0);

    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < computed.primaryPts.length; i++) {
      const dist = Math.abs(computed.primaryPts[i].t - tTarget);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    setHoverIdx(bestIdx);
  };

  const activePoint =
    hoverIdx !== null ? computed.primaryPts[hoverIdx] ?? null : null;
  const activeX = activePoint ? computed.X(activePoint.t) : null;
  const tooltipOnLeft = activeX !== null && activeX / W > 0.6;

  return (
    <div>
      {series.length > 1 && (
        <div className="mb-2 flex flex-wrap gap-4 text-xs text-[#475569]">
          {series.map((s) => (
            <span key={s.name} className="inline-flex items-center gap-1.5">
              <span
                className="inline-block h-0.5 w-3.5"
                style={{
                  backgroundColor: s.color,
                  borderTop: s.dashed ? `2px dashed ${s.color}` : undefined,
                }}
              />
              {s.name}
            </span>
          ))}
        </div>
      )}

      <div className="relative">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="w-full touch-pan-y select-none"
          role="img"
          aria-label={ariaLabel}
          onMouseMove={(e) => handlePointer(e.clientX)}
          onTouchMove={(e) => {
            if (e.touches[0]) handlePointer(e.touches[0].clientX);
          }}
          onMouseLeave={() => setHoverIdx(null)}
        >
          {computed.yTicks.map((tick, idx) => (
            <g key={idx}>
              <line
                x1={P.l}
                x2={W - P.r}
                y1={tick.y}
                y2={tick.y}
                stroke="#E2E8F0"
              />
              <text
                x={P.l - 8}
                y={tick.y + 4}
                textAnchor="end"
                fontSize={11}
                fill="#475569"
                className="tabular-nums"
              >
                {yFormatter(tick.val)}
              </text>
            </g>
          ))}

          {computed.xTicks.map((tick, idx) => (
            <text
              key={idx}
              x={tick.x}
              y={H - 8}
              textAnchor={tick.anchor}
              fontSize={11}
              fill="#475569"
            >
              {formatDateIdShort(tick.iso)}
            </text>
          ))}

          {computed.paths.map((p) => (
            <path
              key={p.name}
              d={p.d}
              fill="none"
              stroke={p.color}
              strokeWidth={2}
              strokeDasharray={p.dashed ? "5 4" : undefined}
              strokeLinejoin="round"
            />
          ))}

          {markers.map((m, idx) => {
            const mt = Date.parse(`${m.date}T00:00:00Z`);
            return (
              <circle
                key={idx}
                cx={computed.X(mt)}
                cy={computed.Y(m.value)}
                r={5}
                fill="#F59E0B"
                stroke="#FFFFFF"
                strokeWidth={2}
              >
                <title>{m.label}</title>
              </circle>
            );
          })}

          {activeX !== null && (
            <line
              x1={activeX}
              x2={activeX}
              y1={P.t}
              y2={H - P.b}
              stroke="#0D9488"
              strokeDasharray="3 3"
            />
          )}
        </svg>

        {activePoint && activeX !== null && (
          <div
            className="pointer-events-none absolute top-2 rounded-lg bg-[#0F172A] px-2.5 py-1.5 text-xs text-white shadow-lg tabular-nums"
            style={
              tooltipOnLeft
                ? { right: `${100 - (activeX / W) * 100 + 2}%` }
                : { left: `${(activeX / W) * 100 + 2}%` }
            }
          >
            <p className="font-semibold">{formatDateIdShort(activePoint.date)}</p>
            {computed.parsedSeries.map((s) => {
              const pt = s.pts[Math.min(hoverIdx ?? 0, s.pts.length - 1)];
              return (
                <p key={s.name} className="text-[11px] text-slate-200">
                  {s.name}: <span className="font-semibold text-white">{yFormatter(pt.v)}</span>
                </p>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
