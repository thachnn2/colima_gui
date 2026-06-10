import { useState } from "react";

export default function Settings() {
  const [cpu, setCpu] = useState(() => parseInt(localStorage.getItem("colima_cpu") || "4"));
  const [memory, setMemory] = useState(() => parseInt(localStorage.getItem("colima_memory") || "4"));
  const [disk, setDisk] = useState(() => parseInt(localStorage.getItem("colima_disk") || "60"));
  const [saved, setSaved] = useState(false);

  const save = () => {
    localStorage.setItem("colima_cpu", String(cpu));
    localStorage.setItem("colima_memory", String(memory));
    localStorage.setItem("colima_disk", String(disk));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-xl font-bold text-white">Settings</h1>

      <div className="bg-slate-800 border border-slate-700 rounded-xl p-5 space-y-6">
        <h2 className="font-semibold text-slate-300">Default Start Resources</h2>
        <p className="text-xs text-slate-500 -mt-4">
          These values are used when starting Colima from the Dashboard.
          Changes apply on the next start.
        </p>

        {/* CPU */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <div>
              <label className="text-sm font-medium text-slate-300">CPU Cores</label>
              <p className="text-xs text-slate-500 mt-0.5">Number of virtual CPUs</p>
            </div>
            <span className="text-2xl font-bold text-blue-400 font-mono w-16 text-right">{cpu}</span>
          </div>
          <input
            type="range" min={1} max={16} value={cpu}
            onChange={(e) => setCpu(+e.target.value)}
            className="w-full accent-blue-500 h-2"
          />
          <div className="flex justify-between text-xs text-slate-600 mt-1">
            <span>1</span><span>4</span><span>8</span><span>12</span><span>16</span>
          </div>
        </div>

        {/* Memory */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <div>
              <label className="text-sm font-medium text-slate-300">Memory</label>
              <p className="text-xs text-slate-500 mt-0.5">RAM allocated to the VM</p>
            </div>
            <span className="text-2xl font-bold text-blue-400 font-mono w-24 text-right">{memory} GB</span>
          </div>
          <input
            type="range" min={1} max={32} value={memory}
            onChange={(e) => setMemory(+e.target.value)}
            className="w-full accent-blue-500 h-2"
          />
          <div className="flex justify-between text-xs text-slate-600 mt-1">
            <span>1 GB</span><span>8 GB</span><span>16 GB</span><span>32 GB</span>
          </div>
        </div>

        {/* Disk */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <div>
              <label className="text-sm font-medium text-slate-300">Disk Size</label>
              <p className="text-xs text-slate-500 mt-0.5">Storage allocated to the VM</p>
            </div>
            <span className="text-2xl font-bold text-blue-400 font-mono w-28 text-right">{disk} GB</span>
          </div>
          <input
            type="range" min={10} max={200} step={10} value={disk}
            onChange={(e) => setDisk(+e.target.value)}
            className="w-full accent-blue-500 h-2"
          />
          <div className="flex justify-between text-xs text-slate-600 mt-1">
            <span>10 GB</span><span>60 GB</span><span>120 GB</span><span>200 GB</span>
          </div>
        </div>

        <button
          onClick={save}
          className={`w-full py-2.5 rounded-lg font-medium text-sm transition-all ${
            saved
              ? "bg-green-600 text-white"
              : "bg-blue-600 hover:bg-blue-500 text-white"
          }`}
        >
          {saved ? "✓ Saved" : "Save Defaults"}
        </button>
      </div>

      <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
        <h2 className="font-semibold text-slate-300 mb-3">About</h2>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-500">App Version</span>
            <span className="text-slate-300 font-mono">0.1.0</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Framework</span>
            <span className="text-slate-300 font-mono">Tauri v2 + React</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Colima</span>
            <span className="text-slate-300 font-mono">/opt/homebrew/bin/colima</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Docker</span>
            <span className="text-slate-300 font-mono">/opt/homebrew/bin/docker</span>
          </div>
        </div>
      </div>
    </div>
  );
}
