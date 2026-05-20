// ─── Theme mode: default dark ──────────────────────────────────────────────
const savedTheme = localStorage.getItem("bgEraserTheme") || "dark";
document.body.classList.toggle("theme-dark", savedTheme === "dark");
document.body.classList.toggle("theme-light", savedTheme === "light");

// ─── State ───────────────────────────────────────────────────────────────
let originalImageData = null;
let resultDataURL = null;
let transparentResultReady = false;
let isEyedropperMode = false;

// ─── Elements ────────────────────────────────────────────────────────────
const fileInput = document.getElementById("fileInput");
const dropZone = document.getElementById("dropZone");
const uploadSection = document.getElementById("uploadSection");
const controlsSection = document.getElementById("controlsSection");
const beforeImg = document.getElementById("beforeImg");
const afterImg = document.getElementById("afterImg");
const afterPlaceholder = document.getElementById("afterPlaceholder");
const targetColor = document.getElementById("targetColor");
const colorLabel = document.getElementById("colorLabel");
const toleranceSlider = document.getElementById("toleranceSlider");
const toleranceVal = document.getElementById("toleranceVal");
const outputBgMode = document.getElementById("outputBgMode");
const outputBgColor = document.getElementById("outputBgColor");
const outputBgLabel = document.getElementById("outputBgLabel");
const featherEdge = document.getElementById("featherEdge");
const removeBtn = document.getElementById("removeBtn");
const downloadBtn = document.getElementById("downloadBtn");
const resetBtn = document.getElementById("resetBtn");
const sourceCanvas = document.getElementById("sourceCanvas");
const resultCanvas = document.getElementById("resultCanvas");
const overlay = document.getElementById("processingOverlay");
const eyedropperBtn = document.getElementById("eyedropperBtn");
const canvasEyedropper = document.getElementById("canvasEyedropper");
const eyedropperHint = document.getElementById("eyedropperHint");
const beforeWrapper = document.getElementById("beforeWrapper");
const themeToggle = document.getElementById("themeToggle");
const themeIcon = document.getElementById("themeIcon");
const themeText = document.getElementById("themeText");

// ─── Theme toggle ───────────────────────────────────────────────────────
function setTheme(mode) {
  const isDark = mode === "dark";
  document.body.classList.toggle("theme-dark", isDark);
  document.body.classList.toggle("theme-light", !isDark);
  localStorage.setItem("bgEraserTheme", mode);
  themeIcon.textContent = isDark ? "☾" : "☀";
  themeText.textContent = isDark ? "Dark" : "Light";
  themeToggle.setAttribute("aria-pressed", String(isDark));
}

setTheme(savedTheme);

themeToggle.addEventListener("click", () => {
  const nextTheme = document.body.classList.contains("theme-dark")
    ? "light"
    : "dark";
  setTheme(nextTheme);
});

// ─── Drag & Drop ─────────────────────────────────────────────────────────
dropZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropZone.classList.add("drag-over");
});
dropZone.addEventListener("dragleave", () =>
  dropZone.classList.remove("drag-over"),
);
dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropZone.classList.remove("drag-over");
  const f = e.dataTransfer.files[0];
  if (f && f.type.startsWith("image/")) loadImage(f);
});
fileInput.addEventListener("change", (e) => {
  if (e.target.files[0]) loadImage(e.target.files[0]);
});

// ─── Load Image ──────────────────────────────────────────────────────────
function loadImage(file) {
  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      sourceCanvas.width = img.width;
      sourceCanvas.height = img.height;
      const ctx = sourceCanvas.getContext("2d");
      ctx.drawImage(img, 0, 0);
      originalImageData = ctx.getImageData(0, 0, img.width, img.height);

      beforeImg.src = ev.target.result;
      afterImg.src = "";
      afterPlaceholder.classList.remove("hidden");
      resultDataURL = null;
      transparentResultReady = false;
      downloadBtn.disabled = true;

      uploadSection.classList.add("hidden");
      controlsSection.classList.remove("hidden");
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

// ─── Tolerance display ───────────────────────────────────────────────────
toleranceSlider.addEventListener("input", () => {
  toleranceVal.textContent = toleranceSlider.value;
});

// ─── Color label ─────────────────────────────────────────────────────────
targetColor.addEventListener("input", () => {
  colorLabel.textContent = targetColor.value.toUpperCase();
});

// ─── Output background display ──────────────────────────────────────────
outputBgMode.addEventListener("change", () => {
  renderResultWithBackground();
});

outputBgColor.addEventListener("input", () => {
  outputBgLabel.textContent = outputBgColor.value.toUpperCase();
  renderResultWithBackground();
});

// ─── Eyedropper (canvas pixel pick) ─────────────────────────────────────
eyedropperBtn.addEventListener("click", () => {
  isEyedropperMode = !isEyedropperMode;
  eyedropperBtn.classList.toggle("bg-blue-600", isEyedropperMode);
  eyedropperBtn.classList.toggle("text-white", isEyedropperMode);
  eyedropperBtn.classList.toggle("bg-blue-50", !isEyedropperMode);
  eyedropperBtn.classList.toggle("text-blue-600", !isEyedropperMode);
  canvasEyedropper.classList.toggle("hidden", !isEyedropperMode);
  eyedropperHint.classList.toggle("hidden", !isEyedropperMode);
  beforeWrapper.style.cursor = isEyedropperMode ? "crosshair" : "default";
});

beforeWrapper.addEventListener("click", (e) => {
  if (!isEyedropperMode || !originalImageData) return;
  const rect = beforeImg.getBoundingClientRect();
  const scaleX = sourceCanvas.width / rect.width;
  const scaleY = sourceCanvas.height / rect.height;
  const x = Math.floor((e.clientX - rect.left) * scaleX);
  const y = Math.floor((e.clientY - rect.top) * scaleY);
  const idx = (y * sourceCanvas.width + x) * 4;
  const d = originalImageData.data;
  const hex =
    "#" +
    [d[idx], d[idx + 1], d[idx + 2]]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("");
  targetColor.value = hex;
  colorLabel.textContent = hex.toUpperCase();

  // exit eyedropper mode
  isEyedropperMode = false;
  eyedropperBtn.classList.remove("bg-blue-600", "text-white");
  eyedropperBtn.classList.add("bg-blue-50", "text-blue-600");
  canvasEyedropper.classList.add("hidden");
  eyedropperHint.classList.add("hidden");
  beforeWrapper.style.cursor = "default";
});

// ─── Hex to RGB ──────────────────────────────────────────────────────────
function hexToRgb(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return { r, g, b };
}

// ─── Color distance ──────────────────────────────────────────────────────
function colorDist(r1, g1, b1, r2, g2, b2) {
  return Math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2);
}

