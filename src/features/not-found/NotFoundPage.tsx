import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../../components/brand/BrandLogo';
import { Card } from '../../components/ui/Card';

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-md py-8">
      <Card className="space-y-4 text-center">
        <div className="flex justify-center">
          <BrandLogo tone="light" size="sm" />
        </div>
        <p className="font-token text-sm font-bold text-[#173D36]">404</p>
        <h1 className="font-heading text-2xl font-bold text-[#182320]">
          Page not found
        </h1>
        <p className="text-sm text-[#4F5D57]">
          The requested route does not exist in MuraiCare.
        </p>
        <div className="pt-2">
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#173D36] px-5 py-2.5 text-sm font-medium text-[#F5F2EB] hover:bg-[#112E29]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Return Home
          </Link>
        </div>
      </Card>
    </div>
  );
}
