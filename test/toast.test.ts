import { expect, fixture, html } from "@open-wc/testing";
import "../src/index.js";
import type { HaloToaster } from "../src/index.js";
import { press } from "./helpers.js";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("halo-toaster", () => {
  it("uses status for normal toasts and alert for errors", async () => {
    const t = await fixture<HaloToaster>(html`<halo-toaster></halo-toaster>`);
    t.toast({ title: "Saved" });
    t.toast({ title: "Upload failed", variant: "error" });
    await t.updateComplete;
    const roles = [...t.shadowRoot!.querySelectorAll("li > .text")].map((el) => el.getAttribute("role"));
    expect(roles).to.deep.equal(["status", "alert"]);
    await expect(t).to.be.accessible();
  });

  it("auto-dismisses, but pauses while hovered", async () => {
    const t = await fixture<HaloToaster>(html`<halo-toaster></halo-toaster>`);
    t.toast({ title: "Quick", duration: 80 });
    await t.updateComplete;
    const li = t.shadowRoot!.querySelector("li")!;
    li.dispatchEvent(new PointerEvent("pointerenter"));
    await wait(150);
    expect(t.items).to.have.length(1);
    li.dispatchEvent(new PointerEvent("pointerleave"));
    await wait(150);
    expect(t.items).to.have.length(0);
  });

  it("caps the stack at max and F8 focuses the newest toast", async () => {
    const t = await fixture<HaloToaster>(html`<halo-toaster max="2"></halo-toaster>`);
    ["one", "two", "three"].forEach((title) => t.toast({ title, duration: 0 }));
    await t.updateComplete;
    expect(t.items.map((i) => i.title)).to.deep.equal(["two", "three"]);
    await press("F8");
    expect(t.shadowRoot!.activeElement?.textContent).to.contain("three");
    await press("Escape");
    await t.updateComplete;
    expect(t.items.map((i) => i.title)).to.deep.equal(["two"]);
  });
});
