import { useState, useEffect, useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";

interface DockerImage {
  id: string;
  repository: string;
  tag: string;
  size: string;
  created: string;
}

export default function Images() {
  const [images, setImages] = useState<DockerImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);
  const [pullInput, setPullInput] = useState("");
  const [pulling, setPulling] = useState(false);
  const [pullError, setPullError] = useState("");

  const fetchImages = useCallback(async () => {
    try {
      const list = await invoke<DockerImage[]>("docker_list_images");
      setImages(list);
      setError("");
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchImages();
  }, [fetchImages]);

  const removeImage = async (id: string) => {
    setBusy(id);
    try {
      await invoke("docker_remove_image", { id });
      setConfirmRemove(null);
      await fetchImages();
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(null);
    }
  };

  const pullImage = async () => {
    if (!pullInput.trim()) return;
    setPulling(true);
    setPullError("");
    try {
      await invoke("docker_pull_image", { image: pullInput.trim() });
      setPullInput("");
      await fetchImages();
    } catch (e) {
      setPullError(String(e));
    } finally {
      setPulling(false);
    }
  };

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Images</h1>
          <p className="text-xs text-slate-500 mt-0.5">{images.length} images</p>
        </div>
        <button
          onClick={fetchImages}
          disabled={loading}
          className="text-xs text-slate-400 hover:text-white px-2 py-1 rounded hover:bg-slate-700 transition-colors"
        >
          ↻ Refresh
        </button>
      </div>

      {/* Pull image */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
        <p className="text-xs text-slate-400 mb-2 font-medium">Pull Image</p>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="e.g. nginx:latest, ubuntu:22.04"
            value={pullInput}
            onChange={(e) => setPullInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && pullImage()}
            className="flex-1 bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
          <button
            onClick={pullImage}
            disabled={pulling || !pullInput.trim()}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors"
          >
            {pulling ? "Pulling..." : "Pull"}
          </button>
        </div>
        {pullError && <p className="text-xs text-red-400 mt-2 font-mono">{pullError}</p>}
      </div>

      {error && (
        <div className="bg-red-900/30 border border-red-700/50 rounded-lg p-3">
          <p className="text-sm text-red-400 font-mono">{error}</p>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center h-40 text-slate-500">Loading...</div>
      ) : images.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-40 text-slate-500 gap-2">
          <span className="text-3xl">◫</span>
          <p className="text-sm">No images found</p>
        </div>
      ) : (
        <div className="space-y-2">
          {images.map((img) => (
            <div
              key={img.id}
              className="bg-slate-800 border border-slate-700 rounded-xl p-4 hover:border-slate-600 transition-colors"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-semibold text-white text-sm">{img.repository}</span>
                    <span className="px-1.5 py-0.5 bg-slate-700 text-slate-300 rounded text-xs font-mono">
                      {img.tag}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-slate-500 font-mono">{img.id.slice(0, 12)}</span>
                    <span className="text-xs text-slate-500">{img.size}</span>
                    <span className="text-xs text-slate-600">{img.created}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {confirmRemove === img.id ? (
                    <>
                      <button
                        onClick={() => removeImage(img.id)}
                        disabled={busy === img.id}
                        className="px-2.5 py-1 text-xs bg-red-600 hover:bg-red-500 text-white rounded-lg transition-colors"
                      >
                        {busy === img.id ? "..." : "Confirm"}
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
                      onClick={() => setConfirmRemove(img.id)}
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
    </div>
  );
}
