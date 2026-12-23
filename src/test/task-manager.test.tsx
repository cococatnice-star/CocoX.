import { fireEvent, render, screen } from "@testing-library/react";
import { Globe } from "lucide-react";
import { describe, expect, it, vi } from "vitest";

import { TaskManager, type OsTask } from "@/components/cocox/TaskManager";

const tasks: OsTask[] = [
  { id: 4, name: "Games", icon: Globe, color: "#107c10", status: "Background" },
  { id: 7, name: "Task Manager", icon: Globe, color: "#0b5cad", status: "Running" },
];

describe("Task Manager", () => {
  it("ends only the app whose End task button is pressed", () => {
    const onEnd = vi.fn();
    render(<TaskManager tasks={tasks} onEnd={onEnd} onSwitch={vi.fn()} onlineCount={null} />);
    fireEvent.click(screen.getByRole("button", { name: "End task Games" }));
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(onEnd).toHaveBeenCalledWith(4);
  });

  it("switches to the chosen app", () => {
    const onSwitch = vi.fn();
    render(<TaskManager tasks={tasks} onEnd={vi.fn()} onSwitch={onSwitch} onlineCount={null} />);
    fireEvent.click(screen.getByRole("button", { name: "Switch to Games" }));
    expect(onSwitch).toHaveBeenCalledWith(4);
  });
});
