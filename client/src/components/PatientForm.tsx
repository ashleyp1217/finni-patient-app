import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Box, Button, Stack, TextField } from '@mui/material';
import { PATIENT_STATUSES, createPatientSchema, type CreatePatientInput } from '@patient-app/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { api, type Patient } from '../api';

type FormValues = z.input<typeof createPatientSchema>;

const fields = [
  ['firstName', 'First name'],
  ['middleName', 'Middle name (optional)'],
  ['lastName', 'Last name'],
  ['dateOfBirth', 'Date of birth'],
  ['status', 'Status'],
  ['addressLine1', 'Address line 1'],
  ['addressLine2', 'Address line 2 (optional)'],
  ['city', 'City'],
  ['state', 'State (2 letters)'],
  ['postalCode', 'ZIP code'],
] as const;

type Props = { patient?: Patient; onSaved: (p: Patient) => void; onCancel: () => void };

export function PatientForm({ patient, onSaved, onCancel }: Props) {
  const queryClient = useQueryClient();
  // Only form fields: the schema rejects extras such as id.
  const defaultValues = Object.fromEntries(
    fields.map(([name]) => [name, patient?.[name] ?? (name === 'status' ? 'inquiry' : '')]),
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
    <Stack component="form" spacing={2} noValidate
      onSubmit={handleSubmit((values) => save.mutate(values))}>
      {save.isError && <Alert severity="error">{save.error.message}</Alert>}
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { sm: '1fr 1fr' } }}>
        {fields.map(([name, label]) => {
          // MUI needs the ref on the input itself, so saved values show when editing.
          const { ref, ...inputProps } = register(name);
          return (
            <TextField key={name} label={label} {...inputProps} inputRef={ref}
              type={name === 'dateOfBirth' ? 'date' : 'text'}
              select={name === 'status'}
              error={Boolean(formState.errors[name])}
              helperText={formState.errors[name]?.message}
              slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}>
              {name === 'status'
                ? PATIENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)
                : null}
            </TextField>
          );
        })}
      </Box>
      <Stack direction="row" spacing={1}>
        <Button type="submit" variant="contained" disabled={save.isPending}>Save patient</Button>
        <Button onClick={onCancel}>Cancel</Button>
      </Stack>
    </Stack>
  );
}
