import { Alert, Button, Container, Stack, TextField, Typography } from '@mui/material';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api } from '../api';

export function LoginPage() {
  const queryClient = useQueryClient();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const login = useMutation({
    mutationFn: () => api.login(email, password),
    onSuccess: (provider) => queryClient.setQueryData(['me'], provider),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    login.mutate();
  }

  return (
    <Container component="main" maxWidth="xs" sx={{ py: 8 }}>
      <Stack component="form" spacing={2} onSubmit={submit}>
        <Typography variant="h5" component="h1">Log in to patient records</Typography>
        {login.isError && <Alert severity="error">{login.error.message}</Alert>}
        <TextField label="Email" type="email" autoComplete="username" required
          value={email} onChange={(e) => setEmail(e.target.value)} />
        <TextField label="Password" type="password" autoComplete="current-password" required
          value={password} onChange={(e) => setPassword(e.target.value)} />
        <Button type="submit" variant="contained" disabled={login.isPending}>Log in</Button>
      </Stack>
    </Container>
  );
}
