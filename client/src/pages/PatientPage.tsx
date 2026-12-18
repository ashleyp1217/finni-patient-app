import { Alert, Avatar, Button, CircularProgress, Link, Paper, Stack, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router';
import { api } from '../api';
import { PatientForm } from '../components/PatientForm';
import { PatientStatusChip } from '../components/PatientStatusChip';
import styles from './PatientPage.module.css';

function formatDateOfBirth(date: string) {
  const [year, month, day] = date.split('-');
  return `${month}/${day}/${year}`;
}

function getAge(dateOfBirth: string) {
  const [birthYear, birthMonth, birthDay] = dateOfBirth.split('-').map(Number);
  const today = new Date();
  const birthdayHasPassed = today.getMonth() + 1 > birthMonth
    || (today.getMonth() + 1 === birthMonth && today.getDate() >= birthDay);
  return today.getFullYear() - birthYear - (birthdayHasPassed ? 0 : 1);
}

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
  const age = p ? getAge(p.dateOfBirth) : null;

  return (
    <Stack className={styles.page}>
      <Link component={RouterLink} to="/" underline="none" className={styles.back}>←&nbsp; Back to patients</Link>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} className={styles.heading}>
        <Stack direction="row" className={styles.patientHeading}>
          {p && <Avatar variant="rounded" className={styles.avatar}>
            {(p.firstName[0] + p.lastName[0]).toUpperCase()}
          </Avatar>}
          <Stack spacing={0.35}>
            {!p && <Typography variant="overline" className={styles.eyebrow}>Patient workspace</Typography>}
            <Stack direction="row" spacing={1} className={styles.titleLine}>
              <Typography variant="h5" component="h1" className={styles.title}>
                {p ? `${p.firstName} ${p.middleName ? `${p.middleName} ` : ''}${p.lastName}` : 'Add a patient'}
              </Typography>
              {p && <PatientStatusChip status={p.status} />}
            </Stack>
          </Stack>
        </Stack>
        {p && !editing && <Button color="secondary" variant="contained" className={styles.editButton} onClick={() => setEditing(true)}>✎&nbsp; Edit patient</Button>}
      </Stack>
      {!p || editing ? (
        <Paper className={styles.formCard}>
          <PatientForm
            patient={p}
            onSaved={() => {
              setEditing(false);
              if (!id) navigate('/', { replace: true, state: { newPatient: true } });
            }}
            onCancel={() => (p ? setEditing(false) : navigate('/'))}
          />
        </Paper>
      ) : (
          <div className={styles.detailGrid}>
            <Paper variant="outlined" className={styles.detailCard}>
              <Typography className={styles.sectionTitle}>Personal information</Typography>
              <div className={styles.detailItems}>
                <div><Typography variant="overline" className={styles.label}>First name</Typography><Typography fontWeight={600}>{p.firstName}</Typography></div>
                <div><Typography variant="overline" className={styles.label}>Middle name</Typography><Typography fontWeight={600}>{p.middleName || '—'}</Typography></div>
                <div><Typography variant="overline" className={styles.label}>Last name</Typography><Typography fontWeight={600}>{p.lastName}</Typography></div>
                <div><Typography variant="overline" className={styles.label}>Date of birth (MM/DD/YYYY)</Typography><Typography fontWeight={600}>{formatDateOfBirth(p.dateOfBirth)}</Typography></div>
                <div><Typography variant="overline" className={styles.label}>Age</Typography><Typography fontWeight={600}>{age} {age === 1 ? 'year' : 'years'}</Typography></div>
              </div>
            </Paper>
            <Paper variant="outlined" className={`${styles.detailCard} ${styles.addressCard}`}>
              <Typography className={styles.sectionTitle}>Address</Typography>
              <Typography fontWeight={600}>{[p.addressLine1, p.addressLine2].filter(Boolean).join(', ') || '—'}</Typography>
              <Typography color="text.secondary">{[p.city, [p.state, p.postalCode].filter(Boolean).join(' ')].filter(Boolean).join(', ')}</Typography>
            </Paper>
          </div>
      )}
    </Stack>
  );
}
