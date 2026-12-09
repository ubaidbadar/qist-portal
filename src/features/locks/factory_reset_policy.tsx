import type { ContractWithSchedule } from '@shop/shared';
import { factoryResetPolicySchema } from '@shop/shared';
import { useQueryClient } from '@tanstack/react-query';
import { Alert, Button, fieldError, Form, Modal, Textarea, toast } from '../../ui';
import { apiPatch } from '../../config/api';
import { CONTRACTS_KEY } from '../contracts/queries';
import { formatDateTime } from '../../utils/dates';

type Enrollment = NonNullable<ContractWithSchedule['deviceEnrollment']>;

export default function FactoryResetPolicy({ deviceId, enrollment, canManage }: {
  deviceId: string;
  enrollment: Enrollment;
  canManage: boolean;
}) {
  const cache = useQueryClient();
  const allowed = enrollment.factoryResetAllowed === true;
  const reported = enrollment.factoryResetReported;
  const confirmed = reported === allowed && Boolean(enrollment.factoryResetReportedAt);
  return (
    <div className="space-y-3 border-t border-border pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-ink">Factory reset from Settings</h3>
          <p className="mt-1 text-sm text-muted">
            Requested: {allowed ? 'Allowed' : 'Disabled'} · {confirmed ? 'Confirmed by phone' : reported === undefined ? 'Awaiting compatible Locker report' : 'Awaiting policy confirmation'}
          </p>
          {enrollment.factoryResetReportedAt && (
            <p className="mt-1 text-xs text-muted">
              Last reported: {reported ? 'Allowed' : 'Disabled'} · {formatDateTime(enrollment.factoryResetReportedAt)}
            </p>
          )}
        </div>
        {canManage && (
          <Modal title={allowed ? 'Disable factory reset?' : 'Allow factory reset?'}
            component={({ open }) => (
              <Button variant="outline" onClick={open}>{allowed ? 'Disable reset' : 'Allow reset'}</Button>
            )}>
            {(close) => (
              <Form
                schema={factoryResetPolicySchema}
                defaultValues={{ allowed: !allowed, reason: '' }}
                onSubmit={async ({ data }) => {
                  await apiPatch(`/devices/${deviceId}/factory-reset-policy`, factoryResetPolicySchema.parse(data));
                  await Promise.all([
                    cache.invalidateQueries({ queryKey: [CONTRACTS_KEY] }),
                    cache.invalidateQueries({ queryKey: ['contract-device-status', deviceId] }),
                  ]);
                  toast.success('Reset policy saved. Waiting for phone confirmation.');
                  close();
                }}
                component={({ register, errors, loading, error }) => (
                  <div className="space-y-4">
                    <p className="text-sm text-body">{allowed
                      ? 'The phone will block Settings factory reset after receiving the updated policy.'
                      : 'This permits the customer to erase the phone from Android Settings. It does not reset the phone remotely or release the installment agreement. Erasing the phone can remove management and delete customer data.'}</p>
                    <Textarea label="Reason" rows={2} {...register('reason')} error={fieldError(errors, 'reason')} />
                    {error && <Alert tone="danger">{error}</Alert>}
                    <div className="flex justify-end gap-3">
                      <Button variant="ghost" onClick={close}>Back</Button>
                      <Button type="submit" variant={allowed ? 'primary' : 'danger'} loading={loading}>
                        {allowed ? 'Disable reset' : 'Allow reset'}
                      </Button>
                    </div>
                  </div>
                )}
              />
            )}
          </Modal>
        )}
      </div>
    </div>
  );
}
