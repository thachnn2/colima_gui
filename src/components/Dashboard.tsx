import { useState, useEffect, useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

interface ColimaStatus {
  running: boolean;
  name: string;
  arch: string;
  runtime: string;
  kubernetes: string;
  address: string;
  profile: string;
}

interface LogLine {
  text: string;
  ts: number;
}

export default function Dashboard() {
  const [status, setStatus] = useState<ColimaStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [busyAction, setBusyAction] = useState("");
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [error, setError] = useState("");
  const [cpu, setCpu] = useState(() => parseInt(localStorage.getItem("colima_cpu") || "4"));
  const [memory, setMemory] = useState(() => parseInt(localStorage.getItem("colima_memory") || "4"));
  const [disk, setDisk] = useState(() => parseInt(localStorage.getItem("colima_disk") || "60"));

  const fetchStatus = useCallback(async () => {
    try {
      const s = await invoke<ColimaStatus>("colima_status");
      setStatus(s);
      setError("");
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 5000);
    return () => clearInterval(interval);
  }, [fetchStatus]);

  useEffect(() => {
    const unlisten = listen<string>("colima-output", (event) => {
      setLogs((prev) => [...prev.slice(-99), { text: event.payload, ts: Date.now() }]);
    });
    return () => { unlisten.then((fn) => fn()); };
  }, []);

  const addLog = (text: string) =>
    setLogs((prev) => [...prev.slice(-99), { text, ts: Date.now() }]);

  const runAction = async (action: "start" | "stop" | "restart") => {
    setBusy(true);
    setBusyAction(action);
    setLogs([]);
    setError("");
    try {
      let result = "";
      if (action === "start") {
        result = await invoke<string>("colima_start", { cpu, memory, disk });
      } else if (action === "stop") {
        result = await invoke<string>("colima_stop");
      } else {
        result = await invoke<string>("colima_restart", { cpu, memory, disk });
      }
      addLog(result);
      await fetchStatus();
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
      setBusyAction("");
    }
  };

  const isRunning = status?.running ?? false;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-white">Dashboard</h1>
        <button
          onClick={fetchStatus}
          disabled={loading}
          className="text-xs text-slate-400 hover:text-white px-2 py-1 rounded hover:bg-slate-700 transition-colors"
        >
          ↻ Refresh
        </button>
      </div>

      {/* Status card */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-slate-300">Colima Status</h2>
          {loading ? (
            <span className="text-xs text-slate-500">Loading...</span>
          ) : (
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                isRunning
                  ? "bg-green-900/50 text-green-400 border border-green-700/50"
                  : "bg-red-900/50 text-red-400 border border-red-700/50"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${isRunning ? "bg-green-400 animate-pulse" : "bg-red-400"}`}
              />
              {isRunning ? "Running" : "Stopped"}
            </span>
          )}
        </div>

        {status && (
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: "Profile", value: status.profile },
              { label: "Architecture", value: status.arch },
              { label: "Runtime", value: status.runtime },
              { label: "Address", value: status.address || "—" },
              { label: "Kubernetes", value: status.kubernetes },
            ].map((item) => (
              <div key={item.label}>
                <p className="text-xs text-slate-500 mb-0.5">{item.label}</p>
                <p className="text-sm text-slate-200 font-mono">{item.value}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Resource config (shown when colima is stopped) */}
      {!isRunning && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-5">
          <h2 className="font-semibold text-slate-300 mb-4">Start Configuration</h2>
          <div className="grid grid-cols-3 gap-6">
            <div>
              <div className="flex justify-between mb-1">
                <label className="text-xs text-slate-400">CPU Cores</label>
                <span className="text-xs font-mono text-blue-400">{cpu}</span>
              </div>
              <input
                type="range" min={1} max={16} value={cpu}
                onChange={(e) => { const v = +e.target.value; setCpu(v); localStorage.setItem("colima_cpu", String(v)); }}
                className="w-full accent-blue-500"
              />
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <label className="text-xs text-slate-400">Memory (GB)</label>
                <span className="text-xs font-mono text-blue-400">{memory} GB</span>
              </div>
              <input
                type="range" min={1} max={32} value={memory}
                onChange={(e) => { const v = +e.target.value; setMemory(v); localStorage.setItem("colima_memory", String(v)); }}
                className="w-full accent-blue-500"
              />
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <label className="text-xs text-slate-400">Disk (GB)</label>
                <span className="text-xs font-mono text-blue-400">{disk} GB</span>
              </div>
              <input
                type="range" min={10} max={200} step={10} value={disk}
                onChange={(e) => { const v = +e.target.value; setDisk(v); localStorage.setItem("colima_disk", String(v)); }}
                className="w-full accent-blue-500"
              />
            </div>
          </div>
        </div>
      )}

      {/* Action buttons */}
      <div className="flex gap-3">
        {!isRunning ? (
          <button
            onClick={() => runAction("start")}
            disabled={busy}
            className="flex-1 py-2.5 bg-green-600 hover:bg-green-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-colors"
          >
            {busy && busyAction === "start" ? "Starting..." : "▶ Start Colima"}
          </button>
        ) : (
          <>
            <button
              onClick={() => runAction("stop")}
              disabled={busy}
              className="flex-1 py-2.5 bg-red-600 hover:bg-red-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-colors"
            >
              {busy && busyAction === "stop" ? "Stopping..." : "■ Stop"}
            </button>
            <button
              onClick={() => runAction("restart")}
              disabled={busy}
              className="flex-1 py-2.5 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-colors"
            >
              {busy && busyAction === "restart" ? "Restarting..." : "↺ Restart"}
            </button>
          </>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-900/30 border border-red-700/50 rounded-lg p-3">
          <p className="text-sm text-red-400 font-mono whitespace-pre-wrap">{error}</p>
        </div>
      )}

      {/* Log output */}
      {logs.length > 0 && (
        <div className="bg-slate-900 border border-slate-700 rounded-lg p-3 font-mono text-xs max-h-40 overflow-y-auto">
          {logs.map((l) => (
            <div key={l.ts} className="text-slate-400 leading-5">{l.text}</div>
          ))}
        </div>
      )}
    </div>
  );
}
