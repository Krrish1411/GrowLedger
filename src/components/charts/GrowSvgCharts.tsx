import React, { useEffect, useId, useMemo, useRef, useState } from 'react';

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  if (points.length === 2) {
    return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`;
  }
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

function niceTicks(min: number, max: number, count = 4): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [0];
  if (min === max) {
    const pad = Math.abs(min) * 0.1 || 100;
    return [min - pad, min, min + pad];
  }
  const step = (max - min) / (count - 1);
  return Array.from({ length: count }, (_, i) => min + step * i);
}

function useContainerWidth(
  ref: React.RefObject<HTMLDivElement | null>,
  fallback: number
): number {
  const [width, setWidth] = useState<number>(fallback);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const next = Math.round(el.getBoundingClientRect().width);
      if (next > 0) setWidth(Math.max(260, next));
    };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => update());
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);

  return width;
}

/* -------------------------------------------------------------------------- */
/* 1. Net Worth Area SVG Chart (DashboardView)                                */
/* -------------------------------------------------------------------------- */

export interface NetWorthSeriesPoint {
  label: string;
  netWorth: number;
}

interface NetWorthAreaSvgChartProps {
  data: NetWorthSeriesPoint[];
  formatCompact: (value: number) => string;
  formatFull: (value: number) => string;
}

export const NetWorthAreaSvgChart: React.FC<NetWorthAreaSvgChartProps> = ({
  data,
  formatCompact,
  formatFull,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const gradId = useId().replace(/:/g, '');
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  const W = useContainerWidth(containerRef, 640);
  const H = 180;
  const isCompact = W < 420;
  const pad = { top: 14, right: isCompact ? 10 : 14, bottom: 26, left: isCompact ? 48 : 54 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const { points, ticks, minVal, maxVal, linePath, areaPath } = useMemo(() => {
    if (data.length === 0) {
      return { points: [], ticks: [0], minVal: 0, maxVal: 0, linePath: '', areaPath: '' };
    }
    const vals = data.map((d) => d.netWorth);
    const rawMin = Math.min(...vals);
    const rawMax = Math.max(...vals);
    const spread = rawMax - rawMin || Math.abs(rawMax) * 0.12 || 1000;
    const minV = rawMin - spread * 0.08;
    const maxV = rawMax + spread * 0.08;

    const pts = data.map((d, i) => {
      const x =
        data.length === 1
          ? pad.left + plotW / 2
          : pad.left + (i / (data.length - 1)) * plotW;
      const y = pad.top + plotH - ((d.netWorth - minV) / (maxV - minV || 1)) * plotH;
      return { x, y, ...d };
    });

    const line = buildSmoothPath(pts);
    const baseY = pad.top + plotH;
    const area =
      pts.length > 0
        ? `${line} L ${pts[pts.length - 1].x.toFixed(2)} ${baseY} L ${pts[0].x.toFixed(2)} ${baseY} Z`
        : '';

    return {
      points: pts,
      ticks: niceTicks(minV, maxV, 4),
      minVal: minV,
      maxVal: maxV,
      linePath: line,
      areaPath: area,
    };
  }, [data, plotH, plotW, pad.left, pad.top]);

  if (data.length === 0) {
    return (
      <div className="h-full flex items-center justify-center text-xs text-muted">
        No net worth history yet.
      </div>
    );
  }

  const activePoint = activeIdx !== null ? points[activeIdx] : null;
  const labelStep = Math.max(1, Math.ceil(points.length / (isCompact ? 4 : 6)));

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full select-none"
      onMouseLeave={() => setActiveIdx(null)}
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        height="100%"
        className="w-full h-full overflow-visible"
        role="img"
        aria-label="Net worth trajectory chart"
      >
        <defs>
          <linearGradient id={`nwGrad-${gradId}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-pine-500, #228a61)" stopOpacity={0.34} />
            <stop offset="85%" stopColor="var(--color-pine-500, #228a61)" stopOpacity={0.04} />
            <stop offset="100%" stopColor="var(--color-pine-500, #228a61)" stopOpacity={0} />
          </linearGradient>
        </defs>

        {/* Horizontal Grid & Y-Axis Ticks */}
        {ticks.map((t, i) => {
          const y = pad.top + plotH - ((t - minVal) / (maxVal - minVal || 1)) * plotH;
          return (
            <g key={i}>
              <line
                x1={pad.left}
                x2={W - pad.right}
                y1={y}
                y2={y}
                stroke="var(--color-line)"
                strokeDasharray="3 4"
                strokeWidth={1}
              />
              <text
                x={pad.left - 8}
                y={y + 3.5}
                textAnchor="end"
                fontSize={10}
                fill="var(--color-ink)"
                fillOpacity={0.5}
                className="font-mono"
              >
                {formatCompact(t)}
              </text>
            </g>
          );
        })}

        {/* Area Fill & Stroke */}
        <path d={areaPath} fill={`url(#nwGrad-${gradId})`} />
        <path
          d={linePath}
          fill="none"
          stroke="var(--color-pine-600, #12855a)"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* X-Axis Labels */}
        {points.map((pt, i) => {
          if (i % labelStep !== 0 && i !== points.length - 1) return null;
          return (
            <text
              key={pt.label + i}
              x={pt.x}
              y={H - 6}
              textAnchor={i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle'}
              fontSize={10.5}
              fill="var(--color-ink)"
              fillOpacity={0.55}
            >
              {pt.label}
            </text>
          );
        })}

        {/* Active Crosshair & Glowing Dot */}
        {activePoint && (
          <g pointerEvents="none">
            <line
              x1={activePoint.x}
              x2={activePoint.x}
              y1={pad.top}
              y2={pad.top + plotH}
              stroke="var(--color-pine-500, #228a61)"
              strokeOpacity={0.45}
              strokeDasharray="3 3"
              strokeWidth={1.25}
            />
            <circle
              cx={activePoint.x}
              cy={activePoint.y}
              r={8}
              fill="var(--color-pine-500, #228a61)"
              fillOpacity={0.2}
            />
            <circle
              cx={activePoint.x}
              cy={activePoint.y}
              r={4}
              fill="var(--color-card, #ffffff)"
              stroke="var(--color-pine-600, #12855a)"
              strokeWidth={2.4}
            />
          </g>
        )}

        {/* Invisible Pointer Hit Bands */}
        {points.map((pt, i) => {
          const bandW = plotW / Math.max(1, points.length);
          const x = Math.max(pad.left, pt.x - bandW / 2);
          return (
            <rect
              key={`hit-${i}`}
              x={x}
              y={pad.top}
              width={bandW}
              height={plotH}
              fill="transparent"
              className="cursor-crosshair"
              onMouseEnter={() => setActiveIdx(i)}
              onClick={() => setActiveIdx(i === activeIdx ? null : i)}
            />
          );
        })}
      </svg>

      {/* Floating Tooltip */}
      {activePoint && (
        <div
          className="pointer-events-none absolute top-1 z-10 rounded-xl border border-line bg-card/95 backdrop-blur-sm px-2.5 py-1.5 shadow-lg text-xs"
          style={{
            left: `${Math.min(78, Math.max(12, (activePoint.x / W) * 100))}%`,
            transform: 'translateX(-50%)',
          }}
        >
          <div className="text-[10px] font-semibold text-muted">{activePoint.label}</div>
          <div className="font-mono font-bold text-ink">
            {formatFull(activePoint.netWorth)}
          </div>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. 6-Month Cashflow Composed SVG Chart (ReportsView)                       */
/* -------------------------------------------------------------------------- */

export interface CashflowMonthPoint {
  month: string;
  Income: number;
  Expense: number;
  Savings: number;
}

interface CashflowComposedSvgChartProps {
  data: CashflowMonthPoint[];
  formatCompact: (value: number) => string;
  formatFull: (value: number) => string;
}

export const CashflowComposedSvgChart: React.FC<CashflowComposedSvgChartProps> = ({
  data,
  formatCompact,
  formatFull,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  const W = useContainerWidth(containerRef, 720);
  const H = 276;
  const isCompact = W < 420;
  const pad = { top: 20, right: isCompact ? 10 : 18, bottom: 30, left: isCompact ? 48 : 60 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const { minVal, maxVal, ticks, zeroY, groups, savingsPath, savingsPts } = useMemo(() => {
    if (data.length === 0) {
      return {
        minVal: 0,
        maxVal: 100,
        ticks: [0, 50, 100],
        zeroY: pad.top + plotH,
        groups: [],
        savingsPath: '',
        savingsPts: [],
      };
    }
    const allVals = data.flatMap((d) => [d.Income, d.Expense, d.Savings, 0]);
    const rawMin = Math.min(...allVals);
    const rawMax = Math.max(...allVals);
    const padRange = (rawMax - rawMin || 1000) * 0.1;
    const minV = rawMin < 0 ? rawMin - padRange : 0;
    const maxV = rawMax + padRange;
    const span = maxV - minV || 1;
    const toY = (v: number) => pad.top + plotH - ((v - minV) / span) * plotH;
    const zY = toY(0);

    const slotW = plotW / data.length;
    const barW = Math.min(28, Math.max(8, slotW * 0.28));
    const gap = 4;

    const grps = data.map((d, i) => {
      const cx = pad.left + slotW * i + slotW / 2;
      const inY = toY(Math.max(0, d.Income));
      const exY = toY(Math.max(0, d.Expense));
      const savY = toY(d.Savings);
      return {
        ...d,
        cx,
        slotX: pad.left + slotW * i,
        slotW,
        barW,
        inX: cx - barW - gap / 2,
        inY,
        inH: d.Income > 0 ? Math.max(2, zY - inY) : 0,
        exX: cx + gap / 2,
        exY,
        exH: d.Expense > 0 ? Math.max(2, zY - exY) : 0,
        savY,
      };
    });

    const sPts = grps.map((g) => ({ x: g.cx, y: g.savY }));
    return {
      minVal: minV,
      maxVal: maxV,
      ticks: niceTicks(minV, maxV, 5),
      zeroY: zY,
      groups: grps,
      savingsPath: buildSmoothPath(sPts),
      savingsPts: sPts,
    };
  }, [data, pad.left, pad.top, plotH, plotW]);

  if (data.length === 0) {
    return (
      <div className="h-full flex items-center justify-center text-xs text-muted">
        No cashflow history in this period.
      </div>
    );
  }

  const active = activeIdx !== null ? groups[activeIdx] : null;

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full select-none"
      onMouseLeave={() => setActiveIdx(null)}
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        height="100%"
        className="w-full h-full overflow-visible"
        role="img"
        aria-label="6-Month cashflow trajectory chart"
      >
        {/* Grid + Y-Axis */}
        {ticks.map((t, i) => {
          const y = pad.top + plotH - ((t - minVal) / (maxVal - minVal || 1)) * plotH;
          return (
            <g key={i}>
              <line
                x1={pad.left}
                x2={W - pad.right}
                y1={y}
                y2={y}
                stroke="var(--color-line)"
                strokeDasharray="3 4"
                strokeWidth={1}
              />
              <text
                x={pad.left - 8}
                y={y + 3.5}
                textAnchor="end"
                fontSize={11}
                fill="var(--color-ink)"
                fillOpacity={0.52}
                className="font-mono"
              >
                {formatCompact(t)}
              </text>
            </g>
          );
        })}

        {/* Zero Baseline */}
        <line
          x1={pad.left}
          x2={W - pad.right}
          y1={zeroY}
          y2={zeroY}
          stroke="var(--color-line)"
          strokeWidth={1.2}
        />

        {/* Bars & Hover Band */}
        {groups.map((g, i) => {
          const isHovered = activeIdx === i;
          return (
            <g
              key={g.month + i}
              className="cursor-pointer"
              onMouseEnter={() => setActiveIdx(i)}
              onClick={() => setActiveIdx(isHovered ? null : i)}
            >
              <rect
                x={g.slotX + 4}
                y={pad.top}
                width={Math.max(4, g.slotW - 8)}
                height={plotH}
                rx={10}
                fill="var(--color-ink)"
                fillOpacity={isHovered ? 0.045 : 0}
              />
              {g.inH > 0 && (
                <rect
                  x={g.inX}
                  y={g.inY}
                  width={g.barW}
                  height={g.inH}
                  rx={4}
                  fill="#12855a"
                  fillOpacity={activeIdx === null || isHovered ? 0.92 : 0.45}
                />
              )}
              {g.exH > 0 && (
                <rect
                  x={g.exX}
                  y={g.exY}
                  width={g.barW}
                  height={g.exH}
                  rx={4}
                  fill="#e05252"
                  fillOpacity={activeIdx === null || isHovered ? 0.9 : 0.45}
                />
              )}
              <text
                x={g.cx}
                y={H - 8}
                textAnchor="middle"
                fontSize={11.5}
                fontWeight={isHovered ? 700 : 500}
                fill="var(--color-ink)"
                fillOpacity={isHovered ? 0.95 : 0.6}
              >
                {g.month}
              </text>
            </g>
          );
        })}

        {/* Net Margin Line & Dots */}
        <path
          d={savingsPath}
          fill="none"
          stroke="#d97706"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          pointerEvents="none"
        />
        {savingsPts.map((pt, i) => (
          <circle
            key={i}
            cx={pt.x}
            cy={pt.y}
            r={activeIdx === i ? 5.5 : 3.8}
            fill="#d97706"
            stroke="var(--color-card, #ffffff)"
            strokeWidth={2}
            pointerEvents="none"
          />
        ))}
      </svg>

      {/* Floating Tooltip */}
      {active && (
        <div
          className="pointer-events-none absolute top-1 z-10 rounded-xl border border-line bg-card/95 backdrop-blur-sm px-3 py-2 shadow-lg text-xs space-y-1 min-w-[170px]"
          style={{
            left: `${Math.min(76, Math.max(18, (active.cx / W) * 100))}%`,
            transform: 'translateX(-50%)',
          }}
        >
          <div className="font-display font-bold text-ink">{active.month}</div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-pine-text font-semibold">Gross Cash Inflow</span>
            <span className="font-mono font-bold text-ink">{formatFull(active.Income)}</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-flare-600 font-semibold">Gross Cash Outflow</span>
            <span className="font-mono font-bold text-ink">{formatFull(active.Expense)}</span>
          </div>
          <div className="flex items-center justify-between gap-3 pt-1 border-t border-line/60">
            <span className="text-mari-600 font-semibold">Net Cash Margin</span>
            <span className="font-mono font-bold text-ink">{formatFull(active.Savings)}</span>
          </div>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. Category Spend Donut SVG Chart (ReportsView)                            */
/* -------------------------------------------------------------------------- */

export interface CategorySliceItem {
  id: string;
  name: string;
  amount: number;
  color: string;
}

interface CategoryDonutSvgChartProps {
  data: CategorySliceItem[];
  total: number;
  onHoverChange: (hovered: { name: string; amount: number; pct: number } | null) => void;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeDonutArc(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startAngle: number,
  endAngle: number
): string {
  const sweep = Math.min(359.95, Math.max(0.5, endAngle - startAngle));
  const actualEnd = startAngle + sweep;
  const outerStart = polarToCartesian(cx, cy, outerR, startAngle);
  const outerEnd = polarToCartesian(cx, cy, outerR, actualEnd);
  const innerEnd = polarToCartesian(cx, cy, innerR, actualEnd);
  const innerStart = polarToCartesian(cx, cy, innerR, startAngle);
  const largeArc = sweep > 180 ? 1 : 0;

  return [
    `M ${outerStart.x.toFixed(2)} ${outerStart.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${outerEnd.x.toFixed(2)} ${outerEnd.y.toFixed(2)}`,
    `L ${innerEnd.x.toFixed(2)} ${innerEnd.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${innerStart.x.toFixed(2)} ${innerStart.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

export const CategoryDonutSvgChart: React.FC<CategoryDonutSvgChartProps> = ({
  data,
  total,
  onHoverChange,
}) => {
  const [activeId, setActiveId] = useState<string | null>(null);

  const slices = useMemo(() => {
    if (data.length === 0 || total <= 0) return [];
    const gapDeg = data.length > 1 ? 2.4 : 0;
    let cursor = 0;
    return data.map((item) => {
      const share = (item.amount / total) * 100;
      const deg = (item.amount / total) * 360;
      const start = cursor + gapDeg / 2;
      const end = cursor + Math.max(gapDeg + 0.6, deg) - gapDeg / 2;
      cursor += deg;
      return { ...item, share, start, end };
    });
  }, [data, total]);

  if (slices.length === 0) {
    return (
      <svg viewBox="0 0 220 220" className="w-[208px] h-[208px]" aria-hidden="true">
        <circle
          cx={110}
          cy={110}
          r={77}
          fill="none"
          stroke="var(--color-line)"
          strokeWidth={24}
          strokeOpacity={0.5}
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 220 220"
      className="w-[216px] h-[216px] overflow-visible"
      role="img"
      aria-label="Category spend breakdown donut chart"
      onMouseLeave={() => {
        setActiveId(null);
        onHoverChange(null);
      }}
    >
      {slices.map((s) => {
        const isActive = activeId === s.id;
        const d = describeDonutArc(110, 110, 64, isActive ? 95 : 90, s.start, s.end);
        return (
          <path
            key={s.id}
            d={d}
            fill={s.color}
            fillOpacity={activeId && !isActive ? 0.45 : 0.96}
            className="cursor-pointer transition-all duration-150"
            onMouseEnter={() => {
              setActiveId(s.id);
              onHoverChange({ name: s.name, amount: s.amount, pct: s.share });
            }}
            onClick={() => {
              if (isActive) {
                setActiveId(null);
                onHoverChange(null);
              } else {
                setActiveId(s.id);
                onHoverChange({ name: s.name, amount: s.amount, pct: s.share });
              }
            }}
          />
        );
      })}
    </svg>
  );
};
