const STORAGE_KEY = "emocion_diaria_entries_v5";
const STORAGE_KEY_V4 = "emocion_diaria_entries_v4";
const STORAGE_KEY_V3 = "emocion_diaria_entries_v3";
const STORAGE_KEY_V2 = "emocion_diaria_entries_v2";
const STORAGE_KEY_V1 = "emocion_diaria_entries_v1";

const WHEEL = [
  {
    center: "IRA",
    color: "#f7a8ad",
    middle: ["HERIDO", "AMENAZADO", "LLENO DE ODIO", "LOCO", "AGRESIVO", "FRUSTRADO", "DISTANTE", "CRÍTICO"],
    outer: ["ATACADO", "CELOSO", "RESENTIDO", "ULTRAJADO", "FURIOSO", "RABIOSO", "PROVOCADOR", "HOSTIL", "ENFURECIDO", "IRRITADO", "INTROVERTIDO", "DESCONFIADO", "ESCÉPTICO", "SARCÁSTICO"]
  },
  {
    center: "ASCO",
    color: "#b9f5e3",
    middle: ["DISCONFORME", "DECEPCIONADO", "HORRIBLE", "ABSTINENCIA", "CULPABLE"],
    outer: ["MORALISTA", "REACIO", "REPUGNANTE", "REVOLTOSO", "ASCO", "ODIOSO", "AVERSIÓN", "VACILANTE", "ARREPENTIDO", "AVERGONZADO"]
  },
  {
    center: "TRISTEZA",
    color: "#dcc5f7",
    middle: ["ABANDONADO", "DESESPERADO", "DEPRIMIDO", "SOLO", "ABURRIDO"],
    outer: ["IGNORADO", "VICTIMIZADO", "DESVALIDO", "VULNERABLE", "MELANCÓLICO", "VACÍO", "DESAMPARADO", "AISLADO", "APÁTICO", "INDIFERENTE"]
  },
  {
    center: "FELICIDAD",
    color: "#ffd59e",
    middle: ["OPTIMISTA", "ÍNTIMO", "PACÍFICO", "PODEROSO", "ACEPTADO", "ORGULLOSO", "INTERESADO", "ALEGRE"],
    outer: ["INSPIRADO", "ABIERTO", "BROMISTA", "SENSIBLE", "ESPERANZADO", "CARIÑOSO", "PROVOCATIVO", "VALIENTE", "SATISFECHO", "RESPETADO", "SEGURO", "IMPORTANTE", "CURIOSO", "ENTRETENIDO", "EUFÓRICO", "LIBERADO"]
  },
  {
    center: "SORPRESA",
    color: "#fff6a6",
    middle: ["SORPRENDIDO", "CONFUNDIDO", "ASOMBRADO", "ENTUSIASMADO"],
    outer: ["CONMOCIONADO", "ABATIDO", "DESILUSIONADO", "PERPLEJO", "ESTUPEFACTO", "IMPRESIONADO", "ENTUSIASTA", "ENÉRGICO"]
  },
  {
    center: "MIEDO",
    color: "#e5e5e5",
    middle: ["ANSIOSO", "ASUSTADO", "INSEGURO", "SUMISO", "RECHAZADO", "HUMILLADO"],
    outer: ["PREOCUPADO", "AGOBIADO", "ESPANTADO", "ATERRADO", "INSUFICIENTE", "INFERIOR", "INÚTIL", "INSIGNIFICANTE", "MARGINADO", "ALIENADO", "IRRESPETADO", "RIDICULIZADO", "APENADO", "DEVASTADO"]
  }
];

const BODY_GROUPS = [
  {
    group: "Cabeza y cara",
    parts: ["Cabeza", "Frente / sienes", "Cuero cabelludo", "Ojos", "Oídos", "Nariz / senos nasales", "Mejillas", "Boca / labios", "Lengua", "Dientes", "Mandíbula", "Rostro completo"]
  },
  {
    group: "Cuello y garganta",
    parts: ["Cuello", "Nuca", "Garganta", "Voz", "Tráquea", "Base del cuello"]
  },
  {
    group: "Torso frontal",
    parts: ["Pecho", "Corazón / palpitaciones", "Costillas", "Diafragma", "Abdomen alto", "Estómago / digestión", "Abdomen bajo", "Ombligo"]
  },
  {
    group: "Espalda",
    parts: ["Hombros", "Omóplatos", "Espalda alta", "Espalda media", "Espalda baja", "Columna", "Zona lumbar"]
  },
  {
    group: "Brazos y manos",
    parts: ["Brazos", "Axilas", "Codos", "Antebrazos", "Muñecas", "Manos", "Palmas", "Dedos de las manos"]
  },
  {
    group: "Pelvis y zona baja",
    parts: ["Pelvis", "Caderas", "Glúteos", "Ingle", "Genitales", "Suelo pélvico"]
  },
  {
    group: "Piernas",
    parts: ["Muslos", "Rodillas", "Pantorrillas", "Espinillas", "Tobillos"]
  },
  {
    group: "Pies",
    parts: ["Pies", "Plantas", "Talones", "Dedos de los pies"]
  },
  {
    group: "Sensaciones generales",
    parts: ["Piel", "Respiración", "Temperatura", "Energía general", "Peso / liviandad", "Tensión general", "Hormigueo", "Náusea", "Mareo", "Todo el cuerpo", "Sin sensación clara"]
  }
];

