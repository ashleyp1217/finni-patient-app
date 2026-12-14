import { Router, type Response } from 'express';
import {
  createPatientSchema,
  listPatientsSchema,
  patientIdSchema,
  updatePatientSchema,
} from '@patient-app/shared';
import { requireAuth } from '../middleware/requireAuth';
import * as service from '../services/patientService';

export const patientRouter = Router();

patientRouter.use(requireAuth, (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

type Issues = { issues: { path: PropertyKey[]; message: string }[] };

function invalid(res: Response, error: Issues) {
  const fields = Object.fromEntries(
    error.issues.map((i) => [i.path.join('.') || 'request', i.message]),
  );
  res.status(400).json({ error: { message: 'Validation failed', fields } });
}

function notFound(res: Response) {
  res.status(404).json({ error: { message: 'Patient not found' } });
}

patientRouter.get('/', async (req, res) => {
  const query = listPatientsSchema.safeParse(req.query);
  if (!query.success) return invalid(res, query.error);
  res.json(await service.listPatients(req.session.providerId!, query.data));
});

patientRouter.post('/', async (req, res) => {
  const body = createPatientSchema.safeParse(req.body);
  if (!body.success) return invalid(res, body.error);
  res.status(201).json(await service.createPatient(req.session.providerId!, body.data));
});

patientRouter.get('/:id', async (req, res) => {
  const id = patientIdSchema.safeParse(req.params.id);
  if (!id.success) return notFound(res);
  const patient = await service.getPatient(req.session.providerId!, id.data);
  if (!patient) return notFound(res);
  res.json(patient);
});

patientRouter.patch('/:id', async (req, res) => {
  const id = patientIdSchema.safeParse(req.params.id);
  if (!id.success) return notFound(res);
  const body = updatePatientSchema.safeParse(req.body);
  if (!body.success) return invalid(res, body.error);
  const patient = await service.updatePatient(req.session.providerId!, id.data, body.data);
  if (!patient) return notFound(res);
  res.json(patient);
});
