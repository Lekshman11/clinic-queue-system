import { useMemo, useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { RegisterVisitError, registerVisitRpc } from './deskApi';
import type { DeskDoctorOption, RegisterVisitResult } from './deskTypes';
import {
  type NormalizedRegistrationPayload,
  type RegistrationFieldErrors,
  validateRegistrationForm,
} from './deskValidation';

interface PatientRegistrationFormProps {
  doctors: DeskDoctorOption[];
  doctorsLoading: boolean;
  onRegistered: (result: RegisterVisitResult) => Promise<void> | void;
}

interface PendingRetryState {
  requestId: string;
  payload: NormalizedRegistrationPayload;
  message: string;
}

export function PatientRegistrationForm({
  doctors,
  doctorsLoading,
  onRegistered,
}: PatientRegistrationFormProps) {
  const [patientName, setPatientName] = useState('');
  const [age, setAge] = useState('');
  const [mobile, setMobile] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());

  const [fieldErrors, setFieldErrors] = useState<RegistrationFieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [pendingRetry, setPendingRetry] = useState<PendingRetryState | null>(
    null,
  );
  const [submitting, setSubmitting] = useState(false);

  const validDoctorIds = useMemo(
    () => new Set(doctors.filter((d) => d.active).map((d) => d.id)),
    [doctors],
  );

  function resetForNewRegistration() {
    setPatientName('');
    setAge('');
    setMobile('');
    setDoctorId('');
    setFieldErrors({});
    setSubmitError(null);
    setPendingRetry(null);
    setRequestId(crypto.randomUUID());
  }

  async function submitPayload(
    payload: NormalizedRegistrationPayload,
    activeRequestId: string,
  ) {
    setSubmitting(true);
    setSubmitError(null);

    try {
      const result = await registerVisitRpc({
        ...payload,
        requestId: activeRequestId,
      });

      resetForNewRegistration();
      await onRegistered(result);
    } catch (err) {
      if (err instanceof RegisterVisitError) {
        if (err.isUncertainOutcome) {
          setPendingRetry({
            requestId: activeRequestId,
            payload,
            message: err.message,
          });
        } else {
          setPendingRetry(null);
          setSubmitError(err.message);
          if (err.isConflict) {
            setRequestId(crypto.randomUUID());
          }
        }
      } else {
        setPendingRetry({
          requestId: activeRequestId,
          payload,
          message:
            'Unexpected error while registering. Retry using the same submission ID.',
        });
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || pendingRetry) return;

    const validation = validateRegistrationForm(
      { patientName, age, mobile, doctorId },
      validDoctorIds,
    );

    if (!validation.valid) {
      setFieldErrors(validation.errors);
      setSubmitError(null);
      return;
    }

    setFieldErrors({});
    await submitPayload(validation.normalized, requestId);
  }

  async function handleRetrySame() {
    if (!pendingRetry || submitting) return;
    await submitPayload(pendingRetry.payload, pendingRetry.requestId);
  }

  return (
    <Card className="space-y-5">
      <div className="border-b border-[#ECE9E1] pb-4">
        <h2 className="font-heading text-lg font-semibold text-[#182320]">
          Register Walk-in Patient
        </h2>
        <p className="mt-1 text-xs text-[#4F5D57]">
          Register a patient and automatically issue the next queue number.
        </p>
      </div>

      {submitError ? (
        <div
          className="rounded-lg border border-[#E7C6B3] bg-[#FBF2EC] p-3.5 text-sm font-medium text-[#8F4A2B]"
          role="alert"
        >
          {submitError}
        </div>
      ) : null}

      {pendingRetry ? (
        <div
          className="space-y-3 rounded-lg border border-[#E7C6B3] bg-[#FBF2EC] p-4 text-sm text-[#6E361E]"
          role="alert"
        >
          <p className="font-semibold">Outcome Uncertain — Safe Retry Ready</p>
          <p>{pendingRetry.message}</p>
          <div className="flex flex-wrap gap-2.5 pt-1">
            <Button
              variant="primary"
              onClick={() => void handleRetrySame()}
              disabled={submitting}
            >
              {submitting ? 'Retrying...' : 'Retry Same Registration'}
            </Button>
            <Button
              variant="secondary"
              onClick={resetForNewRegistration}
              disabled={submitting}
            >
              Discard &amp; Start New
            </Button>
          </div>
        </div>
      ) : null}

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="space-y-4"
        noValidate
      >
        <Input
          id="reg-patient-name"
          label="Patient Name"
          type="text"
          maxLength={80}
          placeholder="Patient full name"
          hint="Enter a patient name (1–80 characters)."
          value={patientName}
          onChange={(e) => setPatientName(e.target.value)}
          error={fieldErrors.patientName}
          disabled={submitting || Boolean(pendingRetry)}
          required
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            id="reg-patient-age"
            label="Age (Years)"
            type="number"
            min={0}
            max={120}
            step={1}
            placeholder="0–120"
            value={age}
            onChange={(e) => setAge(e.target.value)}
            error={fieldErrors.age}
            disabled={submitting || Boolean(pendingRetry)}
            required
          />

          <Input
            id="reg-patient-mobile"
            label="Mobile Number"
            type="tel"
            inputMode="numeric"
            maxLength={10}
            placeholder="10-digit mobile"
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            error={fieldErrors.mobile}
            disabled={submitting || Boolean(pendingRetry)}
            required
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="reg-doctor"
            className="text-sm font-medium text-[#182320]"
          >
            Assigned Doctor
          </label>
          <select
            id="reg-doctor"
            value={doctorId}
            onChange={(e) => setDoctorId(e.target.value)}
            disabled={doctorsLoading || submitting || Boolean(pendingRetry)}
            aria-invalid={fieldErrors.doctorId ? 'true' : undefined}
            className={`min-h-[44px] w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-[#182320] transition-colors focus:border-[#173D36] focus:outline-none ${
              fieldErrors.doctorId ? 'border-[#C77C59]' : 'border-[#DCD8CE]'
            }`}
            required
          >
            <option value="">
              {doctorsLoading ? 'Loading doctors...' : 'Select a doctor'}
            </option>
            {doctors.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.display_label}
              </option>
            ))}
          </select>
          {fieldErrors.doctorId ? (
            <p className="text-xs font-medium text-[#9D4E2E]" role="alert">
              {fieldErrors.doctorId}
            </p>
          ) : null}
        </div>

        <Button
          type="submit"
          variant="primary"
          disabled={submitting || doctorsLoading || Boolean(pendingRetry)}
          className="w-full"
        >
          {submitting ? 'Issuing Token...' : 'Register & Issue Token'}
        </Button>

        <p className="text-center text-xs text-[#4F5D57]">
          Demo mode. Use fictional patient details only.
        </p>
      </form>
    </Card>
  );
}
