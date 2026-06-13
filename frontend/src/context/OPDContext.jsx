/**
 * OPD Context - Phase 2
 * Global state management with WebSocket integration.
 * Merges REST bootstrap data with real-time WebSocket events.
 */
import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  getSimulationStatus, getDepartments, getPatients, getPatientCounts,
  startSimulation, pauseSimulation, resetSimulation, setSimSpeed, getSimStatus,
} from '../services/api';
import { useWebSocket } from '../hooks/useWebSocket';

const OPDContext = createContext(null);

// Department icon and color mapping
export const DEPT_CONFIG = {
  GEN_MED:  { icon: 'Stethoscope',  color: '#6366f1', label: 'General Medicine' },
  GEN_SURG: { icon: 'Syringe',      color: '#8b5cf6', label: 'General Surgery' },
  OB_GYN:   { icon: 'Baby',         color: '#ec4899', label: 'OB/GYN' },
  PEDS:     { icon: 'Baby',         color: '#f59e0b', label: 'Pediatrics' },
  ENT:      { icon: 'Ear',          color: '#14b8a6', label: 'ENT' },
  OPHTHAL:  { icon: 'Eye',          color: '#06b6d4', label: 'Ophthalmology' },
  DENTAL:   { icon: 'SmilePlus',    color: '#10b981', label: 'Dental' },
  ORTHO:    { icon: 'Bone',         color: '#f97316', label: 'Orthopaedics' },
  DERMA:    { icon: 'Sparkles',     color: '#a855f7', label: 'Dermatology' },
};

// Max events to keep in the live feed
const MAX_EVENTS = 50;

