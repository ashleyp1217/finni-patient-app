import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { CreatePatientInput } from '@patient-app/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, type Patient } from '../api';
import { renderWithProviders } from '../test/renderWithProviders';
import { PatientForm } from './PatientForm';

const existingPatient: Patient = {
  id: 'patient-1',
  firstName: 'Maya',
  middleName: 'Quinn',
  lastName: 'Testa',
  dateOfBirth: '1990-04-12',
  status: 'active',
  addressLine1: '1 Example Street',
  addressLine2: null,
  city: 'Springfield',
  state: 'CA',
  postalCode: '90000',
};

describe('PatientForm', () => {
  afterEach(() => vi.restoreAllMocks());

  it('creates a patient with a state abbreviation and selected status', async () => {
    const user = userEvent.setup();
    const input: CreatePatientInput = {
      firstName: 'Maya', middleName: null, lastName: 'Testa', dateOfBirth: '1990-04-12', status: 'active',
      addressLine1: '1 Example Street', addressLine2: null, city: 'Springfield', state: 'CA', postalCode: '90000',
    };
    const savedPatient: Patient = { ...input, id: 'patient-new' };
    const onSaved = vi.fn();
    const onCancel = vi.fn();
    const savePatient = vi.spyOn(api, 'savePatient').mockResolvedValue(savedPatient);
    renderWithProviders(<PatientForm onSaved={onSaved} onCancel={onCancel} />);

    await user.type(screen.getByRole('textbox', { name: 'First name' }), 'Maya');
    await user.type(screen.getByRole('textbox', { name: 'Last name' }), 'Testa');
    await user.type(screen.getByLabelText('Date of birth'), '1990-04-12');
    await user.type(screen.getByRole('textbox', { name: /address line 1/i }), '1 Example Street');
    await user.type(screen.getByRole('textbox', { name: /city/i }), 'Springfield');
    await user.selectOptions(screen.getByRole('combobox', { name: /state/i }), 'CA');
    await user.type(screen.getByRole('textbox', { name: /zip code/i }), '90000');

    await user.click(screen.getByRole('combobox', { name: 'Status' }));
    await user.click(screen.getByRole('option', { name: 'Active' }));
    await user.click(screen.getByRole('button', { name: /save patient/i }));

    await waitFor(() => expect(savePatient).toHaveBeenCalledWith(input, undefined));
    expect(onSaved).toHaveBeenCalledWith(savedPatient);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('shows the current status as a colored chip when editing', () => {
    vi.spyOn(api, 'savePatient').mockResolvedValue(existingPatient);
    renderWithProviders(<PatientForm patient={existingPatient} onSaved={vi.fn()} onCancel={vi.fn()} />);

    const statusSelect = screen.getByRole('combobox', { name: 'Status' });
    const selectedChip = within(statusSelect).getByText('Active');
    expect(selectedChip).toBeInTheDocument();
    expect(selectedChip.closest('.MuiChip-root')?.className).toContain('active');
  });

  it('shows schema validation errors before saving incomplete data', async () => {
    const user = userEvent.setup();
    const savePatient = vi.spyOn(api, 'savePatient');
    renderWithProviders(<PatientForm onSaved={vi.fn()} onCancel={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /save patient/i }));

    expect(await screen.findAllByText('Required')).not.toHaveLength(0);
    expect(savePatient).not.toHaveBeenCalled();
  });
});
