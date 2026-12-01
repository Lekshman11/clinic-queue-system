import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';

const placeholderPanels = [
  { doctorLabel: 'Doctor 1' },
  { doctorLabel: 'Doctor 2' },
];

export function DisplayPlaceholderPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Badge tone="emerald">Public · /display</Badge>
            <Badge tone="slate">Number-Only Layout Shell</Badge>
          </div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Waiting-Room Display
          </h1>
        </div>
        <Link
          to="/"
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
        >
          Back to Home
        </Link>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {placeholderPanels.map((panel) => (
          <Card key={panel.doctorLabel} className="space-y-6 p-6 sm:p-8">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <h2 className="text-xl font-semibold text-slate-900">
                {panel.doctorLabel}
              </h2>
              <Badge tone="slate">Awaiting Live RPC</Badge>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                Now Serving
              </p>
              <p className="text-5xl font-bold tracking-tight text-teal-700 tabular-nums sm:text-6xl">
                &mdash;
              </p>
            </div>

            <div className="space-y-2 border-t border-slate-100 pt-4">
              <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                Next Waiting (Up to 3)
              </p>
              <div className="flex gap-3">
                {[1, 2, 3].map((slot) => (
                  <span
                    key={slot}
                    className="inline-flex min-h-[44px] min-w-[56px] items-center justify-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-lg font-semibold text-slate-400 tabular-nums"
                  >
                    &mdash;
                  </span>
                ))}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

