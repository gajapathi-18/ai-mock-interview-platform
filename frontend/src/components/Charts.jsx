import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { fmtDate, scoreTone } from '../lib/constants';

function useChartColors() {
  const { theme } = useApp();
  return {
    grid: theme === 'dark' ? '#1e2d38' : '#e2e8f0',
    axis: theme === 'dark' ? '#94a3b8' : '#64748b',
    brand: theme === 'dark' ? '#2dd4bf' : '#0f766e',
    tooltipBg: theme === 'dark' ? '#15212a' : '#ffffff',
    tooltipBorder: theme === 'dark' ? '#1e2d38' : '#e2e8f0',
    text: theme === 'dark' ? '#e2e8f0' : '#0f172a',
  };
}

function tooltipStyle(c) {
  return {
    contentStyle: { background: c.tooltipBg, border: `1px solid ${c.tooltipBorder}`, borderRadius: 12, fontSize: 12, color: c.text },
    labelStyle: { color: c.text, fontWeight: 600 },
    itemStyle: { color: c.text },
  };
}

/** Line/area chart of overall scores over time. data: [{ date, score, categoryLabel }] */
export function TrendChart({ data, height = 260 }) {
  const c = useChartColors();
  const rows = data.map((d, i) => ({ ...d, name: fmtDate(d.date), n: i + 1 }));
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={rows} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
        <defs>
          <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={c.brand} stopOpacity={0.35} />
            <stop offset="100%" stopColor={c.brand} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={c.grid} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="n" tick={{ fill: c.axis, fontSize: 12 }} tickLine={false} axisLine={false} tickFormatter={(v) => `#${v}`} />
        <YAxis domain={[0, 100]} tick={{ fill: c.axis, fontSize: 12 }} tickLine={false} axisLine={false} />
        <Tooltip
          {...tooltipStyle(c)}
          formatter={(v, _n, p) => [`${v}/100`, p.payload.categoryLabel]}
          labelFormatter={(_v, p) => p?.[0]?.payload?.name || ''}
        />
        <Area type="monotone" dataKey="score" stroke={c.brand} strokeWidth={2.5} fill="url(#trendFill)" dot={{ r: 3, fill: c.brand }} activeDot={{ r: 5 }} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

/** Horizontal bars for average score per category (0-100). */
export function CategoryBarChart({ data, height = 280 }) {
  const c = useChartColors();
  const rows = data.map((d) => ({ name: d.label, score: d.averageScore }));
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 16, bottom: 0, left: 8 }}>
        <CartesianGrid stroke={c.grid} strokeDasharray="3 3" horizontal={false} />
        <XAxis type="number" domain={[0, 100]} tick={{ fill: c.axis, fontSize: 12 }} tickLine={false} axisLine={false} />
        <YAxis type="category" dataKey="name" width={130} tick={{ fill: c.axis, fontSize: 12 }} tickLine={false} axisLine={false} />
        <Tooltip {...tooltipStyle(c)} formatter={(v) => [`${v}/100`, 'Average']} cursor={{ fill: 'rgba(148,163,184,0.12)' }} />
        <Bar dataKey="score" radius={[0, 8, 8, 0]} barSize={18}>
          {rows.map((r) => (
            <Cell key={r.name} fill={scoreTone(r.score).hex} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Per-question scores (0-10) for one interview. */
export function QuestionScoreChart({ details, height = 240 }) {
  const c = useChartColors();
  const rows = details.map((d) => ({ name: `Q${d.index}`, score: d.score, topic: d.topic }));
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: -22 }}>
        <CartesianGrid stroke={c.grid} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="name" tick={{ fill: c.axis, fontSize: 12 }} tickLine={false} axisLine={false} />
        <YAxis domain={[0, 10]} tick={{ fill: c.axis, fontSize: 12 }} tickLine={false} axisLine={false} />
        <Tooltip {...tooltipStyle(c)} formatter={(v, _n, p) => [`${v}/10`, p.payload.topic]} cursor={{ fill: 'rgba(148,163,184,0.12)' }} />
        <Bar dataKey="score" radius={[8, 8, 0, 0]}>
          {rows.map((r) => (
            <Cell key={r.name} fill={scoreTone(r.score * 10).hex} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Radar of the three skill scores (0-100). */
export function SkillRadar({ technical, clarity, concept, height = 240 }) {
  const c = useChartColors();
  const rows = [
    { skill: 'Technical', value: technical },
    { skill: 'Clarity', value: clarity },
    { skill: 'Concepts', value: concept },
  ];
  return (
    <ResponsiveContainer width="100%" height={height}>
      <RadarChart data={rows} outerRadius="72%">
        <PolarGrid stroke={c.grid} />
        <PolarAngleAxis dataKey="skill" tick={{ fill: c.axis, fontSize: 12 }} />
        <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
        <Tooltip {...tooltipStyle(c)} formatter={(v) => [`${v}/100`, 'Score']} />
        <Radar dataKey="value" stroke={c.brand} fill={c.brand} fillOpacity={0.3} strokeWidth={2} />
      </RadarChart>
    </ResponsiveContainer>
  );
}
