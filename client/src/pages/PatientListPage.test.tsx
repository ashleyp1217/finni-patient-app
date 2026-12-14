import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, type Patient } from '../api';
import { renderWithProviders } from '../test/renderWithProviders';
import { PatientListPage } from './PatientListPage';

const records: Patient[] = Array.from({ length: 12 }, (_, index) => ({
  id: `patient-${index + 1}`,
  firstName: index === 0 ? 'Maya' : `Patient${index + 1}`,
  middleName: null,
  lastName: index === 0 ? 'Testa' : `Last${index + 1}`,
  dateOfBirth: '1990-04-12',
  status: (['active', 'inquiry', 'onboarding', 'churned'] as const)[index % 4],
  addressLine1: '1 Example Street',
  addressLine2: null,
  city: 'Springfield',
  state: 'CA',
  postalCode: '90000',
}));

function mockListPatients() {
  return vi.spyOn(api, 'listPatients').mockImplementation(async (query) => {
    let filtered = [...records];
    if (query.search) {
      const term = query.search.toLowerCase();
      filtered = filtered.filter((patient) => `${patient.firstName} ${patient.lastName}`.toLowerCase().includes(term));
    }
    if (query.statuses?.length) filtered = filtered.filter((patient) => query.statuses!.includes(patient.status));
    else if (query.status) filtered = filtered.filter((patient) => patient.status === query.status);
    const total = filtered.length;
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    return { items: filtered.slice((page - 1) * pageSize, page * pageSize), total };
  });
}

describe('PatientListPage', () => {
  afterEach(() => vi.restoreAllMocks());

  it('shows a spinner while the initial list request is pending', () => {
    vi.spyOn(api, 'listPatients').mockImplementation(() => new Promise(() => {}));
    renderWithProviders(<PatientListPage />);
    expect(screen.getByRole('progressbar', { name: 'Loading patients' })).toBeInTheDocument();
  });

  it('searches by name and paginates in groups of ten', async () => {
    const user = userEvent.setup();
    const listPatients = mockListPatients();
    renderWithProviders(<PatientListPage />);

    expect(await screen.findByText('Maya Testa')).toBeInTheDocument();
    expect(screen.getByText('1–10 of 12')).toBeInTheDocument();
    expect(listPatients).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1, pageSize: 10 }));

    await user.click(screen.getByRole('button', { name: 'Go to next page' }));
    await waitFor(() => expect(listPatients).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2, pageSize: 10 })));
    expect(await screen.findByText('Patient11 Last11')).toBeInTheDocument();

    const search = screen.getByRole('textbox', { name: 'Search by patient name' });
    await user.type(search, 'Maya');
    await waitFor(() => expect(listPatients).toHaveBeenLastCalledWith(expect.objectContaining({ search: 'Maya', page: 1 })));
    expect(await screen.findByText('Maya Testa')).toBeInTheDocument();
    expect(screen.queryByText('Patient11 Last11')).not.toBeInTheDocument();
  });

  it('filters by multiple selected statuses', async () => {
    const user = userEvent.setup();
    const listPatients = mockListPatients();
    renderWithProviders(<PatientListPage />);
    await screen.findByText('Maya Testa');

    const statusFilter = screen.getByRole('combobox', { name: /status/i });
    await user.click(statusFilter);
    await user.click(screen.getByRole('option', { name: 'Active' }));
    await user.click(screen.getByRole('option', { name: 'Inquiry' }));

    await waitFor(() => {
      expect(listPatients).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1, statuses: ['active', 'inquiry'] }));
    });
    const activeFilter = statusFilter.querySelector('.MuiChip-root');
    expect(activeFilter).toBeInTheDocument();
    expect(activeFilter).toHaveTextContent('Active');
    expect(activeFilter?.className).toContain('active');
  });

  it('changes the sort direction when a sortable header is clicked', async () => {
    const user = userEvent.setup();
    const listPatients = mockListPatients();
    renderWithProviders(<PatientListPage />);
    await screen.findByText('Maya Testa');

    const nameHeader = screen.getByRole('button', { name: 'Name' });
    await user.click(nameHeader);
    await waitFor(() => expect(listPatients).toHaveBeenLastCalledWith(expect.objectContaining({ sort: 'lastName', order: 'desc', page: 1 })));
  });
});
