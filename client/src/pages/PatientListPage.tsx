import { Alert, Button, Chip, LinearProgress, Link, MenuItem, Paper, Stack, Table, TableBody,
  TableCell, TableContainer, TableHead, TablePagination, TableRow, TableSortLabel, TextField,
  Typography } from '@mui/material';
import { PATIENT_STATUSES, type ListPatientsQuery, type PatientStatus } from '@patient-app/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { api } from '../api';

const columns = [
  { key: 'lastName', label: 'Name' },
  { key: 'dateOfBirth', label: 'Date of birth' },
  { key: 'status', label: 'Status' },
] as const;

export function PatientListPage() {
  // Search terms stay in component state, out of the address bar and history.
  const [query, setQuery] = useState<Partial<ListPatientsQuery>>({
    page: 1, pageSize: 20, sort: 'lastName', order: 'asc',
  });
  const patients = useQuery({
    queryKey: ['patients', query],
    queryFn: () => api.listPatients(query),
    placeholderData: keepPreviousData,
  });
  const update = (changes: Partial<ListPatientsQuery>) =>
    setQuery((q) => ({ ...q, page: 1, ...changes }));

  return (
    <Stack spacing={2}>
      <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
        <Typography variant="h5" component="h1">Patients</Typography>
        <Button variant="contained" component={RouterLink} to="/patients/new">Add patient</Button>
      </Stack>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <TextField label="Search by name" fullWidth size="small"
          onChange={(e) => update({ search: e.target.value })} />
        <TextField select label="Status" size="small" sx={{ minWidth: 180 }}
          value={query.status ?? 'all'}
          onChange={(e) => update({
            status: e.target.value === 'all' ? undefined : (e.target.value as PatientStatus),
          })}>
          <MenuItem value="all">All statuses</MenuItem>
          {PATIENT_STATUSES.map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
        </TextField>
      </Stack>
      {patients.isFetching && <LinearProgress aria-label="Loading patients" />}
      {patients.isError && <Alert severity="error">{patients.error.message}</Alert>}
      {patients.data && (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                {columns.map(({ key, label }) => (
                  <TableCell key={key}>
                    <TableSortLabel active={query.sort === key} direction={query.order}
                      onClick={() => update({
                        sort: key,
                        order: query.sort === key && query.order === 'asc' ? 'desc' : 'asc',
                      })}>
                      {label}
                    </TableSortLabel>
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {patients.data.items.map((p) => (
                <TableRow key={p.id} hover>
                  <TableCell>
                    <Link component={RouterLink} to={`/patients/${p.id}`}>
                      {p.lastName}, {p.firstName} {p.middleName}
                    </Link>
                  </TableCell>
                  <TableCell>{p.dateOfBirth}</TableCell>
                  <TableCell><Chip size="small" label={p.status} /></TableCell>
                </TableRow>
              ))}
              {patients.data.items.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3}>No patients found. Change your search or add one.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          <TablePagination component="div" count={patients.data.total} rowsPerPage={20}
            rowsPerPageOptions={[20]} page={(query.page ?? 1) - 1}
            onPageChange={(_, page) => update({ page: page + 1 })} />
        </TableContainer>
      )}
    </Stack>
  );
}
