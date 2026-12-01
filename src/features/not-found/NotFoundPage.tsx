import { Link } from 'react-router-dom';
import { Card } from '../../components/ui/Card';

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-md">
      <Card className="space-y-4 text-center">
        <p className="text-sm font-semibold text-teal-700">404</p>
        <h1 className="text-2xl font-semibold text-slate-900">
          Page not found
        </h1>
        <p className="text-sm text-slate-600">
          The requested route does not exist in ClinicFlow.
        </p>
        <div className="pt-2">
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-800"
          >
            Return Home
          </Link>
        </div>
      </Card>
    </div>
  );
}

