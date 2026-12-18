import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { api, type Patient } from '../api';
import { renderWithProviders } from '../test/renderWithProviders';
import { PatientListPage } from './PatientListPage';
import { PatientPage } from './PatientPage';

describe('Patient creation', () => {
  it('returns to the list with the new patient after saving the required fields', async () => {
    const user = userEvent.setup();
    const patients: Patient[] = [];
    vi.spyOn(api, 'listPatients').mockImplementation(async () => ({ items: [...patients], total: patients.length }));
    const save = vi.spyOn(api, 'savePatient').mockImplementation(async (input) => {
      const patient = { ...input, id: 'new-patient' };
      patients.push(patient);
      return patient;
    });
    renderWithProviders(
      <Routes>
        <Route path="/" element={<PatientListPage />} />
        <Route path="/patients/new" element={<PatientPage />} />
      </Routes>,
    );

    await user.click(await screen.findByRole('link', { name: 'Add patient' }));
    await user.type(screen.getByRole('textbox', { name: 'First name' }), 'Maya');
    await user.type(screen.getByRole('textbox', { name: 'Last name' }), 'Testa');
    await user.type(screen.getByLabelText('Date of birth'), '1990-04-12');
    await user.click(screen.getByRole('combobox', { name: 'Status' }));
    await user.click(screen.getByRole('option', { name: 'Active' }));
    await user.click(screen.getByRole('button', { name: /save patient/i }));

    expect(await screen.findByText('Maya Testa')).toBeInTheDocument();
    expect(save).toHaveBeenCalledWith(expect.objectContaining({
      firstName: 'Maya', lastName: 'Testa', dateOfBirth: '1990-04-12', status: 'active',
    }), undefined);
    expect(api.listPatients).toHaveBeenLastCalledWith(expect.objectContaining({ sort: 'createdAt', order: 'desc' }));
  });
});
