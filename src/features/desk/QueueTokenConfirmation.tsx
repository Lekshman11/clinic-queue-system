import { Printer, RotateCcw } from 'lucide-react';
import { BrandLogo } from '../../components/brand/BrandLogo';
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
    <Card className="border-[#173D36]/30 bg-white p-0 overflow-hidden">
      <div className="print-ticket-only">
        <div className="flex items-center justify-between border-b border-[#DCD8CE] bg-[#FAF8F4] px-5 py-4">
          <BrandLogo tone="light" size="sm" />
          <Badge tone="emerald">Queue Slip</Badge>
        </div>

        <div className="px-5 py-6 text-center">
          <p className="text-xs font-semibold tracking-widest text-[#4F5D57] uppercase">
            Your Turn Number
          </p>
          <p
            className="font-token mt-1 text-6xl font-bold tracking-tight text-[#173D36]"
            data-testid="issued-token"
          >
            {paddedToken}
          </p>
        </div>

        {/* Subtle clinic-slip perforation divider */}
        <div className="relative flex items-center px-3">
          <div className="w-full border-t-2 border-dashed border-[#DCD8CE]" />
        </div>

        <dl className="grid gap-3 px-5 py-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium text-[#4F5D57] uppercase">
              Assigned Doctor
            </dt>
            <dd className="mt-0.5 font-semibold text-[#182320]">
              {doctorLabel}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#4F5D57] uppercase">
              Registered (IST)
            </dt>
            <dd className="mt-0.5 font-medium text-[#182320] tabular-nums">
              {formatIstDateTime(confirmation.registered_at)}
            </dd>
          </div>
        </dl>

        <div className="no-print flex flex-col gap-2.5 border-t border-[#ECE9E1] bg-[#FAF8F4] px-5 py-4">
          <Button
            variant="primary"
            onClick={onRegisterNext}
            className="w-full whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
            Register Next Patient
          </Button>
          <Button
            variant="secondary"
            onClick={() => window.print()}
            className="w-full whitespace-nowrap"
          >
            <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />
            Print Ticket
          </Button>
        </div>
      </div>
    </Card>
  );
}
