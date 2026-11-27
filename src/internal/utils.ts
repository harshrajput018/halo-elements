let counter = 0;

/** Unique, stable id for wiring ARIA relationships (aria-controls, aria-labelledby...). */
export const uid = (prefix: string) => `${prefix}-${++counter}`;

/** Gives an element an id if it does not already have one, and returns it. */
export function ensureId(el: HTMLElement, prefix: string) {
  if (!el.id) el.id = uid(prefix);
  return el.id;
}

export type Placement = "top" | "bottom" | "bottom-start" | "bottom-end" | "top-start";

/**
 * Places `floating` (position: fixed) next to `anchor`, flipping to the other side
 * when it would overflow the viewport, and clamping horizontally with an 8px gutter.
 * Returns the side it ended up on so the caller can point an arrow.
 */
export function place(anchor: Element, floating: HTMLElement, placement: Placement = "bottom-start", offset = 6) {
  const a = anchor.getBoundingClientRect();
  const fw = floating.offsetWidth;
  const fh = floating.offsetHeight;
  let side: "top" | "bottom" = placement.startsWith("top") ? "top" : "bottom";
  if (side === "bottom" && a.bottom + offset + fh > window.innerHeight && a.top - offset - fh > 0) side = "top";
  else if (side === "top" && a.top - offset - fh < 0) side = "bottom";
  const top = side === "bottom" ? a.bottom + offset : a.top - offset - fh;
  let left = placement.endsWith("start") ? a.left : placement.endsWith("end") ? a.right - fw : a.left + a.width / 2 - fw / 2;
  left = Math.max(8, Math.min(left, window.innerWidth - fw - 8));
  Object.assign(floating.style, { top: `${top}px`, left: `${left}px` });
  if (placement.endsWith("start")) floating.style.minWidth = `${a.width}px`;
  return side;
}

/** Re-runs `fn` on resize and on scroll of any ancestor. Returns a cleanup function. */
export function autoUpdate(fn: () => void) {
  window.addEventListener("resize", fn);
  window.addEventListener("scroll", fn, true);
  return () => {
    window.removeEventListener("resize", fn);
    window.removeEventListener("scroll", fn, true);
  };
}

/**
 * Type-to-jump. Typing "ex" jumps to the first label starting with "ex";
 * pressing the same letter repeatedly cycles through matches.
 */
export class Typeahead {
  private buffer = "";
  private timer?: number;

  /** Returns the matching index, or -1. `from` is the currently focused index. */
  match(key: string, labels: string[], from: number): number {
    if (key.length !== 1 || key === " " || !labels.length) return -1;
    window.clearTimeout(this.timer);
    this.buffer += key.toLowerCase();
    this.timer = window.setTimeout(() => (this.buffer = ""), 500);
    const q = this.buffer;
    const single = [...q].every((c) => c === q[0]);
    const search = single ? q[0] : q;
    const lower = labels.map((l) => l.trim().toLowerCase());
    for (let i = 0; i < lower.length; i++) {
      const idx = (from + (single ? 1 : 0) + i + lower.length) % lower.length;
      if (lower[idx].startsWith(search)) return idx;
    }
    return -1;
  }
}

/** Dispatches a bubbling, composed CustomEvent so it crosses shadow boundaries. */
export function emit<T>(el: HTMLElement, name: string, detail?: T, cancelable = false) {
  return el.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true, cancelable }));
}
