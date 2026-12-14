import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api';
import { App } from '../App';
import { LoginPage } from './LoginPage';
import { renderWithProviders } from '../test/renderWithProviders';

describe('LoginPage', () => {
  afterEach(() => vi.restoreAllMocks());

  it('signs in and continues to the patient list', async () => {
    const user = userEvent.setup();
    vi.spyOn(api, 'me').mockResolvedValue(null);
    vi.spyOn(api, 'login').mockResolvedValue({ id: 'provider-1', name: 'Jordan Davis', email: 'jordan@example.com' });
    vi.spyOn(api, 'listPatients').mockResolvedValue({ items: [], total: 0 });

    renderWithProviders(<App />);

    await user.type(await screen.findByRole('textbox', { name: /email address/i }), 'jordan@example.com');
    await user.type(screen.getByLabelText(/password/i, { selector: 'input' }), 'secure-password');
    await user.click(screen.getByRole('button', { name: /^Sign in/ }));

    await screen.findByRole('heading', { name: 'Patients' });
    expect(api.login).toHaveBeenCalledWith('jordan@example.com', 'secure-password');
    expect(api.listPatients).toHaveBeenCalledWith(expect.objectContaining({ page: 1, pageSize: 10 }));
  });

  it('shows an authentication error and allows the password to be revealed', async () => {
    const user = userEvent.setup();
    vi.spyOn(api, 'login').mockRejectedValue(new Error('Invalid email or password'));
    renderWithProviders(<LoginPage />);

    const password = screen.getByLabelText(/password/i, { selector: 'input' });
    expect(password).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(password).toHaveAttribute('type', 'text');
    await user.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(password).toHaveAttribute('type', 'password');

    await user.type(screen.getByRole('textbox', { name: /email address/i }), 'jordan@example.com');
    await user.type(password, 'wrong-password');
    fireEvent.submit(password.closest('form')!);

    expect(await screen.findByText('Invalid email or password')).toBeInTheDocument();
  });

  it('disables the submit button while the request is pending', async () => {
    const user = userEvent.setup();
    vi.spyOn(api, 'login').mockImplementation(() => new Promise(() => {}));
    renderWithProviders(<LoginPage />);

    await user.type(screen.getByRole('textbox', { name: /email address/i }), 'jordan@example.com');
    await user.type(screen.getByLabelText(/password/i, { selector: 'input' }), 'secure-password');
    await user.click(screen.getByRole('button', { name: /^Sign in/ }));

    await waitFor(() => expect(screen.getByRole('button', { name: 'Signing in…' })).toBeDisabled());
  });
});
