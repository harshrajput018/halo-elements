import { expect, fixture, html, oneEvent } from "@open-wc/testing";
import "../src/index.js";
import type { HaloButton } from "../src/index.js";

describe("halo-button", () => {
  it("is accessible and named by its content", async () => {
    const el = await fixture<HaloButton>(html`<halo-button>Save</halo-button>`);
    await expect(el).to.be.accessible();
    const inner = el.shadowRoot!.querySelector("button")!;
    expect(inner.getAttribute("aria-busy")).to.equal("false");
  });

  it("submits its light-DOM form through ElementInternals", async () => {
    const form = await fixture<HTMLFormElement>(html`<form @submit=${(e: Event) => e.preventDefault()}>
      <halo-button type="submit">Send</halo-button>
    </form>`);
    const button = form.querySelector("halo-button")!;
    setTimeout(() => button.shadowRoot!.querySelector("button")!.click());
    const ev = await oneEvent(form, "submit");
    expect(ev).to.exist;
  });

  it("keeps focus but ignores clicks while loading", async () => {
    let clicks = 0;
    const el = await fixture<HaloButton>(html`<halo-button loading @click=${() => clicks++}>Pay</halo-button>`);
    el.focus();
    el.shadowRoot!.querySelector("button")!.click();
    expect(clicks).to.equal(0);
    expect(el.matches(":focus")).to.be.true;
    expect(el.shadowRoot!.querySelector("button")!.getAttribute("aria-disabled")).to.equal("true");
  });

  it("forwards expanded / haspopup / label to the inner button", async () => {
    const el = await fixture<HaloButton>(html`<halo-button label="More" haspopup="menu"></halo-button>`);
    el.expanded = true;
    await el.updateComplete;
    const inner = el.shadowRoot!.querySelector("button")!;
    expect(inner.getAttribute("aria-label")).to.equal("More");
    expect(inner.getAttribute("aria-haspopup")).to.equal("menu");
    expect(inner.getAttribute("aria-expanded")).to.equal("true");
  });
});
