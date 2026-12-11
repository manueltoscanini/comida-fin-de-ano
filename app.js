// Pegá acá la URL de tu Google Apps Script cuando lo publiques como Web App:
const APPS_SCRIPT_URL = "";

const LOCAL_STORAGE_KEY = "comida_fin_de_ano_rsvps_v2";

const form = document.getElementById("rsvp-form");
const submitBtn = document.getElementById("submit-btn");
const statusEl = document.getElementById("form-status");
const copyPrexBtn = document.getElementById("copy-prex");
const prexNumberEl = document.getElementById("prex-number");
const listEl = document.getElementById("attendees-list");
const summaryEl = document.getElementById("summary-bar");
const transferisteEl = document.getElementById("transferiste");
const pendingNoteEl = document.getElementById("pending-transfer-note");
const whatsappTransferBtn = document.getElementById("whatsapp-transfer-btn");

// Copiar cuenta Prex
copyPrexBtn.addEventListener("click", async () => {
  const number = prexNumberEl.textContent.trim();
  try {
    await navigator.clipboard.writeText(number);
    copyPrexBtn.textContent = "¡Copiado!";
    setTimeout(() => {
      copyPrexBtn.textContent = "Copiar Prex";
    }, 1800);
  } catch {
    copyPrexBtn.textContent = number;
  }
});

// Mostrar aviso de WhatsApp solo si todavía no transfirió
function updateTransferNotice() {
  const pending = transferisteEl.value === "Todavía no";
  pendingNoteEl.hidden = !pending;
  whatsappTransferBtn.hidden = !pending;
}

transferisteEl.addEventListener("change", updateTransferNotice);
updateTransferNotice();

function setStatus(msg, type = "") {
  statusEl.textContent = msg;
  statusEl.className = `form-status ${type}`.trim();
}

function getLocalRows() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveLocalRow(row) {
  const rows = getLocalRows();
  rows.unshift(row);
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(rows));
}

function renderAttendees(rows) {
  if (!rows.length) {
    summaryEl.hidden = true;
    listEl.innerHTML = '<p class="muted">Todavía no hay respuestas registradas.</p>';
    return;
  }

  const total = rows.length;
  const cordero = rows.filter((r) => (r.comida || "").includes("Cordero")).length;
  const chorizo = rows.filter((r) => (r.comida || "").includes("Chorizo")).length;
  const transferidos = rows.filter((r) => r.transferiste === "Sí, ya transferí").length;

  summaryEl.hidden = false;
  summaryEl.innerHTML = `
    <span><strong>${total}</strong> confirmados</span>
    <span><strong>${cordero}</strong> cordero</span>
    <span><strong>${chorizo}</strong> chorizo</span>
    <span><strong>${transferidos}</strong> transferidos</span>
  `;

  listEl.innerHTML = rows
    .map((r) => {
      const paidClass = r.transferiste === "Sí, ya transferí" ? "paid" : "";
      const comment = r.comentario ? ` · ${escapeHtml(r.comentario)}` : "";
      return `
        <div class="attendee-row">
          <div class="attendee-main">
            <strong>${escapeHtml(r.nombre)}</strong>
            <span>${escapeHtml(r.comida)}${comment}</span>
          </div>
          <span class="badge ${paidClass}">${escapeHtml(r.transferiste)}</span>
        </div>
      `;
    })
    .join("");
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function loadAttendees() {
  if (!APPS_SCRIPT_URL) {
    renderAttendees(getLocalRows());
    return;
  }

  try {
    const res = await fetch(APPS_SCRIPT_URL);
    if (!res.ok) throw new Error("No se pudo leer la planilla");
    const data = await res.json();
    renderAttendees(Array.isArray(data) ? data : []);
  } catch {
    renderAttendees(getLocalRows());
  }
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const nombre = form.nombre.value.trim();
  if (!nombre) {
    setStatus("Escribí tu nombre para confirmar.", "err");
    form.nombre.focus();
    return;
  }

  const payload = {
    fecha: new Date().toLocaleString("es-UY"),
    nombre,
    comida: form.comida.value,
    transferiste: form.transferiste.value,
    comentario: form.comentario.value.trim(),
  };

  submitBtn.disabled = true;
  setStatus("Guardando...");

  if (!APPS_SCRIPT_URL) {
    saveLocalRow(payload);
    renderAttendees(getLocalRows());
    form.reset();
    updateTransferNotice();
    setStatus("Confirmado en modo local (falta pegar la URL de Google Apps Script en app.js).", "ok");
    submitBtn.disabled = false;
    return;
  }

  try {
    await fetch(APPS_SCRIPT_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    form.reset();
    updateTransferNotice();
    setStatus("¡Confirmación guardada en el Excel!", "ok");
    setTimeout(loadAttendees, 800);
  } catch {
    setStatus("Hubo un error al guardar. Probá de nuevo.", "err");
  } finally {
    submitBtn.disabled = false;
  }
});

loadAttendees();