export function OPDProvider({ children }) {
  const [status, setStatus] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [patientCounts, setPatientCounts] = useState({ total: 0, in_system: 0, checked_out: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  // Phase 2: Simulation state
  const [simStatus, setSimStatus] = useState('not_initialized'); // not_initialized | ready | running | paused | completed
  const [simTick, setSimTick] = useState(0);
  const [simSpeed, setSimSpeedState] = useState(1.0);
  const [liveEvents, setLiveEvents] = useState([]);
  const [stateBreakdown, setStateBreakdown] = useState({});
  const [deptSnapshot, setDeptSnapshot] = useState([]);
  const [trackedPatientId, setTrackedPatientId] = useState(null); // Phase 4 tracking

  // Track if we just sent a control command (debounce UI flicker)
  const pendingActionRef = useRef(false);

  // ─── WebSocket Message Handler ──────────────────────────────────
  const handleWSMessage = useCallback((data) => {
    switch (data.type) {
      case 'connected':
        // Initial handshake - update sim status
        if (data.status) setSimStatus(data.status);
        if (data.tick != null) setSimTick(data.tick);
        if (data.speed != null) setSimSpeedState(data.speed);
        if (data.state_breakdown) setStateBreakdown(data.state_breakdown);
        if (data.total_patients != null) {
          setPatientCounts({
            total: data.total_patients,
            in_system: data.patients_in_system ?? 0,
            checked_out: data.patients_checked_out ?? 0,
          });
        }
        break;

      case 'patient_event':
        // Individual patient state transition
        setLiveEvents((prev) => [data, ...prev].slice(0, MAX_EVENTS));

        // Update patient state in local list
        setPatients((prev) =>
          prev.map((p) =>
            p.patient_id === data.patient_id
              ? { ...p, current_state: data.to_state }
              : p
          )
        );
        break;

      case 'status_update':
        // Periodic full status sync
        if (data.status) setSimStatus(data.status);
        if (data.tick != null) setSimTick(data.tick);
        if (data.speed != null) setSimSpeedState(data.speed);
        if (data.state_breakdown) setStateBreakdown(data.state_breakdown);
        if (data.departments) setDeptSnapshot(data.departments);
        if (data.total_patients != null) {
          setPatientCounts({
            total: data.total_patients,
            in_system: data.patients_in_system ?? 0,
            checked_out: data.patients_checked_out ?? 0,
          });
        }
        setLastUpdated(new Date());
        break;

      case 'sim_complete':
        setSimStatus('completed');
        if (data.tick != null) setSimTick(data.tick);
        if (data.state_breakdown) setStateBreakdown(data.state_breakdown);
        if (data.total_patients != null) {
          setPatientCounts({
            total: data.total_patients,
            in_system: 0,
            checked_out: data.total_patients,
          });
        }
        break;

      case 'sim_reset':
        setSimStatus('ready');
        setSimTick(0);
        setLiveEvents([]);
        setStateBreakdown({});
        setDeptSnapshot([]);
        // Re-fetch fresh patient data after reset
        fetchAllData();
        break;

      default:
        break;
    }
  }, []);

  const { connectionState, connect: wsConnect } = useWebSocket(handleWSMessage);

  // ─── REST Bootstrap ─────────────────────────────────────────────
  const fetchAllData = useCallback(async () => {
    try {
      setError(null);
      const [statusData, deptData, patientData, countData, simData] = await Promise.all([
        getSimulationStatus(),
        getDepartments(),
        getPatients(),
        getPatientCounts(),
        getSimStatus().catch(() => null),
      ]);

      setStatus(statusData);
      setDepartments(deptData);
      setPatients(patientData);
      setPatientCounts(countData);
      if (simData) {
        setSimStatus(simData.status || 'not_initialized');
        setSimTick(simData.tick || 0);
        setSimSpeedState(simData.speed || 1.0);
        if (simData.state_breakdown) setStateBreakdown(simData.state_breakdown);
      }
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Failed to fetch OPD data:', err);
      setError(err.message || 'Failed to connect to OPD-Sim backend');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  // ─── Simulation Controls ────────────────────────────────────────
  const simStart = useCallback(async () => {
    try {
      const result = await startSimulation();
      setSimStatus(result.status || 'running');
      return result;
    } catch (err) {
      console.error('Failed to start simulation:', err);
      throw err;
    }
  }, []);

  const simPause = useCallback(async () => {
    try {
      const result = await pauseSimulation();
      setSimStatus('paused');
      return result;
    } catch (err) {
      console.error('Failed to pause simulation:', err);
      throw err;
    }
  }, []);

  const simReset = useCallback(async () => {
    try {
      const result = await resetSimulation();
      setSimStatus('ready');
      setSimTick(0);
      setLiveEvents([]);
      setStateBreakdown({});
      setDeptSnapshot([]);
      // Re-fetch to get fresh patient states
      await fetchAllData();
      return result;
    } catch (err) {
      console.error('Failed to reset simulation:', err);
      throw err;
    }
  }, [fetchAllData]);

  const simSetSpeed = useCallback(async (multiplier) => {
    try {
      const result = await setSimSpeed(multiplier);
      setSimSpeedState(result.speed || multiplier);
      return result;
    } catch (err) {
      console.error('Failed to set speed:', err);
      throw err;
    }
  }, []);

  // ─── Context Value ──────────────────────────────────────────────
  const value = {
    // Phase 1: REST data
    status,
    departments,
    patients,
    patientCounts,
    loading,
    error,
    lastUpdated,
    refreshData: fetchAllData,

    // Phase 2: Simulation state
    simStatus,
    simTick,
    simSpeed,
    liveEvents,
    stateBreakdown,
    deptSnapshot,
    connectionState,

    // Phase 2: Simulation controls
    simStart,
    simPause,
    simReset,
    simSetSpeed,
    wsConnect,

    // Phase 4: Patient tracking
    trackedPatientId,
    setTrackedPatientId,
  };

  return (
    <OPDContext.Provider value={value}>
      {children}
    </OPDContext.Provider>
  );
}

export function useOPD() {
  const context = useContext(OPDContext);
  if (!context) {
    throw new Error('useOPD must be used within an OPDProvider');
  }
  return context;
}

export default OPDContext;
