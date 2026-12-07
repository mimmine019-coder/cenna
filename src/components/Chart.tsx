import { useMemo } from "react";

export function LineChart({ data, height = 220 }: { data: { date: string; views: number }[]; height?: number }) {
  const { path, area, max } = useMemo(() => {
    const max = Math.max(1, ...data.map((d) => d.views));
    const n = data.length;
    const points = data.map((d, i) => {
      const x = n === 1 ? 400 : (i / (n - 1)) * 780 + 10;
      const y = 200 - (d.views / max) * 175;
      return [x, y];
    });
    const line = points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
    const area = `${line} L${points[points.length - 1]?.[0] ?? 790},210 L${points[0]?.[0] ?? 10},210 Z`;
    return { path: line, area, max };
  }, [data]);

  const labels = data.filter((_, i) => i === 0 || i === data.length - 1 || i % Math.max(1, Math.floor(data.length / 5)) === 0);

  return (
    <div>
      <div className="chart" style={{ height }}>
        <svg viewBox="0 0 800 220" preserveAspectRatio="none" role="img" aria-label="Profile views chart">
          <defs>
            <linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#8b5cf6" />
              <stop offset="1" stopColor="#22d3ee" />
            </linearGradient>
            <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#9d4edd" stopOpacity="0.35" />
              <stop offset="1" stopColor="#9d4edd" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75].map((p) => (
            <line key={p} className="grid-line" x1="0" x2="800" y1={210 - 175 * p} y2={210 - 175 * p} />
          ))}
          <path className="area" d={area} />
          <path className="line" d={path} vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      <div className="row between tiny muted" style={{ marginTop: 6 }}>
        {labels.map((d) => (
          <span key={d.date}>{new Date(d.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
        ))}
        <span style={{ color: "#c084fc" }}>peak {max}</span>
      </div>
    </div>
  );
}
