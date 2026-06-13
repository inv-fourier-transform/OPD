import { WifiOff, RefreshCw } from 'lucide-react';
import { useOPD } from '../context/OPDContext';

function ErrorOverlay() {
  const { error, refreshData } = useOPD();
  if (!error) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-slate-900/90 backdrop-blur-sm flex items-center justify-center">
      <div className="glass-card p-8 max-w-md text-center">
        <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-red-500/20 flex items-center justify-center">
          <WifiOff className="w-8 h-8 text-red-400" />
        </div>
        <h2 className="text-xl font-bold text-white mb-2">Connection Lost</h2>
        <p className="text-sm text-slate-400 mb-6">
          Unable to reach the OPD-Sim backend. Make sure the FastAPI server is running on port 8000.
        </p>
        <code className="block mb-6 p-3 bg-slate-800 rounded-lg text-xs text-red-300 text-left overflow-auto">
          {error}
        </code>
        <button
          onClick={refreshData}
          className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-lg transition-colors flex items-center gap-2 mx-auto"
        >
          <RefreshCw className="w-4 h-4" />
          Retry Connection
        </button>
      </div>
    </div>
  );
}

export default ErrorOverlay;
