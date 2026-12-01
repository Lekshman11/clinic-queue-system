import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { formatIstDateTime, formatTokenNumber } from '../../lib/time';
import type { RegisterVisitResult } from './deskTypes';

interface QueueTokenConfirmationProps {
  confirmation: RegisterVisitResult;
  doctorLabel: string;
  onRegisterNext: () => void;
}

export function QueueTokenConfirmation({
  confirmation,
  doctorLabel,
  onRegisterNext,
}: QueueTokenConfirmationProps) {
  const paddedToken = formatTokenNumber(confirmation.token_no);

  return (
    <Card className="border-teal-200 bg-teal-50/40">
      <div className="print-ticket-only space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge tone="emerald">Registration Confirmed</Badge>
          <span className="text-xs font-medium text-slate-500">
            ClinicFlow Queue Ticket
          </span>
        </div>

        <div className="rounded-xl border border-teal-200 bg-white p-5 text-center">
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            Queue Token Number
          </p>
          <p
            className="mt-1 text-5xl font-bold tracking-tight text-teal-700 tabular-nums"
            data-testid="issued-token"
          >
            {paddedToken}
          </p>
        </div>

        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium text-slate-500 uppercase">
              Assigned Doctor
            </dt>
            <dd className="mt-0.5 font-semibold text-slate-900">
              {doctorLabel}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500 uppercase">
              Registered Time (IST)
            </dt>
            <dd className="mt-0.5 font-medium text-slate-800">
              {formatIstDateTime(confirmation.registered_at)}
            </dd>
          </div>
        </dl>

        <div className="no-print flex flex-wrap gap-3 pt-1">
          <Button variant="primary" onClick={onRegisterNext}>
            Register Next Patient
          </Button>
          <Button variant="secondary" onClick={() => window.print()}>
            Print Ticket
          </Button>
        </div>
      </div>
    </Card>
  );
}

