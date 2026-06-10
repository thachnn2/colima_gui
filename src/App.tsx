import { useState } from "react";
import Dashboard from "./components/Dashboard";
import Containers from "./components/Containers";
import Images from "./components/Images";
import Settings from "./components/Settings";

type Tab = "dashboard" | "containers" | "images" | "settings";

const NAV: { id: Tab; label: string; icon: string }[] = [
  { id: "dashboard", label: "Dashboard", icon: "⬡" },
  { id: "containers", label: "Containers", icon: "▣" },
  { id: "images", label: "Images", icon: "◫" },
  { id: "settings", label: "Settings", icon: "⚙" },
];

export default function App() {
  const [tab, setTab] = useState<Tab>("dashboard");

  return (
    <div className="flex h-screen bg-slate-900">
      {/* Sidebar */}
      <aside className="w-52 bg-slate-800 border-r border-slate-700 flex flex-col">
        <div className="px-4 py-5 border-b border-slate-700">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🐳</span>
            <div>
              <p className="font-bold text-white text-sm">Colima GUI</p>
              <p className="text-slate-400 text-xs">Docker Manager</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-2 py-3 space-y-1">
          {NAV.map((n) => (
            <button
              key={n.id}
              onClick={() => setTab(n.id)}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                tab === n.id
                  ? "bg-blue-600 text-white"
                  : "text-slate-400 hover:text-white hover:bg-slate-700"
              }`}
            >
              <span className="text-base">{n.icon}</span>
              {n.label}
            </button>
          ))}
        </nav>

        <div className="px-4 py-3 border-t border-slate-700">
          <p className="text-xs text-slate-500">v0.1.0</p>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        {tab === "dashboard" && <Dashboard />}
        {tab === "containers" && <Containers />}
        {tab === "images" && <Images />}
        {tab === "settings" && <Settings />}
      </main>
    </div>
  );
}
