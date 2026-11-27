import { sendKeys } from "@web/test-runner-commands";

export const press = (key: string) => sendKeys({ press: key });
export const type = (text: string) => sendKeys({ type: text });
export const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r(null)));

/** The element that really has focus, looking through shadow roots. */
export function deepActive(): Element | null {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el;
}
