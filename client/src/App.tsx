import { useEffect, useState } from 'react';
import type { HealthResponse } from '@patient-app/shared';

export function App() {
  const [message, setMessage] = useState('Checking the server…');

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json() as Promise<HealthResponse>)
      .then((health) =>
        setMessage(
          health.database === 'up'
            ? 'Server and database are connected.'
            : 'Server is up, but the database is unreachable. Is Postgres running?',
        ),
      )
      .catch(() => setMessage('Cannot reach the server. Is it running?'));
  }, []);

  return (
    <main>
      <h1>Patient records</h1>
      <p role="status">{message}</p>
    </main>
  );
}
