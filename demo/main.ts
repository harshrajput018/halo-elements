import "../src/index.js";
import type { HaloCombobox, HaloDialog, HaloSwitch, HaloToaster } from "../src/index.js";

const $ = <T extends Element>(sel: string) => document.querySelector<T>(sel)!;

const theme = $<HaloSwitch>("#theme");
const dark = matchMedia("(prefers-color-scheme: dark)").matches;
theme.checked = dark;
theme.addEventListener("change", () => (document.documentElement.dataset.theme = theme.checked ? "dark" : "light"));

$<HaloCombobox>("halo-combobox").options = [
  { value: "in", label: "India", hint: "IN" },
  { value: "id", label: "Indonesia", hint: "ID" },
  { value: "ie", label: "Ireland", hint: "IE", disabled: true },
  { value: "jp", label: "Japan", hint: "JP" },
  { value: "de", label: "Germany", hint: "DE" },
  { value: "us", label: "United States", hint: "US" },
  { value: "gb", label: "United Kingdom", hint: "GB" },
];

const form = $<HTMLFormElement>("#signup");
const formLog = $("#form-log");
form.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!form.checkValidity()) {
    const invalid = [...form.elements].filter((el) => !(el as HTMLInputElement).checkValidity?.()).map((el) => (el as HTMLInputElement).name);
    formLog.textContent = `form.checkValidity() = false → invalid: ${invalid.join(", ")}`;
    return;
  }
  formLog.textContent = `FormData → ${JSON.stringify(Object.fromEntries(new FormData(form)))}`;
});
form.addEventListener("reset", () => (formLog.textContent = "Form reset to defaults."));

const toaster = $<HaloToaster>("halo-toaster");
const dialog = $<HaloDialog>("#confirm");
const menuLog = $("#menu-log");

$("#menu").addEventListener("halo-select", (e) => {
  const { value } = (e as CustomEvent<{ value: string }>).detail;
  menuLog.textContent = `halo-select → ${value}`;
  if (value === "delete") {
    // Let the menu close and return focus to its trigger first, so the dialog
    // restores focus there when it closes.
    queueMicrotask(() => (dialog.open = true));
  }
});
$("#cancel").addEventListener("click", () => (dialog.open = false));
$("#really").addEventListener("click", () => {
  dialog.open = false;
  toaster.toast({ title: "Project deleted", description: "You can restore it for 30 days.", variant: "success", action: { label: "Undo", onClick: () => toaster.toast({ title: "Restored" }) } });
});
$("#toast-ok").addEventListener("click", () => toaster.toast({ title: "Changes saved", description: "Hover me to pause the timer. F8 jumps here.", variant: "success" }));
$("#toast-err").addEventListener("click", () => toaster.toast({ title: "Upload failed", description: "Errors stay until you dismiss them.", variant: "error" }));
