import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { OsLockScreen, UNLOCK_SWIPE } from "@/components/cocox/os";

// jsdom has no PointerEvent with coordinates, so send mouse events under the pointer names.
function pointer(target: Element, type: string, clientY: number) {
  fireEvent(target, new MouseEvent(type, { clientY, bubbles: true }));
}

describe("Coconut Water OS lock screen", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it("lets the visitor in when Enter is pressed, and not on other keys", () => {
    const onUnlock = vi.fn();
    render(<OsLockScreen onUnlock={onUnlock} />);

    fireEvent.keyDown(window, { key: "a" });
    vi.advanceTimersByTime(1000);
    expect(onUnlock).not.toHaveBeenCalled();

    fireEvent.keyDown(window, { key: "Enter" });
    vi.advanceTimersByTime(1000);
    expect(onUnlock).toHaveBeenCalledTimes(1);
  });

  it("lets the visitor in on a swipe up, and not on a short drag or a swipe down", () => {
    const onUnlock = vi.fn();
    render(<OsLockScreen onUnlock={onUnlock} />);
    const lock = screen.getByLabelText("Lock screen");

    pointer(lock, "pointerdown", 500);
    pointer(lock, "pointerup", 500 - UNLOCK_SWIPE + 10);
    pointer(lock, "pointerdown", 300);
    pointer(lock, "pointerup", 600);
    vi.advanceTimersByTime(1000);
    expect(onUnlock).not.toHaveBeenCalled();

    pointer(lock, "pointerdown", 500);
    pointer(lock, "pointerup", 500 - UNLOCK_SWIPE - 10);
    vi.advanceTimersByTime(1000);
    expect(onUnlock).toHaveBeenCalledTimes(1);
  });
});
