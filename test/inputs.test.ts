import { expect, fixture, html } from "@open-wc/testing";
import "../src/index.js";
import type { HaloCheckbox, HaloSwitch, HaloTextField } from "../src/index.js";
import { press } from "./helpers.js";

describe("form controls", () => {
  it("switch: Space toggles it and the form sees the value", async () => {
    const form = await fixture<HTMLFormElement>(html`<form><halo-switch name="wifi">Wi-Fi</halo-switch></form>`);
    const sw = form.querySelector<HaloSwitch>("halo-switch")!;
    await expect(sw).to.be.accessible();
    expect(sw.shadowRoot!.querySelector("input")!.getAttribute("role")).to.equal("switch");
    sw.focus();
    await press("Space");
    await sw.updateComplete;
    expect(sw.checked).to.be.true;
    expect(new FormData(form).get("wifi")).to.equal("on");
    form.reset();
    await sw.updateComplete;
    expect(sw.checked).to.be.false;
    expect(new FormData(form).get("wifi")).to.be.null;
  });

  it("checkbox: supports the mixed state and links its description", async () => {
    const cb = await fixture<HaloCheckbox>(html`<halo-checkbox indeterminate>All files<span slot="description">3 of 5 selected</span></halo-checkbox>`);
    await expect(cb).to.be.accessible();
    const input = cb.shadowRoot!.querySelector("input")!;
    expect(input.indeterminate).to.be.true;
    expect(input.getAttribute("aria-describedby")).to.equal("desc");
    input.click();
    await cb.updateComplete;
    expect(cb.checked).to.be.true;
    expect(cb.indeterminate).to.be.false;
  });

  it("text field: required and error state make the outer form invalid", async () => {
    const form = await fixture<HTMLFormElement>(html`<form><halo-text-field name="email" label="Email" hint="Work email" required></halo-text-field></form>`);
    const tf = form.querySelector<HaloTextField>("halo-text-field")!;
    await expect(tf).to.be.accessible();
    await tf.updateComplete;
    expect(form.checkValidity()).to.be.false;
    tf.value = "me@example.com";
    await tf.updateComplete;
    expect(form.checkValidity()).to.be.true;
    expect(new FormData(form).get("email")).to.equal("me@example.com");
    tf.error = "This email is already taken";
    await tf.updateComplete;
    const input = tf.shadowRoot!.querySelector("input")!;
    expect(input.getAttribute("aria-invalid")).to.equal("true");
    expect(input.getAttribute("aria-describedby")).to.equal("hint err");
    expect(form.checkValidity()).to.be.false;
  });
});
