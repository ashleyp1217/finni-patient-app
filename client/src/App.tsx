import { Alert, AppBar, Avatar, Button, CircularProgress, Container, Stack, Toolbar, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { Navigate, Route, Routes } from 'react-router';
import { api } from './api';
import { LoginPage } from './pages/LoginPage';
import { PatientListPage } from './pages/PatientListPage';
import { PatientPage } from './pages/PatientPage';
import styles from './App.module.css';

export function App() {
  const me = useQuery({ queryKey: ['me'], queryFn: api.me });

  if (me.isPending) return <CircularProgress aria-label="Loading" sx={{ m: 4 }} />;
  if (me.isError) return <Alert severity="error">{me.error.message}. Reload to try again.</Alert>;
  if (!me.data) return <LoginPage />;

  // A full reload after logout clears all patient data from memory.
  const logout = () => api.logout().then(() => window.location.assign('/'));

  return (
    <>
      <AppBar position="sticky" color="inherit" elevation={0} className={styles.bar}>
        <Toolbar className={styles.toolbar}>
          <div className={styles.brand}>
            <img src="/assets/finni-health-logo.svg" alt="finni health" width="86" height="32" />
          </div>
          <Avatar className={styles.providerAvatar}>
            {me.data.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()}
          </Avatar>
          <Typography color="text.secondary" className={styles.providerName} sx={{ display: { xs: 'none', sm: 'block' } }}>{me.data.name}</Typography>
          <Button color="inherit" onClick={logout} className={styles.logout}>Log out</Button>
        </Toolbar>
      </AppBar>
      <Container component="main" maxWidth={false} className={styles.main}>
        <Routes>
          <Route path="/" element={<PatientListPage />} />
          <Route path="/patients/new" element={<PatientPage />} />
          <Route path="/patients/:id" element={<PatientPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Container>
    </>
  );
}
