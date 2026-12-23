import { useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";

export type OsTask = { id: number; name: string; icon: LucideIcon; color: string; status: "Running" | "Minimized" | "Background" };

type ChromeMemory = { usedJSHeapSize: number };

// Real numbers from this device and tab: nothing here is simulated.
function useLiveStats() {
  const [stats, setStats] = useState<{ fps: number | null; memoryMb: number | null; threads: number | null }>({ fps: null, memoryMb: null, threads: null });
  useEffect(() => {
    let frames = 0;
    let raf = window.requestAnimationFrame(function tick() {
      frames += 1;
      raf = window.requestAnimationFrame(tick);
    });
    const timer = window.setInterval(() => {
      const memory = (performance as Performance & { memory?: ChromeMemory }).memory;
      setStats({
        fps: frames,
        memoryMb: memory ? Math.round(memory.usedJSHeapSize / 1_048_576) : null,
        threads: navigator.hardwareConcurrency ?? null,
      });
      frames = 0;
    }, 1000);
    return () => { window.cancelAnimationFrame(raf); window.clearInterval(timer); };
  }, []);
  return stats;
}

export function TaskManager({
  tasks,
  onEnd,
  onSwitch,
  onlineCount,
}: {
  tasks: OsTask[];
  onEnd: (id: number) => void;
  onSwitch: (id: number) => void;
  onlineCount: number | null;
}) {
  const stats = useLiveStats();
  return (
    <section className="os-tm" aria-label="Task Manager">
      <div className="os-tm-stats">
        <div className="os-tm-stat"><small>Open apps</small><b>{tasks.length}</b></div>
        <div className="os-tm-stat"><small>Smoothness</small><b>{stats.fps === null ? "…" : `${stats.fps} FPS`}</b></div>
        <div className="os-tm-stat"><small>Memory</small><b>{stats.memoryMb === null ? "n/a" : `${stats.memoryMb} MB`}</b></div>
        <div className="os-tm-stat"><small>CPU threads</small><b>{stats.threads ?? "n/a"}</b></div>
        <div className="os-tm-stat"><small>People online</small><b>{onlineCount ?? "…"}</b></div>
      </div>
      <div className="os-tm-head"><span>Name</span><span>Status</span><span /></div>
      <div className="os-tm-list">
        {tasks.map((task) => {
          const Icon = task.icon;
          return (
            <div className="os-tm-row" key={task.id}>
              <span className="os-tm-name">
                <span className="os-tile small" style={{ background: task.color }}><Icon size={15} strokeWidth={2} /></span>
                <span>{task.name}</span>
              </span>
              <span>{task.status}</span>
              <span className="os-tm-actions">
                <button type="button" onClick={() => onSwitch(task.id)} aria-label={`Switch to ${task.name}`}>Switch to</button>
                <button type="button" className="os-tm-end" onClick={() => onEnd(task.id)} aria-label={`End task ${task.name}`}>End task</button>
              </span>
            </div>
          );
        })}
        {tasks.length === 0 && <p className="os-tm-empty">Nothing is open.</p>}
      </div>
    </section>
  );
}