const NO_CLEAR_BODY_PART = "Sin sensación clara";

let entries = [];
let editingId = null;
let selection = { center: null, middle: null, outer: null, color: null };
let selectedBodyParts = new Set();
let openBodyGroups = new Set();

const $ = (id) => document.getElementById(id);

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function uid() {
  return crypto?.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random());
}

function escapeHtml(str = "") {
  return String(str).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[c]));
}

function formatDate(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}-${m}-${y}`;
}

function sortedEntries(list = entries) {
  return [...list].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
}

function zoneByCenter(center) {
  return WHEEL.find(z => z.center === center) || null;
}

function findEmotionMeta(label) {
  const needle = String(label || "").toUpperCase();
  for (const zone of WHEEL) {
    if (zone.center === needle) return { center: zone.center, ring: "center", label: needle, color: zone.color };
    if (zone.middle.includes(needle)) return { center: zone.center, ring: "middle", label: needle, color: zone.color };
    if (zone.outer.includes(needle)) return { center: zone.center, ring: "outer", label: needle, color: zone.color };
  }
  return null;
}



function normalizeBodyParts(value) {
  if (Array.isArray(value)) return value.map(v => String(v).trim()).filter(Boolean);
  if (typeof value === "string") return value.split(",").map(v => v.trim()).filter(Boolean);
  return [];
}

function entryBodyParts(entry) {
  return normalizeBodyParts(entry?.bodyParts || entry?.body || entry?.bodyZones || []);
}

function normalizeEntry(entry) {
  const outer = entry.emotionOuter || entry.outer || entry.emotion || entry.specific || "";
  const middle = entry.emotionMiddle || entry.middle || entry.secondary || "";
  const center = entry.emotionCenter || entry.center || entry.wheelZone || entry.main || findEmotionMeta(outer)?.center || findEmotionMeta(middle)?.center || "";
  const color = entry.color || zoneByCenter(center)?.color || findEmotionMeta(outer)?.color || "#f3f4f6";

  return {
    ...entry,
    emotionCenter: center,
    emotionMiddle: middle,
    emotionOuter: outer,
    emotion: outer || middle || center,
    wheelZone: center,
    color,
    bodyParts: entryBodyParts(entry),
    bodyNote: entry.bodyNote || entry.bodySensation || ""
  };
}

function loadEntries() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      entries = JSON.parse(raw).map(normalizeEntry);
      return;
    }

    const v4 = localStorage.getItem(STORAGE_KEY_V4);
    if (v4) {
      entries = JSON.parse(v4).map(normalizeEntry);
      saveEntries();
      return;
    }

    const v3 = localStorage.getItem(STORAGE_KEY_V3);
    if (v3) {
      entries = JSON.parse(v3).map(normalizeEntry);
      saveEntries();
      return;
    }

    const v2 = localStorage.getItem(STORAGE_KEY_V2);
    if (v2) {
      entries = JSON.parse(v2).map(normalizeEntry);
      saveEntries();
      return;
    }

    const v1 = localStorage.getItem(STORAGE_KEY_V1);
    if (v1) {
      entries = JSON.parse(v1).map(normalizeEntry);
      saveEntries();
      return;
    }

    entries = [];
  } catch {
    entries = [];
  }
}

function saveEntries() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2300);
}

function polarToCartesian(radius, angleDeg) {
  const angleRad = (Math.PI / 180) * angleDeg;
  return { x: radius * Math.cos(angleRad), y: radius * Math.sin(angleRad) };
}

function ringPath(innerRadius, outerRadius, startAngle, endAngle) {
  const largeArcFlag = Math.abs(endAngle - startAngle) > 180 ? 1 : 0;
  const outerStart = polarToCartesian(outerRadius, startAngle);
  const outerEnd = polarToCartesian(outerRadius, endAngle);

  if (innerRadius <= 0) {
    return [
      `M 0 0`,
      `L ${outerStart.x.toFixed(3)} ${outerStart.y.toFixed(3)}`,
      `A ${outerRadius} ${outerRadius} 0 ${largeArcFlag} 1 ${outerEnd.x.toFixed(3)} ${outerEnd.y.toFixed(3)}`,
      `Z`
    ].join(" ");
  }

  const innerEnd = polarToCartesian(innerRadius, endAngle);
  const innerStart = polarToCartesian(innerRadius, startAngle);

  return [
    `M ${outerStart.x.toFixed(3)} ${outerStart.y.toFixed(3)}`,
    `A ${outerRadius} ${outerRadius} 0 ${largeArcFlag} 1 ${outerEnd.x.toFixed(3)} ${outerEnd.y.toFixed(3)}`,
    `L ${innerEnd.x.toFixed(3)} ${innerEnd.y.toFixed(3)}`,
    `A ${innerRadius} ${innerRadius} 0 ${largeArcFlag} 0 ${innerStart.x.toFixed(3)} ${innerStart.y.toFixed(3)}`,
    `Z`
  ].join(" ");
}

function readableRotation(angle) {
  let rot = angle + 90;
  if (angle > 90 && angle < 270) rot += 180;
  return rot;
}

function labelText(svg, text, angle, radius, className, textLength = null) {
  const pos = polarToCartesian(radius, angle);
  const t = document.createElementNS("http://www.w3.org/2000/svg", "text");
  t.setAttribute("x", pos.x.toFixed(3));
  t.setAttribute("y", pos.y.toFixed(3));
  t.setAttribute("class", `wheel-label ${className}`);
  if (className !== "center" && className !== "hub" && className !== "subhub") {
    t.setAttribute("transform", `rotate(${readableRotation(angle).toFixed(3)} ${pos.x.toFixed(3)} ${pos.y.toFixed(3)})`);
  }
  if (textLength) {
    t.setAttribute("textLength", String(textLength));
    t.setAttribute("lengthAdjust", "spacingAndGlyphs");
  }
  t.textContent = text;
  svg.appendChild(t);
}

function centerText(svg, text, y, className = "hub") {
  const t = document.createElementNS("http://www.w3.org/2000/svg", "text");
  t.setAttribute("x", "0");
  t.setAttribute("y", String(y));
  t.setAttribute("class", `wheel-label ${className}`);
  t.textContent = text;
  svg.appendChild(t);
}

function addSegment(svg, { label, ring, center, color, startAngle, endAngle, innerRadius, outerRadius, selected, disabled, onSelect }) {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", ringPath(innerRadius, outerRadius, startAngle, endAngle));
  path.setAttribute("fill", color);
  path.setAttribute("class", `wheel-segment${selected ? " selected" : ""}${disabled ? " disabled" : ""}`);
  path.setAttribute("tabindex", disabled ? "-1" : "0");
  path.setAttribute("role", "button");
  path.setAttribute("aria-label", `${label}, ${ring}`);
  path.dataset.label = label;
  path.dataset.ring = ring;
  path.dataset.center = center;

  const run = () => {
    if (disabled) return;
    onSelect();
  };
  path.addEventListener("click", run);
  path.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      run();
    }
  });

  svg.appendChild(path);
}

function currentStep() {
  if (!selection.center) return "center";
  if (!selection.middle) return "middle";
  if (!selection.outer) return "outer";
  return "done";
}

function selectCenter(center) {
  const zone = zoneByCenter(center);
  selection = { center, middle: null, outer: null, color: zone?.color || "#f3f4f6" };
  renderEmotionUI();
}

function selectMiddle(middle) {
  if (!selection.center) {
    toast("Primero elige una emoción del centro.");
    return;
  }
  selection = { ...selection, middle, outer: null };
  renderEmotionUI();
}

function selectOuter(outer) {
  if (!selection.center || !selection.middle) {
    toast("Primero elige centro y zona media.");
    return;
  }
  selection = { ...selection, outer };
  renderEmotionUI();
}

function clearSelection() {
  selection = { center: null, middle: null, outer: null, color: null };
  renderEmotionUI();
}

function resetFromStep(step) {
  if (step === "center") clearSelection();
  if (step === "middle") selection = { ...selection, middle: null, outer: null };
  if (step === "outer") selection = { ...selection, outer: null };
  renderEmotionUI();
}

function renderCenterWheel(svg) {
  const start = -120;
  const zoneSize = 360 / WHEEL.length;
  WHEEL.forEach((zone, index) => {
    const a0 = start + index * zoneSize;
    const a1 = a0 + zoneSize;
    const mid = (a0 + a1) / 2;
    addSegment(svg, {
      label: zone.center,
      ring: "centro",
      center: zone.center,
      color: zone.color,
      startAngle: a0,
      endAngle: a1,
      innerRadius: 0,
      outerRadius: 470,
      selected: selection.center === zone.center,
      onSelect: () => selectCenter(zone.center)
    });
    labelText(svg, zone.center, mid, 260, "center");
  });
}

function renderMiddleWheel(svg) {
  const zone = zoneByCenter(selection.center);
  if (!zone) return renderCenterWheel(svg);

  const count = zone.middle.length;
  const start = -90;
  const size = 360 / count;

  addSegment(svg, {
    label: selection.center,
    ring: "centro",
    center: selection.center,
    color: zone.color,
    startAngle: 0,
    endAngle: 359.99,
    innerRadius: 0,
    outerRadius: 118,
    selected: true,
    onSelect: () => resetFromStep("center")
  });
  centerText(svg, selection.center, 8, "hub");

  zone.middle.forEach((label, index) => {
    const a0 = start + index * size;
    const a1 = a0 + size;
    const mid = (a0 + a1) / 2;
    addSegment(svg, {
      label,
      ring: "zona media",
      center: zone.center,
      color: zone.color,
      startAngle: a0,
      endAngle: a1,
      innerRadius: 126,
      outerRadius: 470,
      selected: selection.middle === label,
      onSelect: () => selectMiddle(label)
    });
    labelText(svg, label, mid, 306, "middle", count >= 8 ? 160 : 220);
  });
}

function renderOuterWheel(svg) {
  const zone = zoneByCenter(selection.center);
  if (!zone) return renderCenterWheel(svg);

  const count = zone.outer.length;
  const start = -90;
  const size = 360 / count;

  addSegment(svg, {
    label: selection.center,
    ring: "centro",
    center: selection.center,
    color: zone.color,
    startAngle: 0,
    endAngle: 359.99,
    innerRadius: 0,
    outerRadius: 102,
    selected: true,
    onSelect: () => resetFromStep("center")
  });
  centerText(svg, selection.center, -12, "hub");
  centerText(svg, selection.middle, 30, "subhub");

  const middleCount = zone.middle.length;
  const middleSize = 360 / middleCount;
  zone.middle.forEach((label, index) => {
    const a0 = start + index * middleSize;
    const a1 = a0 + middleSize;
    addSegment(svg, {
      label,
      ring: "zona media",
      center: zone.center,
      color: zone.color,
      startAngle: a0,
      endAngle: a1,
      innerRadius: 110,
      outerRadius: 210,
      selected: selection.middle === label,
      onSelect: () => selectMiddle(label)
    });
  });

  zone.outer.forEach((label, index) => {
    const a0 = start + index * size;
    const a1 = a0 + size;
    const mid = (a0 + a1) / 2;
    addSegment(svg, {
      label,
      ring: "exterior",
      center: zone.center,
      color: zone.color,
      startAngle: a0,
      endAngle: a1,
      innerRadius: 220,
      outerRadius: 470,
      selected: selection.outer === label,
      onSelect: () => selectOuter(label)
    });
    labelText(svg, label, mid, 350, "outer", count >= 14 ? 132 : 160);
  });
}

function renderEmotionWheel() {
  const root = $("emotionWheel");
  root.innerHTML = "";
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "-500 -500 1000 1000");
  svg.setAttribute("aria-hidden", "false");

  const step = currentStep();
  if (step === "center") renderCenterWheel(svg);
  if (step === "middle") renderMiddleWheel(svg);
  if (step === "outer" || step === "done") renderOuterWheel(svg);

  root.appendChild(svg);
}

function renderEmotionSteps() {
  const step = currentStep();
  const steps = [
    { key: "center", title: "1. Centro", value: selection.center, empty: "Elige emoción" },
    { key: "middle", title: "2. Zona media", value: selection.middle, empty: "Elige categoría" },
    { key: "outer", title: "3. Exterior", value: selection.outer, empty: "Elige palabra" }
  ];

  $("emotionSteps").innerHTML = steps.map(s => `
    <div class="step-chip ${step === s.key ? "active" : ""} ${s.value ? "done" : "empty"}">
      <div><span>${s.title}</span><strong>${escapeHtml(s.value || s.empty)}</strong></div>
      ${s.value ? `<button class="step-reset" type="button" data-reset="${s.key}">Cambiar</button>` : ""}
    </div>
  `).join("");

  document.querySelectorAll("[data-reset]").forEach(btn => {
    btn.addEventListener("click", () => resetFromStep(btn.dataset.reset));
  });
}

function renderInstruction() {
  const step = currentStep();
  const text = {
    center: "Paso 1: toca una emoción del centro. Esta vista muestra menos texto para que se lea mejor en iPhone.",
    middle: `Paso 2: ahora elige una palabra de la zona media dentro de ${selection.center}.`,
    outer: `Paso 3: elige una palabra de la zona exterior. No se infiere desde la zona media: tú la seleccionas explícitamente.`,
    done: "Selección completa. Puedes guardar el registro o cambiar cualquier nivel."
  }[step];
  $("wheelInstruction").textContent = text;
}

function renderOptionButtons() {
  const step = currentStep();
  let options = [];
  let handler = null;

  if (step === "center") {
    options = WHEEL.map(z => ({ label: z.center, color: z.color, selected: selection.center === z.center }));
    handler = selectCenter;
  } else if (step === "middle") {
    const zone = zoneByCenter(selection.center);
    options = (zone?.middle || []).map(label => ({ label, color: zone.color, selected: selection.middle === label }));
    handler = selectMiddle;
  } else {
    const zone = zoneByCenter(selection.center);
    options = (zone?.outer || []).map(label => ({ label, color: zone.color, selected: selection.outer === label }));
    handler = selectOuter;
  }

  $("emotionOptions").innerHTML = options.map(o => `
    <button type="button" class="${o.selected ? "selected" : ""}" data-option="${escapeHtml(o.label)}" style="background:${o.color}">${escapeHtml(o.label)}</button>
  `).join("");

  document.querySelectorAll("[data-option]").forEach(btn => {
    btn.addEventListener("click", () => handler(btn.dataset.option));
  });
}

function renderSelectedEmotionBox() {
  const box = $("selectedEmotionBox");
  const complete = selection.center && selection.middle && selection.outer;
  box.className = `selected-emotion ${complete ? "" : "empty"}`;
  box.style.borderColor = selection.color || "";

  if (!selection.center) {
    box.innerHTML = `<span class="muted">Ruta emocional</span><strong>Centro → zona media → exterior</strong>`;
    return;
  }

  box.innerHTML = `
    <span class="muted">Ruta emocional</span>
    <strong>${escapeHtml([selection.center, selection.middle, selection.outer].filter(Boolean).join(" → "))}</strong>
    <span class="muted">${complete ? "Lista para guardar" : "Completa los 3 niveles antes de guardar"}</span>
  `;
}

function renderEmotionUI() {
  renderEmotionSteps();
  renderInstruction();
  renderEmotionWheel();
  renderOptionButtons();
  renderSelectedEmotionBox();
}


function allBodyParts() {
  return BODY_GROUPS.flatMap(group => group.parts);
}

function bodyGroupSelectedCount(group) {
  return group.parts.filter(part => selectedBodyParts.has(part)).length;
}

function toggleBodyGroup(groupName) {
  if (openBodyGroups.has(groupName)) openBodyGroups.delete(groupName);
  else openBodyGroups.add(groupName);
  renderBodySelector();
}

function expandGroupsWithSelection() {
  BODY_GROUPS.forEach(group => {
    if (bodyGroupSelectedCount(group) > 0) openBodyGroups.add(group.group);
  });
}

function toggleBodyPart(part) {
  if (!allBodyParts().includes(part)) return;

  if (part === NO_CLEAR_BODY_PART) {
    selectedBodyParts = selectedBodyParts.has(NO_CLEAR_BODY_PART) ? new Set() : new Set([NO_CLEAR_BODY_PART]);
  } else {
    selectedBodyParts.delete(NO_CLEAR_BODY_PART);
    if (selectedBodyParts.has(part)) selectedBodyParts.delete(part);
    else selectedBodyParts.add(part);
  }

  expandGroupsWithSelection();
  renderBodySelector();
  renderSelectedBodyBox();
}

function clearBodySelection() {
  selectedBodyParts = new Set();
  openBodyGroups = new Set();
  $("bodyNote").value = "";
  renderBodySelector();
  renderSelectedBodyBox();
}

function renderBodySelector() {
  const root = $("bodySelector");
  if (!root) return;
  root.innerHTML = BODY_GROUPS.map((group, index) => {
    const isOpen = openBodyGroups.has(group.group);
    const selectedCount = bodyGroupSelectedCount(group);
    return `
      <section class="body-group ${isOpen ? "open" : ""}">
        <button type="button" class="body-group-toggle" data-body-group="${escapeHtml(group.group)}" aria-expanded="${isOpen}" aria-controls="body-panel-${index}">
          <span>
            <strong>${escapeHtml(group.group)}</strong>
            <small>${selectedCount ? `${selectedCount} seleccionado${selectedCount === 1 ? "" : "s"}` : "Toca para desplegar"}</small>
          </span>
          <span class="chevron" aria-hidden="true">⌄</span>
        </button>
        <div id="body-panel-${index}" class="body-chip-grid ${isOpen ? "" : "collapsed"}">
          ${group.parts.map(part => `
            <button type="button" class="body-chip ${selectedBodyParts.has(part) ? "selected" : ""}" data-body-part="${escapeHtml(part)}">${escapeHtml(part)}</button>
          `).join("")}
        </div>
      </section>
    `;
  }).join("");

  document.querySelectorAll("[data-body-group]").forEach(btn => {
    btn.addEventListener("click", () => toggleBodyGroup(btn.dataset.bodyGroup));
  });

  document.querySelectorAll("[data-body-part]").forEach(btn => {
    btn.addEventListener("click", () => toggleBodyPart(btn.dataset.bodyPart));
  });
}

function renderSelectedBodyBox() {
  const box = $("selectedBodyBox");
  if (!box) return;
  const parts = [...selectedBodyParts];
  box.className = `selected-body ${parts.length ? "" : "empty"}`;

  if (!parts.length) {
    box.innerHTML = `<span class="muted">Cuerpo</span><strong>Elige una o más zonas</strong>`;
    return;
  }

  box.innerHTML = `
    <span class="muted">Cuerpo</span>
    <strong>${escapeHtml(parts.join(", "))}</strong>
    <span class="muted">${parts.length} zona${parts.length === 1 ? "" : "s"} seleccionada${parts.length === 1 ? "" : "s"}</span>
  `;
}

function initBodySelector() {
  $("clearBodyBtn").addEventListener("click", clearBodySelection);
  renderBodySelector();
  renderSelectedBodyBox();
}

function initTabs() {
  document.querySelectorAll(".tab").forEach(btn => {
    btn.addEventListener("click", () => showView(btn.dataset.view));
  });
}

function showView(name) {
  document.querySelectorAll(".tab").forEach(btn => btn.classList.toggle("active", btn.dataset.view === name));
  document.querySelectorAll(".view").forEach(view => view.classList.remove("active"));
  $(`view-${name}`).classList.add("active");

  if (name === "history") renderHistory();
  if (name === "report") renderReportPreview();
}

function initCenterSelect() {
  const select = $("historyCenter");
  const current = select.value;
  select.innerHTML = `<option value="">Todas</option>` + WHEEL
    .map(e => `<option value="${escapeHtml(e.center)}">${escapeHtml(e.center)}</option>`)
    .join("");
  select.value = current || "";
}

function setDefaultDates() {
  $("entryDate").value = todayISO();
  $("reportFrom").value = todayISO().slice(0, 8) + "01";
  $("reportTo").value = todayISO();
}

function initForm() {
  $("intensity").addEventListener("input", (e) => {
    $("intensityValue").textContent = e.target.value;
  });

  $("clearEmotionBtn").addEventListener("click", clearSelection);

  $("entryForm").addEventListener("submit", (e) => {
    e.preventDefault();

    if (!selection.center || !selection.middle || !selection.outer) {
      toast("Completa centro, zona media y exterior.");
      return;
    }

    if (!selectedBodyParts.size) {
      toast("Marca al menos una zona corporal. Si no la ubicas, usa ‘Sin sensación clara’.");
      return;
    }

    const entry = {
      id: editingId || uid(),
      date: $("entryDate").value,
      emotionCenter: selection.center,
      emotionMiddle: selection.middle,
      emotionOuter: selection.outer,
      emotion: selection.outer,
      wheelZone: selection.center,
      color: selection.color,
      intensity: Number($("intensity").value),
      bodyParts: [...selectedBodyParts],
      bodyNote: $("bodyNote").value.trim(),
      tags: $("tags").value.split(",").map(t => t.trim()).filter(Boolean),
      note: $("note").value.trim(),
      createdAt: editingId ? (entries.find(x => x.id === editingId)?.createdAt || new Date().toISOString()) : new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    if (!entry.date || !entry.note) {
      toast("Completa fecha y párrafo.");
      return;
    }

    const sameDate = entries.find(x => x.date === entry.date && x.id !== editingId);
    if (sameDate && !confirm("Ya existe un registro para esa fecha. ¿Quieres guardar otro registro igualmente?")) {
      return;
    }

    if (editingId) {
      entries = entries.map(x => x.id === editingId ? entry : x);
      toast("Registro actualizado.");
    } else {
      entries.push(entry);
      toast("Registro guardado.");
    }

    saveEntries();
    resetForm();
    renderHistory();
    renderReportPreview();
  });

  $("cancelEditBtn").addEventListener("click", resetForm);
}

function resetForm() {
  editingId = null;
  $("formTitle").textContent = "Nuevo registro";
  $("cancelEditBtn").classList.add("hidden");
  $("entryForm").reset();
  $("entryDate").value = todayISO();
  $("intensity").value = "5";
  $("intensityValue").textContent = "5";
  clearSelection();
  clearBodySelection();
}

function entryCenter(entry) {
  return normalizeEntry(entry).emotionCenter || "";
}

function entryMiddle(entry) {
  return normalizeEntry(entry).emotionMiddle || "";
}

function entryOuter(entry) {
  return normalizeEntry(entry).emotionOuter || "";
}

function entryColor(entry) {
  const e = normalizeEntry(entry);
  return e.color || zoneByCenter(e.emotionCenter)?.color || "#f3f4f6";
}

function entryPath(entry) {
  const e = normalizeEntry(entry);
  return [e.emotionCenter, e.emotionMiddle, e.emotionOuter].filter(Boolean).join(" → ");
}

function editEntry(id) {
  const entry = normalizeEntry(entries.find(e => e.id === id));
  if (!entry) return;

  editingId = id;
  $("formTitle").textContent = "Editar registro";
  $("cancelEditBtn").classList.remove("hidden");
  $("entryDate").value = entry.date;
  $("intensity").value = entry.intensity;
  $("intensityValue").textContent = entry.intensity;
  $("tags").value = (entry.tags || []).join(", ");
  $("note").value = entry.note;
  $("bodyNote").value = entry.bodyNote || "";
  selectedBodyParts = new Set(entryBodyParts(entry));
  expandGroupsWithSelection();
  renderBodySelector();
  renderSelectedBodyBox();
  selection = {
    center: entry.emotionCenter || null,
    middle: entry.emotionMiddle || null,
    outer: entry.emotionOuter || null,
    color: entry.color || zoneByCenter(entry.emotionCenter)?.color || null
  };
  renderEmotionUI();

  showView("new");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function deleteEntry(id) {
  const entry = entries.find(e => e.id === id);
  if (!entry) return;
  if (!confirm(`¿Borrar el registro del ${formatDate(entry.date)}?`)) return;
  entries = entries.filter(e => e.id !== id);
  saveEntries();
  renderHistory();
  renderReportPreview();
  toast("Registro borrado.");
}

function getHistoryFiltered() {
  const from = $("historyFrom").value;
  const to = $("historyTo").value;
  const center = $("historyCenter").value;

  return entries.map(normalizeEntry).filter(e => {
    if (from && e.date < from) return false;
    if (to && e.date > to) return false;
    if (center && e.emotionCenter !== center) return false;
    return true;
  });
}

function renderHistory() {
  initCenterSelect();
  const list = $("historyList");
  const filtered = sortedEntries(getHistoryFiltered());

  if (!filtered.length) {
    list.innerHTML = `<p class="muted">No hay registros para estos filtros.</p>`;
    return;
  }

  list.innerHTML = filtered.map(e => {
    const tags = (e.tags || []).map(t => `<span class="pill">#${escapeHtml(t)}</span>`).join("");
    const body = entryBodyParts(e);
    const bodyHtml = body.length ? `<div class="body-history"><span class="muted">Cuerpo:</span> ${body.map(p => `<span class="pill body-pill">${escapeHtml(p)}</span>`).join("")}</div>` : "";
    const bodyNoteHtml = e.bodyNote ? `<p class="body-note"><span class="muted">Sensación corporal:</span> ${escapeHtml(e.bodyNote)}</p>` : "";
    return `
      <article class="entry">
        <div class="entry-head">
          <div>
            <h3>${formatDate(e.date)}</h3>
            <span class="pill" style="background:${entryColor(e)}">${escapeHtml(entryCenter(e))}</span>
            <span class="pill">${escapeHtml(entryMiddle(e))}</span>
            <span class="pill">${escapeHtml(entryOuter(e))}</span>
            <span class="pill">Intensidad ${e.intensity}/10</span>
          </div>
        </div>
        <p class="entry-note">${escapeHtml(e.note)}</p>
        ${bodyHtml}
        ${bodyNoteHtml}
        <div>${tags}</div>
        <div class="entry-actions">
          <button type="button" onclick="editEntry('${e.id}')">Editar</button>
          <button type="button" onclick="deleteEntry('${e.id}')">Borrar</button>
        </div>
      </article>
    `;
  }).join("");
}

