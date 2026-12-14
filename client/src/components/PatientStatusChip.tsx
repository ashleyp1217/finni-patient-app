import { Chip } from '@mui/material';
import type { PatientStatus } from '@patient-app/shared';
import styles from './PatientStatusChip.module.css';

type Props = { status: PatientStatus };

export function PatientStatusChip({ status }: Props) {
  return <Chip size="small" label={status[0].toUpperCase() + status.slice(1)} className={`${styles.chip} ${styles[status]}`} />;
}
