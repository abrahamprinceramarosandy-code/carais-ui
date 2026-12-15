import { zodResolver } from '@hookform/resolvers/zod';
import { PackagePlus, Plus } from 'lucide-react';
import { type ChangeEvent, type ReactNode, useMemo, useState } from 'react';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useErrorMessage } from '@/shared/api/useErrorMessage';
import { useCurrentUser } from '@/shared/auth/session';
import { useMoney } from '@/shared/hooks/useMoney';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { addDaysIsoDate } from '@/shared/lib/format/date';
import { useSalesReps } from '@/shared/reference/queries';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { ButtonLink } from '@/shared/ui/ButtonLink';
import { Card } from '@/shared/ui/Card';
import { SelectField } from '@/shared/ui/SelectField';
import { TextField } from '@/shared/ui/TextField';
import { useCompanyVatRate, useCustomerOption } from '../api/queries';
import type { ProductOption } from '../api/types';
import { freeLine, previewEditor, productLine } from '../lib/document-editor';
import {
  applyDocumentFieldErrors,
  createDocumentSchema,
  DEFAULT_VALIDITY_DAYS,
  type DocumentFormValues,
  type DocumentKind,
} from '../schemas/document-schema';
import { CustomerField, type CustomerSummary } from './CustomerField';
import { DocumentLineFields } from './DocumentLineFields';
import { DocumentOptionsFields } from './DocumentOptionsFields';
import { DocumentTotals } from './DocumentTotals';
import { DueDateField } from './DueDateField';
import { ProductPickerDialog } from './ProductPickerDialog';

interface DocumentEditorFormProps {
  /** Devis, commande ou facture : mêmes lignes, dates et options propres à chacun. */
  kind: DocumentKind;
  mode: 'create' | 'edit';
  defaultValues: DocumentFormValues;
  initialCustomer: CustomerSummary | null;
  /** Produits déjà présents dans les lignes (stock affiché à côté de chaque ligne). */
  initialProducts: readonly ProductOption[];
  /** Lève une ApiError en cas d'échec (les 422 sont reportées sur les champs). */
  onSubmit: (values: DocumentFormValues) => Promise<void>;
  cancelHref: string;
  submitting: boolean;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="flex flex-col gap-5 p-4 md:p-6">
      <h2 className="text-base font-semibold text-text">{title}</h2>
      {children}
    </Card>
  );
}

