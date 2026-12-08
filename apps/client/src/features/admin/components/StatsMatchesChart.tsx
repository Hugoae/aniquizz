import { useEffect, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts';

export interface MatchDayPoint {
  date: string;
  finished: number;
  abandoned: number;
  inProgress: number;
}

const SERIES = [
  { key: 'finished', label: 'Terminées', fill: 'hsl(var(--success))', dot: 'bg-success' },
  { key: 'abandoned', label: 'Abandonnées', fill: 'hsl(var(--warning))', dot: 'bg-warning' },
  { key: 'inProgress', label: 'En cours', fill: 'hsl(var(--info))', dot: 'bg-info' },
] as const;

type SeriesKey = (typeof SERIES)[number]['key'];

function sumOf(data: MatchDayPoint[], key: SeriesKey): number {
  return data.reduce((total, day) => total + day[key], 0);
}

function OutcomeTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ dataKey?: string | number; value?: number }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-background px-3 py-2 text-xs shadow-sm">
      <div className="mb-1 text-muted-foreground">{label}</div>
      {SERIES.map((series) => {
        const row = payload.find((item) => item.dataKey === series.key);
        return (
          <div key={series.key} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <span className={`h-2 w-2 rounded-full ${series.dot}`} />
              {series.label}
            </span>
            <span className="font-semibold text-foreground">{row?.value ?? 0}</span>
          </div>
        );
      })}
    </div>
  );
}

export function StatsMatchesChart({ data }: { data: MatchDayPoint[] }) {
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => setReduceMotion(media.matches);
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, []);

  const chartData = data.map((day) => ({
    ...day,
    label: `${day.date.slice(8, 10)}/${day.date.slice(5, 7)}`,
  }));
  const finished = sumOf(data, 'finished');
  const abandoned = sumOf(data, 'abandoned');
  const inProgress = sumOf(data, 'inProgress');
  const opened = finished + abandoned + inProgress;
  const unfinished = abandoned + inProgress;
  const unfinishedPercent = opened > 0 ? Math.round((unfinished / opened) * 100) : 0;
  const totals: Record<SeriesKey, number> = { finished, abandoned, inProgress };

  return (
    <div className="glass-card p-4 space-y-3">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <BarChart3 className="h-4 w-4 text-primary" />
        Parties par jour
      </div>
      <p className="text-xs text-muted-foreground">
        {opened === 0
          ? `Aucune partie ouverte sur ${data.length} jour${data.length > 1 ? 's' : ''}.`
          : `${unfinishedPercent} % des parties ouvertes sur ${data.length} jour${data.length > 1 ? 's' : ''} n'atteignent pas l'écran de fin.`}
      </p>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {SERIES.map((series) => (
          <span key={series.key} className="flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${series.dot}`} />
            {series.label}{' '}
            <span className="font-semibold text-foreground">{totals[series.key]}</span>
          </span>
        ))}
      </div>
      <ResponsiveContainer width="100%" height={160}>
        <BarChart data={chartData} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
          <XAxis
            dataKey="label"
            tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
            axisLine={false}
            tickLine={false}
            interval="preserveStartEnd"
          />
          <Tooltip
            cursor={{ fill: 'hsl(var(--foreground) / 0.06)' }}
            content={<OutcomeTooltip />}
          />
          {SERIES.map((series, index) => (
            <Bar
              key={series.key}
              dataKey={series.key}
              name={series.label}
              stackId="outcome"
              fill={series.fill}
              isAnimationActive={!reduceMotion}
              radius={index === SERIES.length - 1 ? [4, 4, 0, 0] : undefined}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
