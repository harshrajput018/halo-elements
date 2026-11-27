import { expect, fixture, html, oneEvent } from "@open-wc/testing";
import "../src/index.js";
import type { HaloMenu } from "../src/index.js";
import { deepActive, press, type } from "./helpers.js";

const tpl = () => html`<halo-menu>
  <halo-button slot="trigger">Actions</halo-button>
  <halo-menu-item value="edit">Edit</halo-menu-item>
  <halo-menu-item value="dup">Duplicate</halo-menu-item>
  <halo-menu-item value="arch" disabled>Archive</halo-menu-item>
  <halo-menu-separator></halo-menu-separator>
  <halo-menu-item value="del" danger>Delete</halo-menu-item>
</halo-menu>`;

describe("halo-menu", () => {
  it("menu-button semantics reach the inner <button> of a halo-button trigger", async () => {
    const menu = await fixture<HaloMenu>(tpl());
    const inner = menu.querySelector("halo-button")!.shadowRoot!.querySelector("button")!;
    await menu.querySelector("halo-button")!.updateComplete;
    expect(inner.getAttribute("aria-haspopup")).to.equal("menu");
    expect(inner.getAttribute("aria-expanded")).to.equal("false");
    menu.querySelector<HTMLElement>("halo-button")!.focus();
    await press("ArrowDown");
    await menu.updateComplete;
    await menu.querySelector("halo-button")!.updateComplete;
    expect(inner.getAttribute("aria-expanded")).to.equal("true");
    expect(document.activeElement).to.equal(menu.items[0]);
    await expect(menu).to.be.accessible();
  });

  it("arrows wrap and skip disabled items; ArrowUp on the trigger opens on the last item", async () => {
    const menu = await fixture<HaloMenu>(tpl());
    menu.querySelector<HTMLElement>("halo-button")!.focus();
    await press("ArrowUp");
    await menu.updateComplete;
    expect(document.activeElement).to.equal(menu.items[3]);
    await press("ArrowUp");
    expect(document.activeElement).to.equal(menu.items[1]);
    await press("ArrowDown");
    await press("ArrowDown");
    expect(document.activeElement).to.equal(menu.items[0]);
  });

  it("typeahead jumps to the matching item; Enter fires halo-select and returns focus", async () => {
    const menu = await fixture<HaloMenu>(tpl());
    menu.show();
    await menu.updateComplete;
    await type("de");
    expect(document.activeElement).to.equal(menu.items[3]);
    setTimeout(() => press("Enter"));
    const ev = (await oneEvent(menu, "halo-select")) as CustomEvent;
    expect(ev.detail.value).to.equal("del");
    await menu.updateComplete;
    expect(menu.open).to.be.false;
    expect(deepActive()).to.equal(menu.querySelector("halo-button")!.shadowRoot!.querySelector("button"));
  });

  it("Escape closes and refocuses the trigger; outside pointerdown closes", async () => {
    const menu = await fixture<HaloMenu>(tpl());
    menu.show();
    await menu.updateComplete;
    await press("Escape");
    await menu.updateComplete;
    expect(menu.open).to.be.false;
    menu.show();
    await menu.updateComplete;
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true }));
    await menu.updateComplete;
    expect(menu.open).to.be.false;
  });
});
