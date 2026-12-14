import { Alert, Button, CircularProgress, Link, Paper, Stack, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router';
import { api } from '../api';
import { PatientForm } from '../components/PatientForm';

export function PatientPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const patient = useQuery({
    queryKey: ['patients', id],
    queryFn: () => api.getPatient(id!),
    enabled: Boolean(id),
  });

  if (id && patient.isPending) return <CircularProgress aria-label="Loading patient" />;
  if (patient.isError) return <Alert severity="error">{patient.error.message}</Alert>;
  const p = patient.data;

  return (
    <Stack spacing={2}>
      <Link component={RouterLink} to="/">Back to patients</Link>
      <Typography variant="h5" component="h1">
        {p ? `${p.firstName} ${p.middleName ?? ''} ${p.lastName}` : 'Add patient'}
      </Typography>
      <Paper sx={{ p: 3 }}>
        {!p || editing ? (
          <PatientForm
            patient={p}
            onSaved={(saved) => {
              setEditing(false);
              if (!id) navigate(`/patients/${saved.id}`, { replace: true });
            }}
            onCancel={() => (p ? setEditing(false) : navigate('/'))}
          />
        ) : (
          <Stack spacing={1} sx={{ alignItems: 'flex-start' }}>
            <Typography>Date of birth: {p.dateOfBirth}</Typography>
            <Typography>Status: {p.status}</Typography>
            <Typography>
              Address: {[p.addressLine1, p.addressLine2, p.city, `${p.state} ${p.postalCode}`]
                .filter(Boolean).join(', ')}
            </Typography>
            <Button variant="contained" onClick={() => setEditing(true)}>Edit patient</Button>
          </Stack>
        )}
      </Paper>
    </Stack>
  );
}