export function DocumentEditorForm({
  kind,
  mode,
  defaultValues,
  initialCustomer,
  initialProducts,
  onSubmit,
  cancelHref,
  submitting,
}: DocumentEditorFormProps) {
  const { t } = useTranslation('sales');
  const { t: tc } = useTranslation();
  const online = useOnlineStatus();
  const money = useMoney();
  const getErrorMessage = useErrorMessage();
  const user = useCurrentUser();
  const vatSubject = user.company.vatSubject;
  const companyVatRate = useCompanyVatRate(vatSubject);
  const salesReps = useSalesReps();
  const [customer, setCustomer] = useState<CustomerSummary | null>(initialCustomer);
  const [products, setProducts] = useState<ReadonlyMap<string, ProductOption>>(
    () => new Map(initialProducts.map((product) => [product.id, product])),
  );
  const [picking, setPicking] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  // Quantité entière pour les produits dont l'unité ne se fractionne pas (pièce, sac), comme l'API
  const schema = useMemo(
    () =>
      createDocumentSchema(t, money.decimals, kind, {
        tc,
        unitOf: (productId) => products.get(productId)?.unit,
      }),
    [t, tc, money.decimals, kind, products],
  );

  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    getValues,
    formState: { errors, dirtyFields, isSubmitting },
  } = useForm<DocumentFormValues>({ resolver: zodResolver(schema), defaultValues });
  const lines = useFieldArray({ control, name: 'lines' });
  const values = useWatch({ control });
  // Facture : condition de paiement du client, pour annoncer l'échéance par défaut
  const customerDetail = useCustomerOption(kind === 'invoice' ? (customer?.id ?? null) : null);

  const discountType = values.discountType ?? '';
  const preview = previewEditor(values.lines ?? [], {
    products,
    vatSubject,
    defaultVat: companyVatRate.data ?? null,
    decimals: money.decimals,
    discountType,
    discount: values.discount ?? '',
  });

  const submit = handleSubmit(async (formValues) => {
    setFormError(null);
    try {
      await onSubmit(formValues);
    } catch (error) {
      setFormError(applyDocumentFieldErrors(error, setError) ? null : getErrorMessage(error));
    }
  });

  const addProduct = (product: ProductOption) => {
    setProducts((current) => new Map(current).set(product.id, product));
    lines.append(productLine(product));
  };

  const addFreeLine = () => {
    lines.append(freeLine(), {
      shouldFocus: true,
      focusName: `lines.${String(lines.fields.length)}.description`,
    });
  };

  const repOptions = (salesReps.data ?? []).map((rep) => ({ value: rep.id, label: rep.fullName }));
  // Pas de double soumission : bloqué dès le clic (validation comprise), pas seulement pendant la requête
  const busy = submitting || isSubmitting;
  const k = `editor.kinds.${kind}` as const;

  return (
    <form
      onSubmit={(event) => void submit(event)}
      noValidate
      className="grid grid-cols-1 gap-5 xl:grid-cols-3 xl:items-start"
    >
      <div className="flex flex-col gap-5 xl:col-span-2">
        {formError && <Alert tone="danger">{formError}</Alert>}

        <Section title={t('editor.sections.customer')}>
          <Controller
            control={control}
            name="customerId"
            render={({ field }) => (
              <CustomerField
                customer={customer}
                error={errors.customerId?.message}
                onChange={(picked) => {
                  setCustomer(picked);
                  field.onChange(picked.id);
                  // Commercial non choisi à la main : celui du client (comme l'API)
                  if (!dirtyFields.salesRepId) setValue('salesRepId', picked.salesRep?.id ?? '');
                }}
              />
            )}
          />
          <div className="grid gap-5 md:grid-cols-2">
            <TextField
              label={t(`${k}.issueDate`)}
              type="date"
              compact
              error={errors.issueDate?.message}
              {...register('issueDate', {
                onChange: (event: ChangeEvent<HTMLInputElement>) => {
                  // Devis : validité non modifiée à la main, elle suit la date du devis (+30 jours)
                  if (kind === 'quote' && !dirtyFields.deadline && event.target.value) {
                    setValue('deadline', addDaysIsoDate(event.target.value, DEFAULT_VALIDITY_DAYS));
                  }
                },
              })}
            />
            {kind === 'quote' && (
              <TextField
                label={t('editor.validUntil')}
                type="date"
                compact
                min={values.issueDate}
                hint={t('editor.validUntilHint')}
                error={errors.deadline?.message}
                {...register('deadline')}
              />
            )}
            <SelectField
              label={t('editor.salesRep')}
              // Création : vide = commercial du client (défaut de l'API) ; modification : vide = aucun (null)
              placeholder={mode === 'create' ? t('editor.salesRepDefault') : t('editor.salesRepNone')}
              options={repOptions}
              error={errors.salesRepId?.message}
              {...register('salesRepId')}
            />
            <TextField
              label={t('editor.customerReference')}
              placeholder={t('editor.customerReferencePlaceholder')}
              compact
              autoComplete="off"
              error={errors.customerReference?.message}
              {...register('customerReference')}
            />
            {kind === 'invoice' && (
              <Controller
                control={control}
                name="deadline"
                render={({ field }) => (
                  <DueDateField
                    issueDate={values.issueDate ?? ''}
                    value={field.value}
                    onChange={field.onChange}
                    customerTerm={customerDetail.data?.paymentTerm ?? null}
                    error={errors.deadline?.message}
                    disabled={busy}
                  />
                )}
              />
            )}
          </div>
        </Section>

        <Section title={t('editor.sections.lines')}>
          {lines.fields.length === 0 ? (
            <p className="rounded-card border border-dashed border-border-strong px-4 py-6 text-center text-sm text-text-secondary">
              {t('editor.lines.empty')}
            </p>
          ) : (
            <ol className="flex flex-col gap-3">
              {lines.fields.map((field, index) => {
                const productId = getValues(`lines.${index}.productId`);
                return (
                  <DocumentLineFields
                    key={field.id}
                    kind={kind}
                    index={index}
                    count={lines.fields.length}
                    control={control}
                    register={register}
                    errors={errors}
                    product={productId ? products.get(productId) : undefined}
                    vatSubject={vatSubject}
                    previewTotal={preview.lineTotals[index] ?? null}
                    disabled={busy}
                    onDiscountTypeChange={() => {
                      setValue(`lines.${index}.discount`, '');
                    }}
                    onMove={lines.move}
                    onRemove={lines.remove}
                  />
                );
              })}
            </ol>
          )}
          {errors.lines?.root?.message && (
            <p role="alert" className="text-sm text-danger-fg">
              {errors.lines.root.message}
            </p>
          )}
          {errors.lines?.message && (
            <p role="alert" className="text-sm text-danger-fg">
              {errors.lines.message}
            </p>
          )}
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => {
                setPicking(true);
              }}
            >
              <PackagePlus aria-hidden className="size-4.5" strokeWidth={1.8} />
              {t('editor.lines.addProduct')}
            </Button>
            <Button variant="ghost" disabled={busy} onClick={addFreeLine}>
              <Plus aria-hidden className="size-4.5" strokeWidth={2} />
              {t('editor.lines.addFree')}
            </Button>
          </div>
        </Section>

        <Section title={t('editor.sections.options')}>
          <DocumentOptionsFields
            kind={kind}
            register={register}
            errors={errors}
            discountType={discountType}
            // Un « 10 » en % ne doit pas devenir 10 Ar en changeant de type
            onDiscountTypeChange={() => {
              setValue('discount', '');
            }}
            vatSubject={vatSubject}
          />
        </Section>
      </div>

      <div className="flex flex-col gap-5 xl:sticky xl:top-6">
        <DocumentTotals
          subtotal={preview.subtotal}
          discountAmount={preview.discountAmount}
          discountType={preview.globalDiscount?.type ?? null}
          discountValue={preview.globalDiscount?.value ?? null}
          vatAmount={preview.vatAmount}
          total={preview.total}
          vatApplicable={vatSubject}
          preview
        >
          <Button type="submit" fullWidth loading={busy} disabled={!online}>
            {mode === 'create' ? t(`${k}.submitCreate`) : t('editor.submitEdit')}
          </Button>
          <ButtonLink to={cancelHref} variant="secondary" className="w-full">
            {t('editor.cancel')}
          </ButtonLink>
          {mode === 'create' && <p className="text-xs text-text-secondary">{t(`${k}.numberHint`)}</p>}
        </DocumentTotals>
      </div>

      <ProductPickerDialog open={picking} onOpenChange={setPicking} onPick={addProduct} />
    </form>
  );
}
