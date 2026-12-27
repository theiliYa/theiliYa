const paletteEl = document.getElementById("palette");
const generateBtn = document.getElementById("generate");
const toast = document.getElementById("toast");

const SWATCH_COUNT = 5;

let colors = [];
let toastTimer = null;

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function hslToHex(h, s, l) {
  s /= 100;
  l /= 100;

  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) =>
    l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));

  const toHex = (x) => Math.round(x * 255).toString(16).padStart(2, "0");
  return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`;
}

function createColor(baseHue, index) {
  const hue = (baseHue + index * randomInt(26, 40) + randomInt(-8, 8) + 360) % 360;
  const saturation = randomInt(48, 72);
  const lightness = randomInt(42, 64);
  return hslToHex(hue, saturation, lightness);
}

function isLight(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 150;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 1600);
}

async function copyColor(hex) {
  try {
    await navigator.clipboard.writeText(hex);
  } catch {
    const area = document.createElement("textarea");
    area.value = hex;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }

  showToast(`${hex.toUpperCase()} copied`);
}

function toggleLock(index) {
  colors[index] = { ...colors[index], locked: !colors[index].locked };
  render();
}

function render() {
  paletteEl.innerHTML = "";

  colors.forEach((color, index) => {
    const swatch = document.createElement("article");
    swatch.className = isLight(color.hex) ? "swatch is-light" : "swatch";
    swatch.style.background = color.hex;

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "copy";
    copyBtn.setAttribute("aria-label", `Copy color ${color.hex}`);

    const hex = document.createElement("span");
    hex.className = "hex";
    hex.textContent = color.hex.toUpperCase();

    const hint = document.createElement("span");
    hint.className = "copy-hint";
    hint.textContent = "Click to copy";

    copyBtn.append(hex, hint);
    copyBtn.addEventListener("click", () => copyColor(color.hex));

    const lockBtn = document.createElement("button");
    lockBtn.type = "button";
    lockBtn.className = color.locked ? "lock locked" : "lock";
    lockBtn.setAttribute("aria-pressed", String(color.locked));
    lockBtn.setAttribute("aria-label", `${color.locked ? "Unlock" : "Lock"} ${color.hex}`);
    lockBtn.textContent = color.locked ? "Locked" : "Lock";
    lockBtn.addEventListener("click", () => toggleLock(index));

    swatch.append(copyBtn, lockBtn);
    paletteEl.appendChild(swatch);
  });
}

function generatePalette() {
  const baseHue = randomInt(0, 359);

  colors = Array.from({ length: SWATCH_COUNT }, (_, index) => {
    const existing = colors[index];
    if (existing && existing.locked) return existing;
    return { hex: createColor(baseHue, index), locked: false };
  });

  render();
}

generateBtn.addEventListener("click", generatePalette);

document.addEventListener("keydown", (event) => {
  if (event.code !== "Space") return;
  if (document.activeElement.tagName === "BUTTON") return;
  event.preventDefault();
  generatePalette();
});

generatePalette();