function initFilters() {
  ["historyFrom", "historyTo", "historyCenter"].forEach(id => $(id).addEventListener("input", renderHistory));
  ["reportFrom", "reportTo"].forEach(id => $(id).addEventListener("input", renderReportPreview));
  $("clearFiltersBtn").addEventListener("click", () => {
    $("historyFrom").value = "";
    $("historyTo").value = "";
    $("historyCenter").value = "";
    renderHistory();
  });
}

function getReportEntries() {
  const from = $("reportFrom").value;
  const to = $("reportTo").value;
  return sortedEntries(entries.map(normalizeEntry).filter(e => {
    if (from && e.date < from) return false;
    if (to && e.date > to) return false;
    return true;
  })).reverse();
}

function summarize(list) {
  const countsCenter = {};
  const countsMiddle = {};
  const countsOuter = {};
  const countsBody = {};
  let totalIntensity = 0;

  list.forEach(e => {
    countsCenter[e.emotionCenter || "Sin centro"] = (countsCenter[e.emotionCenter || "Sin centro"] || 0) + 1;
    countsMiddle[e.emotionMiddle || "Sin zona media"] = (countsMiddle[e.emotionMiddle || "Sin zona media"] || 0) + 1;
    countsOuter[e.emotionOuter || "Sin exterior"] = (countsOuter[e.emotionOuter || "Sin exterior"] || 0) + 1;
    entryBodyParts(e).forEach(part => {
      countsBody[part] = (countsBody[part] || 0) + 1;
    });
    totalIntensity += Number(e.intensity || 0);
  });

  const top = (obj) => Object.entries(obj).sort((a, b) => b[1] - a[1])[0] || ["-", 0];
  const avg = list.length ? (totalIntensity / list.length).toFixed(1) : "0.0";
  return { countsCenter, countsMiddle, countsOuter, countsBody, topCenter: top(countsCenter), topMiddle: top(countsMiddle), topOuter: top(countsOuter), topBody: top(countsBody), avg };
}

