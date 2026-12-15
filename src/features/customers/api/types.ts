import type { DuplicateRecord } from '@/shared/api/duplicates';
import type { components, paths } from '@/shared/api/schema';

type Schemas = components['schemas'];

export type CustomerListQuery = NonNullable<paths['/api/v1/customers']['get']['parameters']['query']>;
export type CustomerSort = NonNullable<CustomerListQuery['sort']>;
export type CustomerListItem = Schemas['CustomerListItemDto'];
export type CustomerDetail = Schemas['CustomerDetailDto'];
export type CustomerType = Schemas['CustomerType'];
export type CustomerContact = Schemas['CustomerContactDto'];
export type CreateCustomerInput = Schemas['CreateCustomerDto'];
export type UpdateCustomerInput = Schemas['UpdateCustomerDto'];
export type ContactInput = Schemas['CustomerContactInputDto'];
export type CreditStatus = CustomerDetail['creditStatus'];
export type CustomerTimelineQuery = NonNullable<
  paths['/api/v1/customers/{id}/timeline']['get']['parameters']['query']
>;
export type TimelineEvent = Schemas['TimelineEventDto'];
export type TimelineEventType = TimelineEvent['type'];
export type TimelineDocument = Schemas['TimelineDocumentDto'];

/** Doublon renvoyé par le 409 (lecture dans shared/api/duplicates). */
export type CustomerDuplicate = DuplicateRecord;
