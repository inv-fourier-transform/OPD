/**
 * SimControls Component - Phase 2
 * Simulation control bar with Start/Pause/Reset/Speed controls.
 * Shows sim tick (simulated time) and current speed.
 */
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play, Pause, RotateCcw, Gauge, Timer,
  ChevronDown, Zap, CheckCircle2
} from 'lucide-react';
import { useOPD } from '../context/OPDContext';

const SPEED_OPTIONS = [
  { value: 0.5, label: '0.5×', desc: 'Half speed' },
  { value: 1, label: '1×', desc: 'Real-time' },
  { value: 2, label: '2×', desc: 'Double' },
  { value: 5, label: '5×', desc: 'Fast' },
  { value: 10, label: '10×', desc: 'Max' },
];

function SimControls() {
  const {
    simStatus, simTick, simSpeed, stateBreakdown,
    simStart, simPause, simReset, simSetSpeed,
    patientCounts,
  } = useOPD();

  const [isLoading, setIsLoading] = useState(false);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [actionLabel, setActionLabel] = useState('');

  const isRunning = simStatus === 'running';
  const isPaused = simStatus === 'paused';
  const isCompleted = simStatus === 'completed';
  const isReady = simStatus === 'ready' || simStatus === 'not_initialized';

  const formatSimTime = (ticks) => {
    const hours = Math.floor(ticks / 60);
    const mins = ticks % 60;
    if (hours > 0) return `${hours}h ${mins}m`;
    return `${mins}m`;
  };

  const handleAction = async (action, label) => {
    setIsLoading(true);
    setActionLabel(label);
    try {
      await action();
    } catch (err) {
      console.error(`Action failed: ${label}`, err);
    } finally {
      setIsLoading(false);
      setTimeout(() => setActionLabel(''), 1500);
    }
  };

  const handleSpeedChange = async (speed) => {
    setShowSpeedMenu(false);
    await handleAction(() => simSetSpeed(speed), `Speed → ${speed}×`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3, duration: 0.5 }}
      className="sim-controls-bar"
    >
      <div className="max-w-[1600px] mx-auto px-6 py-3">
        <div className="flex items-center justify-between gap-4">

          {/* Left: Sim Info */}
          <div className="flex items-center gap-4">
            {/* Status Badge */}
            <div className={`sim-status-badge ${
              isRunning ? 'sim-status-running' :
              isPaused ? 'sim-status-paused' :
              isCompleted ? 'sim-status-completed' :
              'sim-status-ready'
            }`}>
              {isRunning && <span className="sim-pulse" />}
              <span className="text-xs font-bold uppercase tracking-wider">
                {isCompleted ? 'Complete' :
                 isRunning ? 'Simulating' :
                 isPaused ? 'Paused' : 'Ready'}
              </span>
            </div>

            {/* Sim Timer */}
            <div className="flex items-center gap-2 text-sm">
              <Timer className="w-4 h-4 text-slate-400" />
              <span className="text-white font-mono font-semibold tabular-nums">
                {formatSimTime(simTick)}
              </span>
              <span className="text-slate-500 text-xs">sim time</span>
            </div>

            {/* Progress */}
            {patientCounts.total > 0 && (
              <div className="hidden sm:flex items-center gap-2">
                <div className="w-24 h-1.5 bg-white/5 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500"
                    animate={{ width: `${(patientCounts.checked_out / patientCounts.total) * 100}%` }}
                    transition={{ duration: 0.5 }}
                  />
                </div>
                <span className="text-xs text-slate-400 tabular-nums">
                  {patientCounts.checked_out}/{patientCounts.total}
                </span>
              </div>
            )}
          </div>

          {/* Center: Action Buttons */}
          <div className="flex items-center gap-2">
            {/* Start / Resume */}
            {(isReady || isPaused) && (
              <motion.button
                initial={{ scale: 0.9 }}
                animate={{ scale: 1 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => handleAction(simStart, isPaused ? 'Resuming...' : 'Starting...')}
                disabled={isLoading}
                className="sim-btn sim-btn-primary"
              >
                <Play className="w-4 h-4" />
                <span>{isPaused ? 'Resume' : 'Start'}</span>
              </motion.button>
            )}

            {/* Pause */}
            {isRunning && (
              <motion.button
                initial={{ scale: 0.9 }}
                animate={{ scale: 1 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => handleAction(simPause, 'Pausing...')}
                disabled={isLoading}
                className="sim-btn sim-btn-warn"
              >
                <Pause className="w-4 h-4" />
                <span>Pause</span>
              </motion.button>
            )}

            {/* Reset */}
            {(isPaused || isCompleted || isRunning) && (
              <motion.button
                initial={{ scale: 0.9 }}
                animate={{ scale: 1 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => handleAction(simReset, 'Resetting...')}
                disabled={isLoading}
                className="sim-btn sim-btn-ghost"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset</span>
              </motion.button>
            )}
          </div>

          {/* Right: Speed Control */}
          <div className="flex items-center gap-3">
            {/* Speed Selector */}
            <div className="relative">
              <button
                onClick={() => setShowSpeedMenu(!showSpeedMenu)}
                className="sim-btn sim-btn-ghost gap-1.5"
              >
                <Gauge className="w-4 h-4 text-indigo-400" />
                <span className="font-bold text-indigo-300 tabular-nums">{simSpeed}×</span>
                <ChevronDown className={`w-3 h-3 text-slate-400 transition-transform ${showSpeedMenu ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence>
                {showSpeedMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.95 }}
                    transition={{ duration: 0.15 }}
                    className="absolute bottom-full mb-2 right-0 bg-slate-800 border border-white/10 rounded-xl shadow-2xl p-1.5 min-w-[140px] z-50"
                  >
                    {SPEED_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => handleSpeedChange(opt.value)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors ${
                          simSpeed === opt.value
                            ? 'bg-indigo-500/20 text-indigo-300'
                            : 'text-slate-300 hover:bg-white/5'
                        }`}
                      >
                        <span className="font-medium">{opt.label}</span>
                        <span className="text-xs text-slate-500">{opt.desc}</span>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Action Toast */}
            <AnimatePresence>
              {actionLabel && (
                <motion.span
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  className="text-xs text-indigo-300 font-medium"
                >
                  {actionLabel}
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default SimControls;