function renderReportPreview() {
  const list = getReportEntries();
  const box = $("reportPreview");

  if (!list.length) {
    box.innerHTML = `<p class="muted">No hay registros en este período.</p>`;
    return;
  }

  const s = summarize(list);
  box.innerHTML = `
    <div class="summary-grid">
      <div class="metric"><span class="muted">Registros</span><strong>${list.length}</strong></div>
      <div class="metric"><span class="muted">Intensidad promedio</span><strong>${s.avg}/10</strong></div>
      <div class="metric"><span class="muted">Centro frecuente</span><strong>${escapeHtml(s.topCenter[0])}</strong></div>
      <div class="metric"><span class="muted">Exterior frecuente</span><strong>${escapeHtml(s.topOuter[0])}</strong></div>
      <div class="metric"><span class="muted">Zona corporal frecuente</span><strong>${escapeHtml(s.topBody[0])}</strong></div>
    </div>
  `;
}

async function generatePdf() {
  if (!window.jspdf?.jsPDF) {
    toast("No se pudo cargar el generador PDF. Revisa tu conexión e intenta nuevamente.");
    return;
  }

  const list = getReportEntries();
  if (!list.length) {
    toast("No hay registros para exportar.");
    return;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 14;
  let y = 16;

  const from = $("reportFrom").value || list[0]?.date || "";
  const to = $("reportTo").value || list[list.length - 1]?.date || "";
  const s = summarize(list);

  function addPageIfNeeded(extra = 16) {
    if (y + extra > pageH - margin) {
      doc.addPage();
      y = 16;
    }
  }

  function text(line, x = margin, size = 11, style = "normal") {
    addPageIfNeeded(size * 0.55);
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
    doc.text(String(line), x, y);
    y += size * 0.48;
  }

  function wrapped(str, x = margin, maxW = pageW - margin * 2, size = 10) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(size);
    const lines = doc.splitTextToSize(String(str || ""), maxW);
    lines.forEach(line => {
      addPageIfNeeded(7);
      doc.text(line, x, y);
      y += 5;
    });
  }

  function frequencySection(title, obj) {
    text(title, margin, 14, "bold");
    Object.entries(obj)
      .sort((a, b) => b[1] - a[1])
      .forEach(([name, count]) => text(`${name}: ${count}`));
    y += 4;
  }

  doc.setProperties({
    title: `Reporte emocional ${formatDate(from)} a ${formatDate(to)}`,
    subject: "Reporte de registros emocionales",
    creator: "Emoción Diaria PWA"
  });

  text("Reporte emocional", margin, 19, "bold");
  text(`Período: ${formatDate(from)} a ${formatDate(to)}`, margin, 11);
  y += 3;

  text("Resumen", margin, 14, "bold");
  text(`Registros: ${list.length}`);
  text(`Intensidad promedio: ${s.avg}/10`);
  text(`Centro más frecuente: ${s.topCenter[0]} (${s.topCenter[1]})`);
  text(`Zona media más frecuente: ${s.topMiddle[0]} (${s.topMiddle[1]})`);
  text(`Exterior más frecuente: ${s.topOuter[0]} (${s.topOuter[1]})`);
  text(`Zona corporal más frecuente: ${s.topBody[0]} (${s.topBody[1]})`);
  y += 4;

  frequencySection("Frecuencia por centro", s.countsCenter);
  frequencySection("Frecuencia por zona media", s.countsMiddle);
  frequencySection("Frecuencia por exterior", s.countsOuter);
  frequencySection("Frecuencia corporal", s.countsBody);

  text("Detalle diario", margin, 14, "bold");
  y += 1;

  list.forEach(e => {
    addPageIfNeeded(34);
    doc.setDrawColor(220);
    doc.line(margin, y, pageW - margin, y);
    y += 7;

    text(`${formatDate(e.date)} — ${entryPath(e)}`, margin, 12, "bold");
    text(`Intensidad: ${e.intensity}/10${e.tags?.length ? " | Etiquetas: " + e.tags.join(", ") : ""}`, margin, 10);
    text(`Cuerpo: ${entryBodyParts(e).join(", ") || "-"}`, margin, 10);
    if (e.bodyNote) wrapped(`Sensación corporal: ${e.bodyNote}`, margin, pageW - margin * 2, 10);
    wrapped(e.note, margin, pageW - margin * 2, 10);
    y += 3;
  });

  const fileName = `reporte-emocional-${from || "inicio"}-${to || "fin"}.pdf`;
  const blob = doc.output("blob");
  const file = new File([blob], fileName, { type: "application/pdf" });

  try {
    if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        files: [file],
        title: "Reporte emocional",
        text: "Reporte emocional generado desde Emoción Diaria"
      });
      toast("PDF listo para compartir/guardar.");
      return;
    }
  } catch (err) {
    console.warn(err);
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast("PDF generado.");
}

