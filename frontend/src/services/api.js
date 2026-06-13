/**
 * API service module for communicating with the OPD-Sim backend.
 */
import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Fetch simulation status (health check + stats).
 */
export const getSimulationStatus = async () => {
  const { data } = await api.get('/status');
  return data;
};

/**
 * Fetch all departments with patient counts.
 */
export const getDepartments = async () => {
  const { data } = await api.get('/departments/');
  return data;
};

/**
 * Fetch a single department by ID.
 */
export const getDepartment = async (deptId) => {
  const { data } = await api.get(`/departments/${deptId}`);
  return data;
};

/**
 * Fetch all patients with optional filters.
 */
export const getPatients = async (filters = {}) => {
  const params = new URLSearchParams();
  if (filters.department_id) params.append('department_id', filters.department_id);
  if (filters.state) params.append('state', filters.state);

  const { data } = await api.get(`/patients/?${params.toString()}`);
  return data;
};

/**
 * Fetch patient count statistics.
 */
export const getPatientCounts = async () => {
  const { data } = await api.get('/patients/count');
  return data;
};

/**
 * Fetch a single patient by ID.
 */
export const getPatient = async (patientId) => {
  const { data } = await api.get(`/patients/${patientId}`);
  return data;
};

/**
 * Fetch events for a specific patient.
 */
export const getPatientEvents = async (patientId) => {
  const { data } = await api.get(`/patients/${patientId}/events`);
  return data;
};

// ─── Simulation Control ─────────────────────────────────────────
/**
 * Start or resume the simulation.
 */
export const startSimulation = async () => {
  const { data } = await api.post('/sim/start');
  return data;
};

/**
 * Pause the simulation.
 */
export const pauseSimulation = async () => {
  const { data } = await api.post('/sim/pause');
  return data;
};

/**
 * Reset the simulation to initial state.
 */
export const resetSimulation = async () => {
  const { data } = await api.post('/sim/reset');
  return data;
};

/**
 * Set simulation speed multiplier.
 */
export const setSimSpeed = async (multiplier) => {
  const { data } = await api.post(`/sim/speed?multiplier=${multiplier}`);
  return data;
};

/**
 * Get current simulation status.
 */
export const getSimStatus = async () => {
  const { data } = await api.get('/sim/status');
  return data;
};

export default api;
