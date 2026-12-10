import { useState } from 'react';
import { Banknote, ChevronDown, Plus, Trash2 } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { get, useFieldArray, useWatch, type Control, type FieldErrors, type FieldValues, type UseFormRegister } from 'react-hook-form';
import { paymentSettingsSchema, type Org } from '@shop/shared';
import { Alert, Button, Card, fieldError, Form, Input, Select, Skeleton, toast, Toggle } from '../../ui';
import { apiPatch } from '../../config/api';
import { ME_KEY } from '../../auth';
import QueryView from '../../shared/query_view';
import { orgQuery } from './queries';

const METHOD_OPTIONS = [
  { value: 'cash', label: 'Cash at shop' },
  { value: 'easypaisa', label: 'Easypaisa' },
  { value: 'jazzcash', label: 'JazzCash' },
  { value: 'bank', label: 'Bank transfer' },
];

export default function PaymentMethodsTab() {
  const query = useQuery(orgQuery);
  const queryClient = useQueryClient();
  return (
    <QueryView query={query} skeleton={<Skeleton className="h-48 w-full max-w-2xl" />}>
      {(org) => (
        <Card padding="none" className="max-w-2xl space-y-4 bg-transparent shadow-none lg:bg-surface lg:p-5 lg:shadow-card">
          <div>
            <h2 className="hidden text-base font-semibold text-ink lg:block">How customers can pay</h2>
            <p className="text-sm text-muted lg:mt-1">Enabled methods appear in the customer app. Cash uses the selling branch’s address. Qist does not process payments.</p>
          </div>
          <Form
            key={org.updatedAt}
            schema={paymentSettingsSchema}
            defaultValues={{ paymentMethods: org.paymentMethods ?? [] }}
            onSubmit={async ({ data, onSuccess }) => {
              const saved = await apiPatch<Org>('/org/payment-methods', paymentSettingsSchema.parse(data));
              toast.success('Payment methods saved');
              queryClient.setQueryData(orgQuery.queryKey, saved);
              await queryClient.invalidateQueries({ queryKey: ME_KEY });
              onSuccess('Payment methods saved');
            }}
            component={({ control, register, errors, loading, error, message }) => (
              <div className="space-y-4">
                <PaymentMethodFields control={control} register={register} errors={errors} disabled={loading} />
                {fieldError(errors, 'paymentMethods') && <Alert tone="danger">{fieldError(errors, 'paymentMethods')}</Alert>}
                {error && <Alert tone="danger">{error}</Alert>}
                {message && <Alert tone="success">{message}</Alert>}
                <div className="sticky bottom-0 z-20 border-t border-border bg-canvas pt-3 pb-[env(safe-area-inset-bottom)] lg:static lg:border-0 lg:bg-transparent lg:p-0">
                  <Button type="submit" className="w-full lg:w-auto" loading={loading}>Save payment methods</Button>
                </div>
              </div>
            )}
          />
        </Card>
      )}
    </QueryView>
  );
}

interface FieldsProps {
  control: Control<FieldValues>;
  register: UseFormRegister<FieldValues>;
  errors: FieldErrors;
  disabled?: boolean;
}

function PaymentMethodFields({ control, register, errors, disabled }: FieldsProps) {
  const { fields, append, remove } = useFieldArray({ control, name: 'paymentMethods', keyName: 'formKey' });
  const [expanded, setExpanded] = useState<string | null>(null);
  const methods = useWatch({ control, name: 'paymentMethods' }) as { id: string }[] | undefined;
  return (
    <div className="space-y-3">
      {fields.length === 0 && (
        <div className="rounded-card border border-border bg-surface p-4">
          <p className="font-medium text-ink">No payment methods</p>
          <p className="mt-1 text-sm text-muted">Customers will be asked to contact their retailer.</p>
        </div>
      )}
      {fields.length > 0 && <ul className="divide-y divide-border rounded-card bg-surface shadow-card">
        {fields.map((field, index) => (
          <PaymentMethodRow key={field.formKey} index={index} control={control} register={register} errors={errors}
            disabled={disabled} expanded={expanded === methods?.[index]?.id}
            onToggle={() => { const id = methods?.[index]?.id; setExpanded(id && expanded !== id ? id : null); }}
            onRemove={() => { remove(index); setExpanded(null); }} />
        ))}
      </ul>}
      <Button type="button" variant="outline" icon={Plus} className="w-full lg:w-auto" disabled={disabled || fields.length >= 10}
        onClick={() => {
          const id = crypto.randomUUID();
          append({ id, kind: 'cash', enabled: true, accountTitle: '', accountNumber: '', bankName: '' });
          setExpanded(id);
        }}>Add payment method</Button>
    </div>
  );
}

function PaymentMethodRow({ index, control, register, errors, disabled, expanded, onToggle, onRemove }: FieldsProps & {
  index: number; expanded: boolean; onToggle: () => void; onRemove: () => void;
}) {
  const prefix = `paymentMethods.${index}`;
  const method = useWatch({ control, name: prefix });
  const label = METHOD_OPTIONS.find((option) => option.value === method?.kind)?.label ?? 'Payment method';
  const open = expanded || Boolean(get(errors, prefix));
  return (
    <li>
      <button type="button" disabled={disabled} aria-expanded={open} onClick={onToggle}
        className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-start active:bg-canvas">
        <Banknote size={22} className="shrink-0 text-accent" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block break-words font-medium text-ink">{label}</span>
          <span className="block truncate text-xs text-muted">{method?.kind === 'cash' ? 'At the selling branch' : method?.accountTitle || 'Account details'}</span>
        </span>
        <span className={`shrink-0 text-xs font-medium ${method?.enabled ? 'text-success-800' : 'text-muted'}`}>{method?.enabled ? 'Enabled' : 'Disabled'}</span>
        <ChevronDown size={18} className={`shrink-0 text-muted ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      <fieldset disabled={disabled} className={`space-y-3 border-t border-border p-4 ${open ? '' : 'hidden'}`}>
        <legend className="sr-only">{label} configuration</legend>
        <input type="hidden" {...register(`${prefix}.id`)} />
        <MethodFields index={index} control={control} register={register} errors={errors} />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Toggle label="Show to customers" {...register(`${prefix}.enabled`)} />
          <Button type="button" variant="danger" icon={Trash2} onClick={onRemove}>Remove</Button>
        </div>
      </fieldset>
    </li>
  );
}

function MethodFields({ index, control, register, errors }: FieldsProps & { index: number }) {
  const prefix = `paymentMethods.${index}`;
  const kind = useWatch({ control, name: `${prefix}.kind` });
  return (
    <>
      <Select label="Method" options={METHOD_OPTIONS} {...register(`${prefix}.kind`)} error={fieldError(errors, `${prefix}.kind`)} />
      {kind !== 'cash' && (
        <>
          <Input label="Account title" {...register(`${prefix}.accountTitle`)} error={fieldError(errors, `${prefix}.accountTitle`)} />
          {kind === 'bank' && <Input label="Bank name" {...register(`${prefix}.bankName`)} error={fieldError(errors, `${prefix}.bankName`)} />}
          <Input label={kind === 'bank' ? 'IBAN' : 'Account mobile number'} {...register(`${prefix}.accountNumber`)} error={fieldError(errors, `${prefix}.accountNumber`)} />
        </>
      )}
    </>
  );
}
