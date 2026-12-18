import { Alert, Avatar, Button, Checkbox, Chip, CircularProgress, FormControl, InputLabel, LinearProgress, Link, ListItemText, MenuItem, OutlinedInput, Paper, Select, Stack, Table, TableBody,
  TableCell, TableContainer, TableHead, TablePagination, TableRow, TableSortLabel, TextField,
  Typography } from '@mui/material';
import { PATIENT_STATUSES, type ListPatientsQuery, type PatientStatus } from '@patient-app/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Link as RouterLink, useLocation } from 'react-router';
import { api } from '../api';
import { PatientStatusChip } from '../components/PatientStatusChip';
import styles from './PatientListPage.module.css';

const columns = [
  { key: 'lastName', label: 'Name', defaultWidth: 580, minWidth: 220 },
  { key: 'dateOfBirth', label: 'Date of birth (MM/DD/YYYY)', defaultWidth: 350, minWidth: 250 },
  { key: 'status', label: 'Status', defaultWidth: 230, minWidth: 150 },
] as const;
type ColumnKey = (typeof columns)[number]['key'];
type ColumnWidths = Record<ColumnKey, number>;
const columnWidthsStorageKey = 'patient-list-column-widths-v1';

function loadColumnWidths(): ColumnWidths {
  try {
    const saved = JSON.parse(localStorage.getItem(columnWidthsStorageKey) ?? '{}') as Partial<ColumnWidths>;
    return Object.fromEntries(columns.map(({ key, defaultWidth, minWidth }) => {
      const width = saved[key];
      return [key, typeof width === 'number' && Number.isFinite(width) ? Math.max(minWidth, width) : defaultWidth];
    })) as ColumnWidths;
  } catch {
    return Object.fromEntries(columns.map(({ key, defaultWidth }) => [key, defaultWidth])) as ColumnWidths;
  }
}

function formatDateOfBirth(date: string) {
  const [year, month, day] = date.split('-');
  return `${month}/${day}/${year}`;
}

