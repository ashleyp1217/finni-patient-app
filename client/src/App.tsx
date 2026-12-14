import { Alert, AppBar, Button, CircularProgress, Container, Toolbar, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { Navigate, Route, Routes } from 'react-router';
import { api } from './api';
import { LoginPage } from './pages/LoginPage';
import { PatientListPage } from './pages/PatientListPage';
import { PatientPage } from './pages/PatientPage';

export function App() {
  const me = useQuery({ queryKey: ['me'], queryFn: api.me });

  if (me.isPending) return <CircularProgress aria-label="Loading" sx={{ m: 4 }} />;
  if (me.isError) return <Alert severity="error">{me.error.message}. Reload to try again.</Alert>;
  if (!me.data) return <LoginPage />;

  // A full reload after logout clears all patient data from memory.
  const logout = () => api.logout().then(() => window.location.assign('/'));

  return (
    <>
      <AppBar position="static">
        <Toolbar sx={{ gap: 2 }}>
          <Typography sx={{ flexGrow: 1 }}>{me.data.name}</Typography>
          <Button color="inherit" onClick={logout}>Log out</Button>
        </Toolbar>
      </AppBar>
      <Container component="main" sx={{ py: 3 }}>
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
