import { expect, fixture, html } from "@open-wc/testing";
import "../src/index.js";
import type { HaloTooltip } from "../src/index.js";
import { press } from "./helpers.js";

describe("halo-tooltip", () => {
  it("describes a plain button with an id reference and opens on focus", async () => {
    const tip = await fixture<HaloTooltip>(html`<halo-tooltip content="Copies the link"><button>Copy</button></halo-tooltip>`);
    const button = tip.querySelector("button")!;
    const bubble = tip.querySelector('[role="tooltip"]')!;
    expect(button.getAttribute("aria-describedby")).to.equal(bubble.id);
    button.focus();
    await new Promise((r) => setTimeout(r, 10));
    await tip.updateComplete;
    expect(tip.open).to.be.true;
    expect(bubble.textContent).to.equal("Copies the link");
    await expect(tip).to.be.accessible();
    await press("Escape");
    await tip.updateComplete;
    expect(tip.open).to.be.false;
  });

  it("describes a halo-button's inner <button> by element reference across the shadow root", async () => {
    const tip = await fixture<HaloTooltip>(html`<halo-tooltip content="Settings"><halo-button label="Settings">⚙</halo-button></halo-tooltip>`);
    const hb = tip.querySelector("halo-button")!;
    await hb.updateComplete;
    const inner = hb.shadowRoot!.querySelector("button") as HTMLButtonElement & { ariaDescribedByElements: Element[] | null };
    expect(inner.ariaDescribedByElements).to.deep.equal([tip.querySelector('[role="tooltip"]')]);
  });
});
