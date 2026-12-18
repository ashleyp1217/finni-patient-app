import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Box, Button, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { PATIENT_STATUSES, createPatientSchema, type CreatePatientInput } from '@patient-app/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { usaStates } from 'typed-usa-states/dist/states';
import type { z } from 'zod';
import { api, type Patient } from '../api';
import { PatientStatusChip } from './PatientStatusChip';
import styles from './PatientForm.module.css';

type FormValues = z.input<typeof createPatientSchema>;

const sections = [
  {
    title: 'Personal details',
    description: 'Basic information used to identify this patient.',
    fields: [
      ['firstName', 'First name'], ['middleName', 'Middle name (optional)'], ['lastName', 'Last name'],
      ['dateOfBirth', 'Date of birth'], ['status', 'Status'],
    ],
  },
  {
    title: 'Address',
    description: 'Current mailing address.',
    fields: [
      ['addressLine1', 'Address line 1 (optional)'], ['addressLine2', 'Address line 2 (optional)'],
      ['city', 'City (optional)'], ['state', 'State (optional)'], ['postalCode', 'ZIP code (optional)'],
    ],
  },
] as const;
const fieldNames = [
  'firstName', 'middleName', 'lastName', 'dateOfBirth', 'status',
  'addressLine1', 'addressLine2', 'city', 'state', 'postalCode',
] as const;
const usStates = usaStates
  .filter((state) => !state.territory && state.abbreviation !== 'DC')
  .sort((a, b) => a.name.localeCompare(b.name));

type Props = { patient?: Patient; onSaved: (p: Patient) => void; onCancel: () => void };

export function PatientForm({ patient, onSaved, onCancel }: Props) {
  const queryClient = useQueryClient();
  // Only form fields: the schema rejects extras such as id.
  const defaultValues = Object.fromEntries(
    fieldNames.map((name) => [name, patient?.[name] ?? (name === 'status' ? 'inquiry' : '')]),
  ) as FormValues;
  const { register, handleSubmit, formState } = useForm<FormValues, unknown, CreatePatientInput>({
    resolver: zodResolver(createPatientSchema),
    defaultValues,
  });
  const save = useMutation({
    mutationFn: (input: CreatePatientInput) => api.savePatient(input, patient?.id),
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: ['patients'] });
      onSaved(saved);
    },
  });

  return (
    <Stack component="form" className={styles.form} noValidate
      onSubmit={handleSubmit((values) => save.mutate(values))}>
      {save.isError && <Alert severity="error">{save.error.message}</Alert>}
      {sections.map(({ title, description, fields: sectionFields }) => (
        <Box key={title} className={styles.section}>
          <Typography className={styles.sectionTitle}>{title}</Typography>
          <Typography variant="body2" color="text.secondary" className={styles.description}>{description}</Typography>
          <Box className={styles.fields}>
            {sectionFields.map(([name, label]) => {
              // MUI needs the ref on the input itself, so saved values show when editing.
              const { ref, ...inputProps } = register(name);
              const spanClass = name === 'addressLine1' || name === 'addressLine2'
                ? styles.spanSix
                : ['city', 'state', 'postalCode', 'middleName', 'lastName'].includes(name)
                  ? styles.spanTwo
                  : styles.spanThree;
              return (
                <TextField key={name} label={label} {...inputProps} inputRef={ref}
                  className={`${styles.field} ${spanClass}`}
                  defaultValue={name === 'status' ? defaultValues.status : undefined}
                  type={name === 'dateOfBirth' ? 'date' : 'text'}
                  select={name === 'status' || name === 'state'}
                  error={Boolean(formState.errors[name])}
                  helperText={formState.errors[name]?.message}
                  slotProps={{ select: { native: name === 'state' }, inputLabel: { shrink: true } }}>
                  {name === 'status' && PATIENT_STATUSES.map((status) => (
                    <MenuItem key={status} value={status}><PatientStatusChip status={status} /></MenuItem>
                  ))}
                  {name === 'state' && <option value="">Select a state</option>}
                  {name === 'state' && usStates.map((state) => (
                    <option key={state.abbreviation} value={state.abbreviation}>{state.name}</option>
                  ))}
                </TextField>
              );
            })}
          </Box>
        </Box>
      ))}
      <Stack direction="row" className={styles.actions}>
        <Button type="submit" variant="contained" color="secondary" className={styles.save} disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save patient'}&nbsp; →</Button>
        <Button onClick={onCancel} variant="outlined" color="inherit">Cancel</Button>
      </Stack>
    </Stack>
  );
}
