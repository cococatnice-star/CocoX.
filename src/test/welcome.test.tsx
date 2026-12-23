import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { OsWelcome, cleanWelcomeAnswer, welcomeIsDone } from "@/components/cocox/welcome";

describe("first-visit welcome", () => {
  beforeEach(() => { localStorage.clear(); });

  it("does not accept a blank answer", () => {
    expect(cleanWelcomeAnswer("")).toBeNull();
    expect(cleanWelcomeAnswer("   ")).toBeNull();
    expect(cleanWelcomeAnswer("  Josh ")).toBe("Josh");
  });

  it("asks who gave the website, credits Josh.G, shows what changed, and asks only once", () => {
    const onDone = vi.fn();
    render(<OsWelcome onDone={onDone} />);

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByRole("alert").textContent).toContain("can't be blank");
    expect(screen.queryByText("Josh.G Made This Site")).toBeNull();

    fireEvent.change(screen.getByRole("textbox", { name: "Who gave you the website?" }), { target: { value: "My friend" } });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Josh.G Made This Site")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("What's new")).toBeTruthy();
    expect(welcomeIsDone()).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(welcomeIsDone()).toBe(true);
  });
});
