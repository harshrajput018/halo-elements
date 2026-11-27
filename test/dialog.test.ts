import { expect, fixture, html, oneEvent } from "@open-wc/testing";
import "../src/index.js";
import type { HaloDialog } from "../src/index.js";
import { deepActive, press } from "./helpers.js";

describe("halo-dialog", () => {
  it("opens modally, focuses [autofocus], and restores focus on Escape", async () => {
    const root = await fixture<HTMLDivElement>(html`<div>
      <button id="opener">Open</button>
      <halo-dialog heading="Rename file" description="Pick a new name.">
        <input id="name" aria-label="File name" autofocus />
        <halo-button slot="footer">Save</halo-button>
      </halo-dialog>
    </div>`);
    const opener = root.querySelector<HTMLButtonElement>("#opener")!;
    const dialog = root.querySelector<HaloDialog>("halo-dialog")!;
    opener.focus();
    dialog.open = true;
    await dialog.updateComplete;
    const native = dialog.shadowRoot!.querySelector("dialog")!;
    expect(native.open).to.be.true;
    expect(native.matches(":modal")).to.be.true;
    expect(document.activeElement).to.equal(root.querySelector("#name"));
    expect(document.documentElement.style.overflow).to.equal("hidden");
    await expect(dialog).to.be.accessible();

    setTimeout(() => press("Escape"));
    await oneEvent(dialog, "halo-close");
    expect(dialog.open).to.be.false;
    expect(document.activeElement).to.equal(opener);
    expect(document.documentElement.style.overflow).to.equal("");
  });

  it("is labelled by its heading and described by its description", async () => {
    const dialog = await fixture<HaloDialog>(html`<halo-dialog heading="Delete project?" description="This cannot be undone." alert></halo-dialog>`);
    dialog.open = true;
    await dialog.updateComplete;
    const native = dialog.shadowRoot!.querySelector("dialog")!;
    expect(native.getAttribute("role")).to.equal("alertdialog");
    expect(native.getAttribute("aria-labelledby")).to.equal("title");
    expect(native.getAttribute("aria-describedby")).to.equal("desc");
    // With no slotted focusables, focus lands on the close button.
    expect(deepActive()?.getAttribute("aria-label")).to.equal("Close");
    dialog.open = false;
  });

  it("restores focus into a shadow root (e.g. a halo-button opener)", async () => {
    const root = await fixture<HTMLDivElement>(html`<div>
      <halo-button id="opener">Open</halo-button>
      <halo-dialog heading="Hi"><button>OK</button></halo-dialog>
    </div>`);
    const opener = root.querySelector<HTMLElement>("#opener")!;
    const dialog = root.querySelector<HaloDialog>("halo-dialog")!;
    opener.focus();
    dialog.open = true;
    await dialog.updateComplete;
    dialog.open = false;
    await dialog.updateComplete;
    expect(deepActive()).to.equal(opener.shadowRoot!.querySelector("button"));
  });
});
