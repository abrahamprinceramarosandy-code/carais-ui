import type { components } from '@/shared/api/schema';

type Schemas = components['schemas'];

export type Company = Schemas['CompanyDto'];
export type UpdateCompanyInput = Schemas['UpdateCompanyDto'];

export type DocumentType = Schemas['DocumentType'];
export type DocumentSequence = Schemas['DocumentSequenceDto'];
export type UpdateSequenceInput = Schemas['UpdateDocumentSequenceDto'];

export type TeamMember = Schemas['UserDto'];
export type CreateMemberInput = Schemas['CreateUserDto'];
export type UpdateMemberInput = Schemas['UpdateUserDto'];
export type Invitation = Schemas['InvitationDto'];

export type PaymentTerm = Schemas['PaymentTermDto'];
export type CreatePaymentTermInput = Schemas['CreatePaymentTermDto'];
export type UpdatePaymentTermInput = Schemas['UpdatePaymentTermDto'];

export type ReminderTemplate = Schemas['ReminderTemplateDto'];
export type CreateReminderTemplateInput = Schemas['CreateReminderTemplateDto'];
export type UpdateReminderTemplateInput = Schemas['UpdateReminderTemplateDto'];

/** Une unité porte en plus `allowDecimals` (quantités à virgule permises ou non). */
export type ReferenceItem = Schemas['ReferenceItemDto'] | Schemas['UnitDto'];
/** Catégories de produits et unités : même contrat (`{ name }`, compteur de produits). */
export type ReferenceKind = 'categories' | 'units';
