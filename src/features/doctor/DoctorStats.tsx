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
    { key: 'waiting', label: 'Waiting', accent: 'text-[#9D4E2E]' },
    { key: 'serving', label: 'In Consultation', accent: 'text-[#173D36]' },
    { key: 'completed', label: 'Completed Today', accent: 'text-[#2D5A4C]' },
  ];

export function DoctorStats({ stats, loading }: DoctorStatsProps) {
  return (
    <section
      aria-label="Doctor queue summary"
      className="grid grid-cols-3 gap-3 sm:gap-4"
    >
      {statItems.map((item) => (
        <Card key={item.key} className="p-4 sm:p-5">
          <p className="text-[11px] font-semibold tracking-wider text-[#4F5D57] uppercase">
            {item.label}
          </p>
          {loading ? (
            <div className="mt-2 h-8 w-12 animate-pulse rounded bg-[#EAE6DC]" />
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
