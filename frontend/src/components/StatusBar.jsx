import { motion } from 'framer-motion';
import { Database, Server, Wifi, WifiOff, Clock, Loader2 } from 'lucide-react';
import { useOPD } from '../context/OPDContext';

const WS_STATE_CONFIG = {
  connected:     { icon: Wifi,    color: 'text-emerald-400', label: 'WebSocket: Live' },
  connecting:    { icon: Loader2, color: 'text-amber-400',   label: 'WebSocket: Connecting...' },
  reconnecting:  { icon: Loader2, color: 'text-amber-400',   label: 'WebSocket: Reconnecting...' },
  disconnected:  { icon: WifiOff, color: 'text-red-400',     label: 'WebSocket: Disconnected' },
};

function StatusBar() {
  const { status, lastUpdated, error, connectionState, simTick } = useOPD();
  const serverColor = error ? 'text-red-400' : status?.status === 'ready' ? 'text-emerald-400' : 'text-amber-400';
  const serverLabel = error ? 'API: Disconnected' : 'API: Connected';

  const wsConfig = WS_STATE_CONFIG[connectionState] || WS_STATE_CONFIG.disconnected;
  const WsIcon = wsConfig.icon;

  return (
    <motion.footer
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5 }}
      className="fixed bottom-0 left-0 right-0 bg-slate-900/80 backdrop-blur-md border-t border-white/5 z-50"
    >
      <div className="max-w-[1600px] mx-auto px-6 py-2 flex items-center justify-between">
        <div className="flex items-center gap-4 text-xs">
          {/* API Status */}
          <div className="flex items-center gap-1.5">
            <Server className={`w-3.5 h-3.5 ${serverColor}`} />
            <span className={`font-medium ${serverColor}`}>{serverLabel}</span>
          </div>
          <div className="w-px h-3 bg-white/10" />

          {/* WebSocket Status */}
          <div className="flex items-center gap-1.5">
            <WsIcon className={`w-3.5 h-3.5 ${wsConfig.color} ${
              connectionState === 'connecting' || connectionState === 'reconnecting' ? 'animate-spin' : ''
            }`} />
            <span className={`font-medium ${wsConfig.color}`}>{wsConfig.label}</span>
          </div>
          <div className="w-px h-3 bg-white/10" />

          {/* Database */}
          <div className="flex items-center gap-1.5 text-slate-400">
            <Database className="w-3.5 h-3.5" />
            <span>SQLite</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <Clock className="w-3.5 h-3.5" />
          <span>
            {lastUpdated
              ? `Last synced: ${lastUpdated.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`
              : 'Not yet synced'}
          </span>
        </div>
      </div>
    </motion.footer>
  );
}

export default StatusBar;
