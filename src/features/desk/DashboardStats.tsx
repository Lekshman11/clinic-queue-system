import { Card } from '../../components/ui/Card';
import type { DeskStats } from './deskTypes';

interface DashboardStatsProps {
  stats: DeskStats;
  loading: boolean;
}

const statCards: Array<{
  key: keyof DeskStats;
  label: string;
  accent: string;
}> = [
  { key: 'total', label: 'Registered Today', accent: 'text-[#182320]' },
  { key: 'waiting', label: 'Waiting', accent: 'text-[#9D4E2E]' },
  { key: 'serving', label: 'Currently Serving', accent: 'text-[#173D36]' },
  { key: 'completed', label: 'Completed', accent: 'text-[#2D5A4C]' },
];

export function DashboardStats({ stats, loading }: DashboardStatsProps) {
  return (
    <section
      aria-label="Today's queue summary"
      className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
    >
      {statCards.map((item) => (
        <Card key={item.key} className="p-4 sm:p-5">
          <p className="text-xs font-semibold tracking-wider text-[#4F5D57] uppercase">
            {item.label}
          </p>
          {loading ? (
            <div className="mt-2 h-8 w-14 animate-pulse rounded bg-[#EAE6DC]" />
          ) : (
            <p
              className={`font-token mt-1.5 text-2xl font-bold sm:text-3xl ${item.accent}`}
            >
              {stats[item.key]}
            </p>
          )}
        </Card>
      ))}
    </section>
  );
}