// ─── Render result with selected background ───────────────────────────────
function renderResultWithBackground() {
  if (!transparentResultReady) return;

  if (outputBgMode.value === "transparent") {
    resultDataURL = resultCanvas.toDataURL("image/png");
  } else {
    const exportCanvas = document.createElement("canvas");
    exportCanvas.width = resultCanvas.width;
    exportCanvas.height = resultCanvas.height;
    const exportCtx = exportCanvas.getContext("2d");

    exportCtx.fillStyle = outputBgColor.value;
    exportCtx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
    exportCtx.drawImage(resultCanvas, 0, 0);

    resultDataURL = exportCanvas.toDataURL("image/png");
  }

  afterImg.src = resultDataURL;
  afterPlaceholder.classList.add("hidden");
  downloadBtn.disabled = false;
}

// ─── Remove Background ───────────────────────────────────────────────────
function removeBackground() {
  if (!originalImageData) return;
  overlay.classList.add("active");

  setTimeout(() => {
    const { r: tr, g: tg, b: tb } = hexToRgb(targetColor.value);
    const tolerance = parseInt(toleranceSlider.value);
    const feather = featherEdge.checked;
    const width = sourceCanvas.width;
    const height = sourceCanvas.height;

    resultCanvas.width = width;
    resultCanvas.height = height;
    const ctx = resultCanvas.getContext("2d");

    // Copy original
    const src = originalImageData.data;
    const out = ctx.createImageData(width, height);
    const data = out.data;

    // First pass: mark pixels
    const mask = new Float32Array(width * height);
    for (let i = 0; i < width * height; i++) {
      const pi = i * 4;
      const dist = colorDist(src[pi], src[pi + 1], src[pi + 2], tr, tg, tb);
      if (dist <= tolerance) {
        mask[i] = 0; // transparent
      } else if (feather && dist <= tolerance * 1.4) {
        mask[i] = (dist - tolerance) / (tolerance * 0.4); // soft edge
      } else {
        mask[i] = 1; // opaque
      }
    }

    // Write output
    for (let i = 0; i < width * height; i++) {
      const pi = i * 4;
      data[pi] = src[pi];
      data[pi + 1] = src[pi + 1];
      data[pi + 2] = src[pi + 2];
      data[pi + 3] = Math.round(mask[i] * 255);
    }

    ctx.putImageData(out, 0, 0);
    transparentResultReady = true;
    renderResultWithBackground();

    overlay.classList.remove("active");
  }, 50);
}

removeBtn.addEventListener("click", removeBackground);

// ─── Download ─────────────────────────────────────────────────────────────
downloadBtn.addEventListener("click", () => {
  if (!resultDataURL) return;
  const a = document.createElement("a");
  a.href = resultDataURL;
  a.download =
    outputBgMode.value === "transparent" ? "bg-removed.png" : "bg-colored.png";
  a.click();
});

// ─── Reset ────────────────────────────────────────────────────────────────
resetBtn.addEventListener("click", () => {
  uploadSection.classList.remove("hidden");
  controlsSection.classList.add("hidden");
  originalImageData = null;
  resultDataURL = null;
  transparentResultReady = false;
  fileInput.value = "";
  afterImg.src = "";
  beforeImg.src = "";
  afterPlaceholder.classList.remove("hidden");
  downloadBtn.disabled = true;
  isEyedropperMode = false;
});
// Disable right click
document.addEventListener("contextmenu", function (e) {
  e.preventDefault();
});

// 9. Disable DevTools shortcuts
document.addEventListener("keydown", function (e) {
  if (
    e.key === "F12" ||
    (e.ctrlKey &&
      e.shiftKey &&
      ["I", "J", "C"].includes(e.key.toUpperCase())) ||
    (e.ctrlKey && e.key.toUpperCase() === "U")
  ) {
    e.preventDefault();
    return false;
  }
});

// Detect DevTools open
setInterval(function () {
  const threshold = 160;
  if (
    window.outerWidth - window.innerWidth > threshold ||
    window.outerHeight - window.innerHeight > threshold
  ) {
    document.body.innerHTML = `
            <div style="
              display:flex;
              align-items:center;
              justify-content:center;
              height:100vh;
              font-family:sans-serif;
              background:#eef7ff;
              color:#12355B;
              text-align:center;
              padding:20px;
            ">
              <div>
                <h1 style="font-size:32px;margin-bottom:12px;">Upss!!</h1>
                <p>Developer tools terdeteksi.</p>
                <a href="https://github.com/kangarii" target="_blank">Klik disini jika anda butuh resource nya👙</a>
              </div>
            </div>
          `;
  }
}, 1000);
history.scrollRestoration = "manual";
