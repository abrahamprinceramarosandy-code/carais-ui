import type { components, paths } from '@/shared/api/schema';

type Schemas = components['schemas'];

export type CollectionSummary = Schemas['CollectionSummaryDto'];
export type AgingBucket = Schemas['AgingBucketDto'];
export type CollectionCustomer = Schemas['CollectionCustomerDto'];
export type AgendaItem = Schemas['AgendaItemDto'];
export type AgendaKind = AgendaItem['kind'];
export type ReminderPreview = Schemas['ReminderPreviewDto'];
export type SendReminderInput = Schemas['SendReminderDto'];
export type ReminderChannel = SendReminderInput['channel'];
export type CollectionAction = Schemas['CollectionActionDto'];
export type CollectionActionType = Schemas['CollectionActionType'];
export type CreateCollectionActionInput = Schemas['CreateCollectionActionDto'];
export type PaymentPromise = Schemas['PaymentPromiseDto'];
export type PromiseStatus = Schemas['PromiseStatus'];
export type CreatePaymentPromiseInput = Schemas['CreatePaymentPromiseDto'];
export type OpenInvoice = Schemas['InvoiceListRowDto'];

export type CollectionCustomerQuery = NonNullable<
  paths['/api/v1/collection/customers']['get']['parameters']['query']
>;
export type CollectionSort = NonNullable<CollectionCustomerQuery['sort']>;
export type OverdueInvoiceQuery = NonNullable<paths['/api/v1/invoices']['get']['parameters']['query']>;
