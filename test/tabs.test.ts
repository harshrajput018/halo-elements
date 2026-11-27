import { expect, fixture, html } from "@open-wc/testing";
import "../src/index.js";
import type { HaloTabs } from "../src/index.js";
import { press } from "./helpers.js";

const tpl = (activation = "automatic") => html`<halo-tabs label="Settings" activation=${activation}>
  <halo-tab value="a">Account</halo-tab>
  <halo-tab value="b" disabled>Billing</halo-tab>
  <halo-tab value="c">Code</halo-tab>
  <halo-tab-panel value="a">Account panel</halo-tab-panel>
  <halo-tab-panel value="b">Billing panel</halo-tab-panel>
  <halo-tab-panel value="c">Code panel</halo-tab-panel>
</halo-tabs>`;

describe("halo-tabs", () => {
  it("wires roles and id relationships in light DOM", async () => {
    const el = await fixture<HaloTabs>(tpl());
    await expect(el).to.be.accessible();
    const [tab] = el.tabs;
    const [panel] = el.panels;
    expect(tab.getAttribute("aria-controls")).to.equal(panel.id);
    expect(panel.getAttribute("aria-labelledby")).to.equal(tab.id);
    expect(el.panels.filter((p) => !p.hidden)).to.have.length(1);
  });

  it("uses a roving tabindex and skips disabled tabs (automatic activation)", async () => {
    const el = await fixture<HaloTabs>(tpl());
    expect(el.tabs.map((t) => t.tabIndex)).to.deep.equal([0, -1, -1]);
    el.tabs[0].focus();
    await press("ArrowRight");
    await el.updateComplete;
    expect(document.activeElement).to.equal(el.tabs[2]);
    expect(el.value).to.equal("c");
    await press("ArrowRight");
    expect(document.activeElement).to.equal(el.tabs[0]);
    await press("End");
    expect(document.activeElement).to.equal(el.tabs[2]);
  });

  it("manual activation: arrows move focus, Enter selects", async () => {
    const el = await fixture<HaloTabs>(tpl("manual"));
    el.tabs[0].focus();
    await press("ArrowRight");
    expect(document.activeElement).to.equal(el.tabs[2]);
    expect(el.value).to.equal("a");
    await press("Enter");
    await el.updateComplete;
    expect(el.value).to.equal("c");
  });
});
