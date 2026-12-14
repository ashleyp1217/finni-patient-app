import { Alert, Button, InputAdornment, Paper, Stack, TextField, Typography } from '@mui/material';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api } from '../api';
import styles from './LoginPage.module.css';

export function LoginPage() {
  const queryClient = useQueryClient();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const login = useMutation({
    mutationFn: () => api.login(email, password),
    onSuccess: (provider) => queryClient.setQueryData(['me'], provider),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    login.mutate();
  }

  return (
    <Stack component="main" className={styles.page}>
      <Paper className={styles.card}>
        <Stack className={styles.welcome}>
          <Stack direction="row" spacing={1.25} alignItems="center" className={styles.brand}>
            <img src="/assets/finni-health-logo.svg" alt="finni health" width="86" height="32" />
          </Stack>
          <Stack className={styles.message}>
            <Typography variant="overline" className={styles.eyebrow}>Provider workspace</Typography>
            <Typography component="h2" className={styles.headline}>Your patient records, clearly in view.</Typography>
            <Typography className={styles.description}>A focused place to review patient details and keep your roster organized.</Typography>
          </Stack>
          <Typography variant="caption" className={styles.note}>Patient records workspace</Typography>
        </Stack>
        <Stack component="form" spacing={2.2} onSubmit={submit} className={styles.form}>
          <Typography variant="h5" component="h1" className={styles.formTitle}>Welcome back</Typography>
          <Typography color="text.secondary" className={styles.formDescription}>Sign in to continue to your patient list.</Typography>
          {login.isError && <Alert severity="error">{login.error.message}</Alert>}
          <TextField label="Email address" type="email" autoComplete="username" required
            value={email} onChange={(e) => setEmail(e.target.value)} />
          <TextField label="Password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required
            value={password} onChange={(e) => setPassword(e.target.value)}
            slotProps={{ input: { endAdornment: (
              <InputAdornment position="end">
                <Button type="button" size="small" onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}>
                  {showPassword ? 'Hide' : 'Show'}
                </Button>
              </InputAdornment>
            ) } }} />
          <Button type="submit" variant="contained" color="secondary" className={styles.submit} disabled={login.isPending} endIcon={!login.isPending ? <span>→</span> : undefined}>
            {login.isPending ? 'Signing in…' : 'Sign in'}
          </Button>
        </Stack>
      </Paper>
    </Stack>
  );
}
