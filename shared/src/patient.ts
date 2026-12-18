import { z } from 'zod';
import { PATIENT_STATUSES } from './status';

const required = z.string().trim().min(1, 'Required').max(100);
// An omitted field stays omitted, so a partial update never erases it.
const optional = z.string().trim().max(100).transform((v) => v || null).nullable().optional();

export const createPatientSchema = z.strictObject({
  firstName: required,
  middleName: optional,
  lastName: required,
  dateOfBirth: z.iso
    .date('Use YYYY-MM-DD')
    .refine((d) => d >= '1900-01-01', 'Must be 1900 or later')
    .refine((d) => d <= new Date().toISOString().slice(0, 10), 'Cannot be in the future'),
  status: z.enum(PATIENT_STATUSES),
  addressLine1: optional,
  addressLine2: optional,
  city: optional,
  state: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/, 'Use a 2-letter code').or(z.literal('').transform(() => null)).nullable().optional(),
  postalCode: z.string().trim().regex(/^\d{5}(-\d{4})?$/, 'Use 12345 or 12345-6789').or(z.literal('').transform(() => null)).nullable().optional(),
});

export const updatePatientSchema = createPatientSchema
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Provide at least one field');

export const listPatientsSchema = z.strictObject({
  search: z.string().trim().max(100).optional(),
  status: z.enum(PATIENT_STATUSES).optional(),
  statuses: z.preprocess(
    (value) => value === undefined ? undefined : Array.isArray(value) ? value : [value],
    z.array(z.enum(PATIENT_STATUSES)).max(PATIENT_STATUSES.length),
  ).optional(),
  sort: z.enum(['lastName', 'firstName', 'dateOfBirth', 'status', 'createdAt']).default('lastName'),
  order: z.enum(['asc', 'desc']).default('asc'),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const patientIdSchema = z.uuid();

export type CreatePatientInput = z.infer<typeof createPatientSchema>;
export type UpdatePatientInput = z.infer<typeof updatePatientSchema>;
export type ListPatientsQuery = z.infer<typeof listPatientsSchema>;