export function PatientListPage() {
  const location = useLocation();
  const [columnWidths, setColumnWidths] = useState<ColumnWidths>(loadColumnWidths);
  const resize = useRef<{ key: ColumnKey; startX: number; startWidth: number } | null>(null);
  const tableWidth = columns.reduce((total, { key }) => total + columnWidths[key], 0);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      try {
        localStorage.setItem(columnWidthsStorageKey, JSON.stringify(columnWidths));
      } catch {
        // The resized widths remain in component state when browser storage is unavailable.
      }
    }, 150);
    return () => window.clearTimeout(timeout);
  }, [columnWidths]);

  // Search terms stay in component state, out of the address bar and history.
  const [query, setQuery] = useState<Partial<ListPatientsQuery>>({
    page: 1, pageSize: 10, sort: location.state?.newPatient ? 'createdAt' : 'lastName', order: location.state?.newPatient ? 'desc' : 'asc',
  });
  const patients = useQuery({
    queryKey: ['patients', query],
    queryFn: () => api.listPatients(query),
    placeholderData: keepPreviousData,
  });
  const update = (changes: Partial<ListPatientsQuery>) =>
    setQuery((q) => ({ ...q, page: 1, ...changes }));

  return (
    <Stack className={styles.page}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} className={styles.heading}>
        <Stack spacing={0.5}>
          <Typography variant="overline" className={styles.eyebrow}>Patient workspace</Typography>
          <Typography variant="h5" component="h1" className={styles.title}>Patients</Typography>
          <Typography color="text.secondary">Review and manage the patients assigned to you.</Typography>
        </Stack>
        <Button component={RouterLink} to="/patients/new" variant="contained" color="secondary">Add patient</Button>
      </Stack>
      <Paper className={styles.card}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} className={styles.toolbar}>
        <TextField label="Search by patient name" fullWidth size="small"
          onChange={(e) => update({ search: e.target.value })} />
        <FormControl size="small" className={styles.statusFilter}>
          <InputLabel id="status-filter-label" shrink>Status</InputLabel>
          <Select
            multiple
            displayEmpty
            value={query.statuses ?? []}
            className={styles.statusSelect}
            labelId="status-filter-label"
            label="Status"
            input={<OutlinedInput label="Status" />}
            renderValue={(selected) => selected.length === 0
              ? <Typography color="text.secondary">All statuses</Typography>
              : <Stack direction="row" className={styles.selectedStatuses}>
                {(selected as PatientStatus[]).map((status) => (
                  <Chip key={status} size="small" label={status[0].toUpperCase() + status.slice(1)} className={`${styles.statusChip} ${styles[status]}`} />
                ))}
              </Stack>}
            onChange={(event) => update({ status: undefined, statuses: event.target.value as PatientStatus[] })}
            inputProps={{ 'aria-label': 'Filter by patient status' }}
          >
            {PATIENT_STATUSES.map((status) => {
              const selected = (query.statuses ?? []).includes(status);
              return (
                <MenuItem key={status} value={status}>
                  <Checkbox checked={selected} size="small" />
                  <ListItemText primary={status[0].toUpperCase() + status.slice(1)} />
                </MenuItem>
              );
            })}
          </Select>
        </FormControl>
        <Typography variant="caption" color="text.secondary" className={styles.count}>
          {patients.data ? `${patients.data.total} patients` : ' '}
        </Typography>
      </Stack>
      {patients.isPending && (
        <Stack alignItems="center" justifyContent="center" className={styles.loading}>
          <CircularProgress aria-label="Loading patients" />
        </Stack>
      )}
      {patients.isFetching && patients.data && <LinearProgress aria-label="Refreshing patients" />}
      {patients.isError && <Alert severity="error">{patients.error.message}</Alert>}
      {patients.data && (
        <TableContainer>
          <Table className={styles.table} style={{ width: tableWidth }}>
            <colgroup>
              {columns.map(({ key }) => <col key={key} style={{ width: columnWidths[key] }} />)}
            </colgroup>
            <TableHead>
              <TableRow>
                {columns.map(({ key, label, minWidth }) => (
                  <TableCell key={key} className={styles.headerCell}>
                    <TableSortLabel active={query.sort === key} direction={query.order}
                      onClick={() => update({
                        sort: key,
                        order: query.sort === key && query.order === 'asc' ? 'desc' : 'asc',
                      })}>
                      {label}
                    </TableSortLabel>
                    <button
                      type="button"
                      className={styles.resizeHandle}
                      role="separator"
                      tabIndex={0}
                      aria-label={`Resize ${label} column`}
                      aria-orientation="vertical"
                      aria-valuemin={minWidth}
                      aria-valuenow={columnWidths[key]}
                      aria-valuetext={`${columnWidths[key]} pixels`}
                      onPointerDown={(event) => {
                        event.preventDefault();
                        resize.current = { key, startX: event.clientX, startWidth: columnWidths[key] };
                        event.currentTarget.setPointerCapture(event.pointerId);
                      }}
                      onPointerMove={(event) => {
                        const activeResize = resize.current;
                        if (!activeResize) return;
                        const column = columns.find(({ key: columnKey }) => columnKey === activeResize.key)!;
                        setColumnWidths((widths) => ({
                          ...widths,
                          [activeResize.key]: Math.max(column.minWidth, activeResize.startWidth + event.clientX - activeResize.startX),
                        }));
                      }}
                      onPointerUp={(event) => {
                        resize.current = null;
                        event.currentTarget.releasePointerCapture(event.pointerId);
                      }}
                      onPointerCancel={() => { resize.current = null; }}
                      onKeyDown={(event) => {
                        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
                        event.preventDefault();
                        setColumnWidths((widths) => ({
                          ...widths,
                          [key]: Math.max(minWidth, widths[key] + (event.key === 'ArrowRight' ? 16 : -16)),
                        }));
                      }}
                    />
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {patients.data.items.map((p) => (
                <TableRow key={p.id} hover>
                  <TableCell>
                    <Link component={RouterLink} to={`/patients/${p.id}`} className={styles.patientLink}>
                      <Stack direction="row" spacing={2.5} alignItems="center">
                        <Avatar variant="rounded" className={styles.avatar}>
                          {(p.firstName[0] + p.lastName[0]).toUpperCase()}
                        </Avatar>
                        <span className={styles.patientName}>{p.firstName} {p.middleName ? `${p.middleName} ` : ''}{p.lastName}</span>
                      </Stack>
                    </Link>
                  </TableCell>
                  <TableCell>{formatDateOfBirth(p.dateOfBirth)}</TableCell>
                  <TableCell><PatientStatusChip status={p.status} /></TableCell>
                </TableRow>
              ))}
              {patients.data.items.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3} className={styles.empty}>No patients found. Change your search or add one.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          <TablePagination component="div" count={patients.data.total} rowsPerPage={10}
            rowsPerPageOptions={[10]} page={(query.page ?? 1) - 1}
            onPageChange={(_, page) => update({ page: page + 1 })} />
        </TableContainer>
      )}
      </Paper>
    </Stack>
  );
}
