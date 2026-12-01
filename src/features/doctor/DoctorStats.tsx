import { Card } from '../../components/ui/Card';
import type { DoctorStatsData } from './doctorTypes';

interface DoctorStatsProps {
  stats: DoctorStatsData;
  loading: boolean;
}

const statItems: Array<{
  key: keyof DoctorStatsData;
  label: string;
  accent: string;
}> = [
  { key: 'waiting', label: 'Waiting', accent: 'text-amber-700' },
  { key: 'serving', label: 'Currently Serving', accent: 'text-teal-700' },
  { key: 'completed', label: 'Completed Today', accent: 'text-emerald-700' },
];

export function DoctorStats({ stats, loading }: DoctorStatsProps) {
  return (
    <section
      aria-label="Doctor queue summary"
      className="grid grid-cols-3 gap-3 sm:gap-4"
    >
      {statItems.map((item) => (
        <Card key={item.key} className="p-4 sm:p-5">
          <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
            {item.label}
          </p>
          {loading ? (
            <div className="mt-2 h-8 w-12 animate-pulse rounded bg-slate-200" />
          ) : (
            <p
              className={`mt-1.5 text-2xl font-bold tabular-nums sm:text-3xl ${item.accent}`}
            >
              {stats[item.key]}
            </p>
          )}
        </Card>
      ))}
    </section>
  );
}

