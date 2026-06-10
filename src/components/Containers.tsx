import { useState, useEffect, useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";

interface Container {
  id: string;
  name: string;
  image: string;
  status: string;
  state: string;
  ports: string;
  created: string;
}

interface LogsModal {
  name: string;
  logs: string;
}

export default function Containers() {
  const [containers, setContainers] = useState<Container[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);
  const [logsModal, setLogsModal] = useState<LogsModal | null>(null);
  const [logsLoading, setLogsLoading] = useState(false);

  const fetchContainers = useCallback(async () => {
    try {
      const list = await invoke<Container[]>("docker_list_containers");
      setContainers(list);
      setError("");
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchContainers();
    const interval = setInterval(fetchContainers, 5000);
    return () => clearInterval(interval);
  }, [fetchContainers]);

  const openLogs = async (c: Container) => {
    setLogsLoading(true);
    setLogsModal({ name: c.name, logs: "" });
    try {
      const logs = await invoke<string>("docker_get_logs", { id: c.id });
      setLogsModal({ name: c.name, logs: logs || "(no output)" });
    } catch (e) {
      setLogsModal({ name: c.name, logs: `Error: ${e}` });
    } finally {
      setLogsLoading(false);
    }
  };

  const doAction = async (action: string, id: string) => {
    setBusy(id);
    try {
      if (action === "start") await invoke("docker_start_container", { id });
      if (action === "stop") await invoke("docker_stop_container", { id });
      if (action === "remove") {
        await invoke("docker_remove_container", { id });
        setConfirmRemove(null);
      }
      await fetchContainers();
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(null);
    }
  };

  const stateColor = (state: string) => {
    if (state === "running") return "bg-green-900/40 text-green-400 border-green-700/40";
    if (state === "exited") return "bg-slate-700/60 text-slate-400 border-slate-600/40";
    if (state === "paused") return "bg-yellow-900/40 text-yellow-400 border-yellow-700/40";
    return "bg-slate-700/60 text-slate-400 border-slate-600/40";
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Containers</h1>
          <p className="text-xs text-slate-500 mt-0.5">{containers.length} containers</p>
        </div>
        <button
          onClick={fetchContainers}
          disabled={loading}
          className="text-xs text-slate-400 hover:text-white px-2 py-1 rounded hover:bg-slate-700 transition-colors"
        >
          ↻ Refresh
        </button>
      </div>

      {error && (
        <div className="bg-red-900/30 border border-red-700/50 rounded-lg p-3">
          <p className="text-sm text-red-400 font-mono">{error}</p>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center h-40 text-slate-500">Loading...</div>
      ) : containers.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-40 text-slate-500 gap-2">
          <span className="text-3xl">▣</span>
          <p className="text-sm">No containers found</p>
          <p className="text-xs">Make sure Colima is running</p>
        </div>
      ) : (
        <div className="space-y-2">
          {containers.map((c) => (
            <div
              key={c.id}
              className="bg-slate-800 border border-slate-700 rounded-xl p-4 hover:border-slate-600 transition-colors"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${stateColor(c.state)}`}
                    >
                      {c.state}
                    </span>
                    <span className="font-semibold text-white text-sm truncate">{c.name}</span>
                  </div>
                  <p className="text-xs text-slate-400 font-mono truncate">{c.image}</p>
                  {c.ports && <p className="text-xs text-slate-500 mt-1 font-mono truncate">{c.ports}</p>}
                  <p className="text-xs text-slate-600 mt-1 font-mono">{c.id.slice(0, 12)}</p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => openLogs(c)}
                    className="px-2.5 py-1 text-xs bg-slate-700 hover:bg-slate-600 text-slate-300 hover:text-white rounded-lg transition-colors"
                  >
                    Logs
                  </button>

                  {c.state !== "running" ? (
                    <button
                      onClick={() => doAction("start", c.id)}
                      disabled={busy === c.id}
                      className="px-2.5 py-1 text-xs bg-green-700/60 hover:bg-green-600 text-green-300 hover:text-white rounded-lg transition-colors disabled:opacity-50"
                    >
                      {busy === c.id ? "..." : "Start"}
                    </button>
                  ) : (
                    <button
                      onClick={() => doAction("stop", c.id)}
                      disabled={busy === c.id}
                      className="px-2.5 py-1 text-xs bg-yellow-700/60 hover:bg-yellow-600 text-yellow-300 hover:text-white rounded-lg transition-colors disabled:opacity-50"
                    >
                      {busy === c.id ? "..." : "Stop"}
                    </button>
                  )}

                  {confirmRemove === c.id ? (
                    <>
                      <button
                        onClick={() => doAction("remove", c.id)}
                        disabled={busy === c.id}
                        className="px-2.5 py-1 text-xs bg-red-600 hover:bg-red-500 text-white rounded-lg transition-colors"
                      >
                        Confirm
                      </button>
                      <button
                        onClick={() => setConfirmRemove(null)}
                        className="px-2.5 py-1 text-xs bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg transition-colors"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => setConfirmRemove(c.id)}
                      className="px-2.5 py-1 text-xs bg-slate-700 hover:bg-red-700/60 text-slate-400 hover:text-red-300 rounded-lg transition-colors"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Logs modal */}
      {logsModal && (
        <div
          className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-6"
          onClick={() => setLogsModal(null)}
        >
          <div
            className="bg-slate-800 border border-slate-600 rounded-xl w-full max-w-2xl max-h-[80vh] flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700">
              <div>
                <p className="font-semibold text-white text-sm">{logsModal.name}</p>
                <p className="text-xs text-slate-500">docker logs (last 200 lines)</p>
              </div>
              <button
                onClick={() => setLogsModal(null)}
                className="text-slate-400 hover:text-white text-lg leading-none"
              >
                ✕
              </button>
            </div>
            <div className="flex-1 overflow-auto p-4 font-mono text-xs text-slate-300 leading-5 bg-slate-900 rounded-b-xl whitespace-pre-wrap">
              {logsLoading ? (
                <span className="text-slate-500">Loading logs...</span>
              ) : (
                logsModal.logs || <span className="text-slate-500">(no output)</span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