function initReport() {
  $("generatePdfBtn").addEventListener("click", generatePdf);
}

function initBackup() {
  $("exportJsonBtn").addEventListener("click", () => {
    const payload = {
      app: "Emoción Diaria",
      version: 5,
      exportedAt: new Date().toISOString(),
      entries
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const fileName = `emocion-diaria-respaldo-${todayISO()}.json`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast("Respaldo exportado.");
  });

  $("importJsonInput").addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const txt = await file.text();
      const data = JSON.parse(txt);
      const imported = Array.isArray(data) ? data : data.entries;
      if (!Array.isArray(imported)) throw new Error("Formato inválido");
      if (!confirm(`Importar ${imported.length} registros. Esto reemplazará los datos actuales. ¿Continuar?`)) return;
      entries = imported.map(normalizeEntry);
      saveEntries();
      renderHistory();
      renderReportPreview();
      toast("Respaldo importado.");
    } catch (err) {
      toast("No se pudo importar el archivo.");
    } finally {
      event.target.value = "";
    }
  });

  $("deleteAllBtn").addEventListener("click", () => {
    if (!entries.length) {
      toast("No hay registros para borrar.");
      return;
    }
    if (!confirm("Esto borrará todos tus registros de este dispositivo. ¿Continuar?")) return;
    entries = [];
    saveEntries();
    renderHistory();
    renderReportPreview();
    toast("Todos los registros fueron borrados.");
  });
}

function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(console.warn);
  }
}

function boot() {
  loadEntries();
  setDefaultDates();
  renderEmotionUI();
  initTabs();
  initForm();
  initBodySelector();
  initFilters();
  initReport();
  initBackup();
  initCenterSelect();
  renderReportPreview();
  registerServiceWorker();
}

boot();

window.editEntry = editEntry;
window.deleteEntry = deleteEntry;
