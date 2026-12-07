(() => {
  "use strict";

  const STORAGE_KEY = "aena_fids_settings_v3";
  const DEFAULT_LANG_ROTATE_SECONDS = 10;
  const MIN_LANG_ROTATE_SECONDS = 3;
  const MAX_LANG_ROTATE_SECONDS = 120;
  const CODESHARE_ROTATE_MS = 3500;
  const DEFAULT_MAX_PAGES = 2;

  const DEFAULT_COLS_S = ["time", "city", "flight", "codeshare", "est", "gate", "obs"];
  const DEFAULT_COLS_L = ["time", "city", "flight", "codeshare", "est", "belt", "obs"];

  const COLUMN_META = {
    time: { fr: "0.56fr", center: false },
    city: { fr: "1.85fr", center: false },
    flight: { fr: "1.38fr", center: false },
    codeshare: { fr: "1.02fr", center: false },
    est: { fr: "0.62fr", center: true },
    terminal: { fr: "0.55fr", center: true },
    gate: { fr: "0.58fr", center: true },
    checkin: { fr: "0.85fr", center: true },
    hall: { fr: "0.58fr", center: true },
    belt: { fr: "0.58fr", center: true },
    obs: { fr: "1.72fr", center: false },
  };

  const I18N = {
    es: {
      code: "ES",
      titleS: "Salidas",
      titleL: "Llegadas",
      colsS: {
        time: "Hora",
        city: "Destino",
        flight: "Vuelo",
        codeshare: "Compartido",
        est: "H.Emb.",
        terminal: "Terminal",
        gate: "Puerta",
        checkin: "Mostradores",
        obs: "Observaciones",
      },
      colsL: {
        time: "Hora",
        city: "Origen",
        flight: "Vuelo",
        codeshare: "Compartido",
        est: "Est.",
        terminal: "Terminal",
        hall: "Sala",
        belt: "Cinta",
        obs: "Observaciones",
      },
      statuses: {
        EMB: "EMBARCANDO",
        ULL: "UL.LLAMADA",
        CAN: "CANCELADO",
        CER: "EMB CERRADO",
        BOR: "FINALIZADO",
        RET: "RETRASADO",
        HOR: "EN HORA",
        BTR: "IR A PUERTA",
        NPT: "NUEVA PUERTA",
        NPR: "NUEVA PTA/RTR",
        NSH: "NUEVA SALA",
        NSR: "NUEVA SALA/RTR",
        FLY: "EN VUELO",
        FNL: "APROXIMÁNDOSE",
        LND: "EN TIERRA",
        IBK: "ENTREGA EQUIP.",
        OPE: "ENTREGA EQUIP.",
        OPF: "ENTREGA EQUIP.",
        DES: "DESVIADO",
        CON: "CONFIRMADO",
        SCO: "SIN CONFIRMAR",
        INF: "INFO NUEVA",
      },
      delayedPrefix: "ESTIMA.",
      empty: "No hay vuelos próximos programados para",
    },
    en: {
      code: "EN",
      titleS: "Departures",
      titleL: "Arrivals",
      colsS: {
        time: "Time",
        city: "Destination",
        flight: "Flight",
        codeshare: "Codeshare",
        est: "Board.",
        terminal: "Terminal",
        gate: "Gate",
        checkin: "Check-in",
        obs: "Remarks",
      },
      colsL: {
        time: "Time",
        city: "Origin",
        flight: "Flight",
        codeshare: "Codeshare",
        est: "Est.",
        terminal: "Terminal",
        hall: "Hall",
        belt: "Belt",
        obs: "Remarks",
      },
      statuses: {
        EMB: "BOARDING",
        ULL: "LAST CALL",
        CAN: "CANCELLED",
        CER: "CLOSED",
        BOR: "ENDED",
        RET: "DELAYED",
        HOR: "ON TIME",
        BTR: "GO TO GATE",
        NPT: "NEW GATE",
        NPR: "NEW GATE/DLY",
        NSH: "NEW LOUNGE",
        NSR: "NEW LOUNGE/DLY",
        FLY: "IN FLIGHT",
        FNL: "APPROACHING",
        LND: "ON THE GROUND",
        IBK: "BAGGAGE DELIVERY",
        OPE: "BAGGAGE DELIVERY",
        OPF: "BAGGAGE DELIVERY",
        DES: "DIVERTED",
        CON: "CONFIRMED",
        SCO: "UNCONFIRMED",
        INF: "NEW INFO",
      },
      delayedPrefix: "EST.",
      empty: "No upcoming flights scheduled for",
    },
    ca: {
      code: "CA",
      titleS: "Sortides",
      titleL: "Arribades",
      colsS: {
        time: "Hora",
        city: "Destinació",
        flight: "Vol",
        codeshare: "Compartit",
        est: "H.Emb.",
        terminal: "Terminal",
        gate: "Porta",
        checkin: "Taulells",
        obs: "Observacions",
      },
      colsL: {
        time: "Hora",
        city: "Origen",
        flight: "Vol",
        codeshare: "Compartit",
        est: "Est.",
        terminal: "Terminal",
        hall: "Sala",
        belt: "Cinta",
        obs: "Observacions",
      },
      statuses: {
        EMB: "EMBARCANT",
        ULL: "ÚLT. CRIDA",
        CAN: "CANCEL·LAT",
        CER: "TANCAT",
        BOR: "FINALITZAT",
        RET: "RETARDAT",
        HOR: "A L'HORA",
        BTR: "ANEU A PORTA",
        NPT: "NOVA PORTA",
        NPR: "NOVA PTA/RTR",
        NSH: "NOVA SALA",
        NSR: "NOVA SALA/RTR",
        FLY: "EN VOL",
        FNL: "APROXIMANT-SE",
        LND: "A TERRA",
        IBK: "LLIURAMENT EQUIP.",
        OPE: "LLIURAMENT EQUIP.",
        OPF: "LLIURAMENT EQUIP.",
        DES: "DESVIAT",
        CON: "CONFIRMAT",
        SCO: "SENSE CONFIRMAR",
        INF: "INFO NOVA",
      },
      delayedPrefix: "EST.",
      empty: "No hi ha vols pròxims programats per a",
    },
    eu: {
      code: "EU",
      titleS: "Irteerak",
      titleL: "Iritsierak",
      colsS: {
        time: "Ordua",
        city: "Helmuga",
        flight: "Hegaldia",
        codeshare: "Partekatua",
        est: "Ontz.O.",
        terminal: "Terminala",
        gate: "Atea",
        checkin: "Fakturazioa",
        obs: "Oharrak",
      },
      colsL: {
        time: "Ordua",
        city: "Jatorria",
        flight: "Hegaldia",
        codeshare: "Partekatua",
        est: "Aurr.",
        terminal: "Terminala",
        hall: "Aretoa",
        belt: "Zinta",
        obs: "Oharrak",
      },
      statuses: {
        EMB: "ONTZIRATZEN",
        ULL: "AZKEN DEIA",
        CAN: "BERTAN BEHERA",
        CER: "ITXITA",
        BOR: "AMAITUTA",
        RET: "ATZERATUTA",
        HOR: "ORDUAN",
        BTR: "ZOAZ ATERA",
        NPT: "ATE BERRIA",
        NPR: "ATE BERRIA/ATZ.",
        NSH: "ARETO BERRIA",
        NSR: "ARETO BERRIA/ATZ.",
        FLY: "HEGALDIAN",
        FNL: "HURBILTZEN",
        LND: "LURREAN",
        IBK: "EKIPAJEA JASOTZEA",
        OPE: "EKIPAJEA JASOTZEA",
        OPF: "EKIPAJEA JASOTZEA",
        DES: "DESBIDERATUA",
        CON: "BAIEZTATUTA",
        SCO: "BAIEZTATU GABE",
        INF: "INFORMAZIO BERRIA",
      },
      delayedPrefix: "AURR.",
      empty: "Ez dago hurrengo hegaldirik programatuta:",
    },
    gl: {
      code: "GL",
      titleS: "Saídas",
      titleL: "Chegadas",
      colsS: {
        time: "Hora",
        city: "Destino",
        flight: "Voo",
        codeshare: "Compartido",
        est: "H.Emb.",
        terminal: "Terminal",
        gate: "Porta",
        checkin: "Mostradores",
        obs: "Observacións",
      },
      colsL: {
        time: "Hora",
        city: "Orixe",
        flight: "Voo",
        codeshare: "Compartido",
        est: "Est.",
        terminal: "Terminal",
        hall: "Sala",
        belt: "Cinta",
        obs: "Observacións",
      },
      statuses: {
        EMB: "EMBARCANDO",
        ULL: "ÚLT. CHAMADA",
        CAN: "CANCELADO",
        CER: "PECHADO",
        BOR: "FINALIZADO",
        RET: "RETRASADO",
        HOR: "EN HORA",
        BTR: "IR Á PORTA",
        NPT: "NOVA PORTA",
        NPR: "NOVA PTA/RTR",
        NSH: "NOVA SALA",
        NSR: "NOVA SALA/RTR",
        FLY: "EN VOO",
        FNL: "APROXIMÁNDOSE",
        LND: "EN TERRA",
        IBK: "ENTREGA EQUIP.",
        OPE: "ENTREGA EQUIP.",
        OPF: "ENTREGA EQUIP.",
        DES: "DESVIADO",
        CON: "CONFIRMADO",
        SCO: "SEN CONFIRMAR",
        INF: "INFO NOVA",
      },
      delayedPrefix: "EST.",
      empty: "Non hai próximos voos programados para",
    },
  };

  const VALID_LANGS = Object.keys(I18N);

  function emptyDirFilters(dir) {
    if (dir === "L") {
      return { belt: [], hall: [], terminal: [], airline: [], destination: [], timeFrom: "", timeTo: "" };
    }
    return { gate: [], checkin: [], terminal: [], airline: [], destination: [], timeFrom: "", timeTo: "" };
  }

  function emptyDirOptions() {
    return { gate: [], checkin: [], belt: [], hall: [], terminal: [], airline: [], destination: [] };
  }

  const state = {
    airports: [],
    selectedAirport: "BIO",
    directions: ["S"],
    days: "today_tomorrow",
    languages: ["es", "en"],
    columnsS: [...DEFAULT_COLS_S],
    columnsL: [...DEFAULT_COLS_L],
    maxPagesS: DEFAULT_MAX_PAGES,
    maxPagesL: DEFAULT_MAX_PAGES,
    langRotateSeconds: DEFAULT_LANG_ROTATE_SECONDS,
    refreshSeconds: 20,
    filtersByDir: {
      S: emptyDirFilters("S"),
      L: emptyDirFilters("L"),
    },
    filterOptionsByDir: {
      S: emptyDirOptions(),
      L: emptyDirOptions(),
    },
    flightsByDir: { S: [], L: [] },
    slides: [{ dir: "S", page: 0, totalDirPages: 1 }],
    slideIndex: 0,
    langIndex: 0,
    codeshareStep: 0,
    pageSize: 12,
    paused: false,
    countdown: 20,
    refreshTimer: null,
    rotateTimer: null,
    codeshareTimer: null,
    clockTimer: null,
    hideCursorTimer: null,
    isBoardActive: false,
  };

  const dom = {
    body: document.body,
    setupScreen: document.getElementById("setup-screen"),
    boardScreen: document.getElementById("board-screen"),
    airportSearch: document.getElementById("airport-search"),
    airportSelect: document.getElementById("airport-select"),
    selectedBadge: document.getElementById("selected-airport-badge"),
    dirCheckboxes: [...document.querySelectorAll('input[name="directions"]')],
    langCheckboxes: [...document.querySelectorAll('input[name="languages"]')],
    colsSCheckboxes: [...document.querySelectorAll('input[name="cols-S"]')],
    colsLCheckboxes: [...document.querySelectorAll('input[name="cols-L"]')],
    colsSGroup: document.getElementById("cols-salidas-group"),
    colsLGroup: document.getElementById("cols-llegadas-group"),
    filtersSGroup: document.getElementById("filters-salidas-group"),
    filtersLGroup: document.getElementById("filters-llegadas-group"),
    langRotateInput: document.getElementById("lang-rotate-seconds"),
    langHint: document.getElementById("lang-hint"),
    dayRadios: [...document.querySelectorAll('input[name="days"]')],
    multiSelects: [...document.querySelectorAll(".multi-select")],
    filterTimeFromS: document.getElementById("filter-S-time-from"),
    filterTimeToS: document.getElementById("filter-S-time-to"),
    filterTimeFromL: document.getElementById("filter-L-time-from"),
    filterTimeToL: document.getElementById("filter-L-time-to"),
    btnClearFilters: document.getElementById("btn-clear-filters"),
    btnLaunch: document.getElementById("btn-launch"),
    btnLaunchFs: document.getElementById("btn-launch-fullscreen"),
    btnBackMenu: document.getElementById("btn-back-menu"),
    btnPrevPage: document.getElementById("btn-prev-page"),
    btnNextPage: document.getElementById("btn-next-page"),
    btnTogglePause: document.getElementById("btn-toggle-pause"),
    btnRefreshNow: document.getElementById("btn-refresh-now"),
    btnFullscreen: document.getElementById("btn-fullscreen"),
    ctrlPageInfo: document.getElementById("ctrl-page-info"),
    ctrlLangInfo: document.getElementById("ctrl-lang-info"),
    ctrlCountdown: document.getElementById("ctrl-countdown"),
    boardHeader: document.getElementById("board-header"),
    boardColumns: document.getElementById("board-columns"),
    boardRows: document.getElementById("board-rows"),
  };

  function clampLangRotateSeconds(raw) {
    const parsed = Math.round(Number(raw));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return DEFAULT_LANG_ROTATE_SECONDS;
    }
    return Math.min(MAX_LANG_ROTATE_SECONDS, Math.max(MIN_LANG_ROTATE_SECONDS, parsed));
  }

  function escapeHtml(text) {
    return String(text ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function loadSettings() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      if (saved.selectedAirport) state.selectedAirport = saved.selectedAirport;
      if (Array.isArray(saved.directions)) {
        const cleanDirs = saved.directions.filter((d) => d === "S" || d === "L");
        if (cleanDirs.length > 0) state.directions = cleanDirs;
      }
      if (saved.days === "today" || saved.days === "today_tomorrow") {
        state.days = saved.days;
      }
      if (Array.isArray(saved.languages)) {
        const clean = saved.languages.filter((l) => VALID_LANGS.includes(l));
        if (clean.length > 0) state.languages = clean;
      }
      if (Array.isArray(saved.columnsS) && saved.columnsS.length > 0) {
        state.columnsS = saved.columnsS.filter((c) => Boolean(I18N.es.colsS[c]));
      }
      if (Array.isArray(saved.columnsL) && saved.columnsL.length > 0) {
        state.columnsL = saved.columnsL.filter((c) => Boolean(I18N.es.colsL[c]));
      }
      if ([1, 2, 3, 4, 5].includes(Number(saved.maxPagesS))) {
        state.maxPagesS = Number(saved.maxPagesS);
      }
      if ([1, 2, 3, 4, 5].includes(Number(saved.maxPagesL))) {
        state.maxPagesL = Number(saved.maxPagesL);
      }
      if (saved.langRotateSeconds !== undefined) {
        state.langRotateSeconds = clampLangRotateSeconds(saved.langRotateSeconds);
      }
      if ([15, 20, 30].includes(Number(saved.refreshSeconds))) {
        state.refreshSeconds = Number(saved.refreshSeconds);
      }
      const toList = (val) => {
        if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
        if (typeof val === "string") return val.split(",").map((v) => v.trim()).filter(Boolean);
        return [];
      };
      if (saved.filtersByDir && typeof saved.filtersByDir === "object") {
        const s = saved.filtersByDir.S || {};
        const l = saved.filtersByDir.L || {};
        state.filtersByDir = {
          S: {
            gate: toList(s.gate),
            checkin: toList(s.checkin),
            terminal: toList(s.terminal),
            airline: toList(s.airline),
            destination: toList(s.destination),
            timeFrom: String(s.timeFrom || ""),
            timeTo: String(s.timeTo || ""),
          },
          L: {
            belt: toList(l.belt),
            hall: toList(l.hall),
            terminal: toList(l.terminal),
            airline: toList(l.airline),
            destination: toList(l.destination),
            timeFrom: String(l.timeFrom || ""),
            timeTo: String(l.timeTo || ""),
          },
        };
      } else if (saved.filters && typeof saved.filters === "object") {
        state.filtersByDir.S = {
          gate: toList(saved.filters.gate),
          checkin: toList(saved.filters.checkin),
          terminal: toList(saved.filters.terminal),
          airline: toList(saved.filters.airline),
          destination: toList(saved.filters.destination),
          timeFrom: String(saved.filters.timeFrom || ""),
          timeTo: String(saved.filters.timeTo || ""),
        };
      }
    } catch {
      // Ignore invalid localStorage
    }
    syncFormWithState();
  }

  function saveSettings() {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        selectedAirport: state.selectedAirport,
        directions: state.directions,
        days: state.days,
        languages: state.languages,
        columnsS: state.columnsS,
        columnsL: state.columnsL,
        maxPagesS: state.maxPagesS,
        maxPagesL: state.maxPagesL,
        langRotateSeconds: state.langRotateSeconds,
        refreshSeconds: state.refreshSeconds,
        filtersByDir: state.filtersByDir,
      })
    );
  }

  function syncFormWithState() {
    for (const cb of dom.dirCheckboxes) {
      cb.checked = state.directions.includes(cb.value);
    }
    const dayRadio = document.querySelector(`input[name="days"][value="${state.days}"]`);
    if (dayRadio) dayRadio.checked = true;

    const refRadio = document.querySelector(`input[name="refresh"][value="${state.refreshSeconds}"]`);
    if (refRadio) refRadio.checked = true;

    for (const cb of dom.langCheckboxes) {
      cb.checked = state.languages.includes(cb.value);
    }
    for (const cb of dom.colsSCheckboxes) {
      cb.checked = state.columnsS.includes(cb.value);
    }
    for (const cb of dom.colsLCheckboxes) {
      cb.checked = state.columnsL.includes(cb.value);
    }
    const maxSRadio = document.querySelector(`input[name="max-pages-S"][value="${state.maxPagesS}"]`);
    if (maxSRadio) maxSRadio.checked = true;
    const maxLRadio = document.querySelector(`input[name="max-pages-L"][value="${state.maxPagesL}"]`);
    if (maxLRadio) maxLRadio.checked = true;
    if (dom.langRotateInput) dom.langRotateInput.value = String(state.langRotateSeconds);
    if (dom.filterTimeFromS) dom.filterTimeFromS.value = state.filtersByDir.S.timeFrom;
    if (dom.filterTimeToS) dom.filterTimeToS.value = state.filtersByDir.S.timeTo;
    if (dom.filterTimeFromL) dom.filterTimeFromL.value = state.filtersByDir.L.timeFrom;
    if (dom.filterTimeToL) dom.filterTimeToL.value = state.filtersByDir.L.timeTo;

    renderAllMultiSelects();
    updateColumnPanelsVisibility();
    updateLangHint();
  }

  function foldText(text) {
    return String(text || "")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  }

  function renderMultiSelect(container) {
    const dir = container.dataset.dir || "S";
    const key = container.dataset.filter;
    const selectedValues = (state.filtersByDir[dir] && state.filtersByDir[dir][key]) || [];
    const options = (state.filterOptionsByDir[dir] && state.filterOptionsByDir[dir][key]) || [];
    const tagsEl = container.querySelector(".ms-tags");
    const searchEl = container.querySelector(".ms-search");
    const dropdownEl = container.querySelector(".ms-dropdown");

    const labelByVal = new Map(options.map((opt) => [opt.value, opt.label]));
    tagsEl.innerHTML = selectedValues
      .map((val) => {
        const label = labelByVal.get(val) || val;
        return `
          <span class="ms-tag">
            <span class="ms-tag-text" title="${escapeHtml(label)}">${escapeHtml(label)}</span>
            <button type="button" class="ms-tag-remove" data-value="${escapeHtml(val)}" aria-label="Quitar ${escapeHtml(label)}">×</button>
          </span>
        `;
      })
      .join("");

    const query = foldText(searchEl.value);
    const matching = options.filter((opt) => {
      if (!query) return true;
      return foldText(opt.label).includes(query) || foldText(opt.value).includes(query);
    });

    if (matching.length === 0) {
      dropdownEl.innerHTML = `<div class="ms-empty">${options.length === 0 ? "Sin opciones disponibles para esta selección" : "Ninguna coincidencia"}</div>`;
    } else {
      dropdownEl.innerHTML = matching
        .map((opt) => {
          const isSel = selectedValues.includes(opt.value);
          return `
            <button type="button" class="ms-option${isSel ? " selected" : ""}" data-value="${escapeHtml(opt.value)}" role="option" aria-selected="${isSel}">
              <span>${escapeHtml(opt.label)}</span>
              <span class="ms-option-check">${isSel ? "✓" : ""}</span>
            </button>
          `;
        })
        .join("");
    }
  }

  function renderAllMultiSelects() {
    for (const container of dom.multiSelects) {
      renderMultiSelect(container);
    }
  }

  function closeAllMultiSelectDropdowns(exceptContainer = null) {
    for (const container of dom.multiSelects) {
      if (container !== exceptContainer) {
        container.querySelector(".ms-dropdown")?.classList.add("hidden");
      }
    }
  }

  async function fetchFilterOptions() {
    const airport = dom.airportSelect.value || state.selectedAirport;
    const dirs = dom.dirCheckboxes.filter((cb) => cb.checked).map((cb) => cb.value);
    const dayEl = document.querySelector('input[name="days"]:checked');
    const days = dayEl ? dayEl.value : state.days;
    if (!airport || dirs.length === 0) return;

    try {
      const results = await Promise.all(
        dirs.map(async (dir) => {
          const params = new URLSearchParams({ airport, types: dir, days });
          const resp = await fetch(`/api/filter-options?${params.toString()}`);
          if (!resp.ok) return [dir, null];
          const data = await resp.json();
          return [dir, data];
        })
      );

      for (const [dir, data] of results) {
        if (!data) continue;
        state.filterOptionsByDir[dir] = {
          gate: data.gates || [],
          checkin: data.checkins || [],
          belt: data.belts || [],
          hall: data.halls || [],
          terminal: data.terminals || [],
          airline: data.airlines || [],
          destination: data.destinations || [],
        };
        const keys = dir === "L"
          ? ["belt", "hall", "terminal", "airline", "destination"]
          : ["gate", "checkin", "terminal", "airline", "destination"];
        for (const key of keys) {
          const valid = new Set(state.filterOptionsByDir[dir][key].map((opt) => opt.value));
          state.filtersByDir[dir][key] = (state.filtersByDir[dir][key] || []).filter((val) => valid.has(val));
        }
      }
      renderAllMultiSelects();
    } catch (err) {
      console.error("Error cargando opciones de filtro:", err);
    }
  }

  function updateColumnPanelsVisibility() {
    const showS = dom.dirCheckboxes.find((cb) => cb.value === "S")?.checked;
    const showL = dom.dirCheckboxes.find((cb) => cb.value === "L")?.checked;
    dom.colsSGroup.classList.toggle("hidden", !showS);
    dom.colsLGroup.classList.toggle("hidden", !showL);
    dom.filtersSGroup?.classList.toggle("hidden", !showS);
    dom.filtersLGroup?.classList.toggle("hidden", !showL);
  }

  function updateLangHint() {
    for (const cb of dom.langCheckboxes) {
      const span = cb.nextElementSibling;
      const orderIdx = state.languages.indexOf(cb.value);
      if (span) {
        if (orderIdx >= 0) {
          span.setAttribute("data-order", String(orderIdx + 1));
        } else {
          span.removeAttribute("data-order");
        }
      }
    }
    const orderedCodes = state.languages.map((code) => I18N[code].code);
    const secs = clampLangRotateSeconds(dom.langRotateInput ? dom.langRotateInput.value : state.langRotateSeconds);
    dom.langHint.textContent = `Orden de rotación por pantalla: ${orderedCodes.join(" → ")} (${secs}s por idioma)`;
  }

  function readFormIntoState() {
    if (dom.airportSelect.value) {
      state.selectedAirport = dom.airportSelect.value;
    }
    const dirs = dom.dirCheckboxes.filter((cb) => cb.checked).map((cb) => cb.value);
    const dayEl = document.querySelector('input[name="days"]:checked');
    const refEl = document.querySelector('input[name="refresh"]:checked');
    const colsS = dom.colsSCheckboxes.filter((cb) => cb.checked).map((cb) => cb.value);
    const colsL = dom.colsLCheckboxes.filter((cb) => cb.checked).map((cb) => cb.value);
    const maxSEl = document.querySelector('input[name="max-pages-S"]:checked');
    const maxLEl = document.querySelector('input[name="max-pages-L"]:checked');

    state.directions = dirs.length > 0 ? dirs : ["S"];
    state.days = dayEl ? dayEl.value : "today_tomorrow";
    state.refreshSeconds = refEl ? Number(refEl.value) : 20;
    if (state.languages.length === 0) {
      state.languages = ["es"];
    }
    state.columnsS = colsS.length > 0 ? colsS : [...DEFAULT_COLS_S];
    state.columnsL = colsL.length > 0 ? colsL : [...DEFAULT_COLS_L];
    state.maxPagesS = maxSEl ? Number(maxSEl.value) : DEFAULT_MAX_PAGES;
    state.maxPagesL = maxLEl ? Number(maxLEl.value) : DEFAULT_MAX_PAGES;
    state.langRotateSeconds = clampLangRotateSeconds(dom.langRotateInput ? dom.langRotateInput.value : state.langRotateSeconds);
    if (dom.langRotateInput) dom.langRotateInput.value = String(state.langRotateSeconds);
    state.filtersByDir.S = {
      ...state.filtersByDir.S,
      timeFrom: dom.filterTimeFromS ? dom.filterTimeFromS.value.trim() : "",
      timeTo: dom.filterTimeToS ? dom.filterTimeToS.value.trim() : "",
    };
    state.filtersByDir.L = {
      ...state.filtersByDir.L,
      timeFrom: dom.filterTimeFromL ? dom.filterTimeFromL.value.trim() : "",
      timeTo: dom.filterTimeToL ? dom.filterTimeToL.value.trim() : "",
    };
    saveSettings();
  }

  function renderAirportOptions(filterText = "") {
    const query = filterText.trim().toLowerCase();
    const filtered = state.airports.filter((a) => {
      if (!query) return true;
      return (
        a.iata.toLowerCase().includes(query) ||
        (a.icao || "").toLowerCase().includes(query) ||
        a.name.toLowerCase().includes(query) ||
        a.city.toLowerCase().includes(query)
      );
    });

    dom.airportSelect.innerHTML = "";
    for (const airport of filtered) {
      const opt = document.createElement("option");
      opt.value = airport.iata;
      opt.textContent = `${airport.iata} — ${airport.name} (${airport.city})`;
      if (airport.iata === state.selectedAirport) {
        opt.selected = true;
      }
      dom.airportSelect.appendChild(opt);
    }

    if (!dom.airportSelect.value && filtered.length > 0) {
      dom.airportSelect.options[0].selected = true;
      state.selectedAirport = filtered[0].iata;
      fetchFilterOptions();
    }
    updateSelectedAirportBadge();
  }

  function updateSelectedAirportBadge() {
    const found = state.airports.find((a) => a.iata === (dom.airportSelect.value || state.selectedAirport));
    dom.selectedBadge.textContent = found
      ? `Aeropuerto seleccionado: ${found.name} (${found.iata} / ${found.icao || "-"})`
      : "";
  }

  async function fetchAirports() {
    try {
      const resp = await fetch("/api/airports");
      const data = await resp.json();
      state.airports = data.airports || [];
      renderAirportOptions(dom.airportSearch.value);
      fetchFilterOptions();
    } catch (err) {
      dom.selectedBadge.textContent = "Error cargando la lista de aeropuertos de Aena.";
      console.error(err);
    }
  }

  function currentMadridClock() {
    return new Intl.DateTimeFormat("es-ES", {
      timeZone: "Europe/Madrid",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date());
  }

  function computePageSize() {
    const h = window.innerHeight;
    const available = Math.max(300, h - 145);
    return Math.max(8, Math.min(13, Math.floor(available / 54)));
  }

  function maxPagesForDir(dir) {
    return dir === "L" ? state.maxPagesL : state.maxPagesS;
  }

  function rebuildSlides() {
    state.pageSize = computePageSize();
    const built = [];

    for (const dir of state.directions) {
      const limitPages = maxPagesForDir(dir);
      const pool = (state.flightsByDir[dir] || []).slice(0, state.pageSize * limitPages);
      const totalDirPages = Math.min(limitPages, Math.max(1, Math.ceil(pool.length / state.pageSize)));
      for (let page = 0; page < totalDirPages; page += 1) {
        built.push({ dir, page, totalDirPages });
      }
    }

    state.slides = built.length > 0 ? built : [{ dir: state.directions[0] || "S", page: 0, totalDirPages: 1 }];
    if (state.slideIndex >= state.slides.length) {
      state.slideIndex = 0;
    }
  }

  function activeSlide() {
    return state.slides[state.slideIndex % state.slides.length] || { dir: "S", page: 0, totalDirPages: 1 };
  }

  function activeLangCode() {
    return state.languages[state.langIndex % state.languages.length] || "es";
  }

  function activeColumnsForDir(dir) {
    return dir === "L" ? state.columnsL : state.columnsS;
  }

  function formatObservation(flight, langCode) {
    const dict = I18N[langCode] || I18N.es;
    const code = (flight.status_code || "").toUpperCase();

    if (code === "CAN") return { text: dict.statuses.CAN, cls: "obs-cancelled" };
    if (code === "DES") return { text: dict.statuses.DES, cls: "obs-cancelled" };
    if (code === "EMB") return { text: dict.statuses.EMB, cls: "obs-boarding" };
    if (code === "ULL") return { text: dict.statuses.ULL, cls: "obs-lastcall" };
    if (code === "CER") return { text: dict.statuses.CER, cls: "obs-closed" };
    if (code === "BOR") return { text: dict.statuses.BOR, cls: "obs-closed" };

    if (flight.is_delayed && flight.estimated_time) {
      return { text: `${dict.delayedPrefix} ${flight.estimated_time}`, cls: "obs-lastcall" };
    }

    const translated = dict.statuses[code];
    if (translated) {
      return {
        text: translated,
        cls: code === "BTR" ? "obs-info" : "obs-default",
      };
    }
    return { text: "", cls: "obs-default" };
  }

  function renderPlaneSvg(dir) {
    if (dir === "S") {
      return `<svg viewBox="0 0 24 24" fill="#08090c" aria-hidden="true"><path d="M2.5 19h19v2h-19v-2zm19.57-9.36c-.21-.8-1.04-1.28-1.84-1.06L14.92 10l-6.9-6.43-1.93.51 4.14 7.17-4.97 1.33-1.97-1.54-1.45.39 2.59 4.49L21 11.49c.81-.23 1.28-1.05 1.07-1.85z"/></svg>`;
    }
    return `<svg viewBox="0 0 24 24" fill="#08090c" aria-hidden="true"><path d="M2.5 19h19v2h-19v-2zm7.18-5.73l4.35 1.16 5.31 1.42c.8.21 1.62-.26 1.84-1.06.21-.8-.26-1.62-1.06-1.84l-5.31-1.42-2.76-9.02L10.12 2v8.28L5.15 8.95l-.93-2.32-1.45-.39v5.17l1.6.43 5.31 1.43z"/></svg>`;
  }

  function renderBoardHeader(slide, langCode) {
    const isDeparture = slide.dir === "S";
    const titlesHtml = state.languages
      .map((code) => {
        const dict = I18N[code];
        const label = isDeparture ? dict.titleS : dict.titleL;
        const activeCls = code === langCode ? " active" : "";
        return `<span class="hdr-lang-title${activeCls}">${escapeHtml(label)}</span>`;
      })
      .join("");

    const clock = currentMadridClock();
    const dirTag = isDeparture ? "S" : "L";
    dom.boardHeader.innerHTML = `
      <div class="hdr-left">
        <div class="plane-badge">${renderPlaneSvg(slide.dir)}</div>
        <div class="hdr-titles">${titlesHtml}</div>
      </div>
      <div class="hdr-meta">
        <span class="hdr-clock" id="live-clock">${clock}</span>
        <span class="hdr-airport-page">${escapeHtml(state.selectedAirport)} · ${dirTag} ${slide.page + 1}/${slide.totalDirPages}</span>
      </div>
    `;
  }

  function renderColumns(cols, dir, langCode, gridTemplate) {
    const dict = I18N[langCode] || I18N.es;
    const labelsMap = dir === "L" ? dict.colsL : dict.colsS;
    dom.boardColumns.style.gridTemplateColumns = gridTemplate;
    dom.boardColumns.innerHTML = cols
      .map((colKey) => {
        const centerCls = COLUMN_META[colKey]?.center ? "col-h-center" : "";
        return `<div class="${centerCls}">${escapeHtml(labelsMap[colKey] || colKey)}</div>`;
      })
      .join("");
  }

  function pickDisplayedCodeshare(flight) {
    if (!flight.codeshares || flight.codeshares.length === 0) return "";
    return flight.codeshares[state.codeshareStep % flight.codeshares.length] || "";
  }

  function renderCell(colKey, flight, dir, langCode) {
    switch (colKey) {
      case "time":
        return `<div class="col-time">${escapeHtml(flight.scheduled_time || "--:--")}</div>`;
      case "city":
        return `<div class="col-city">${escapeHtml(flight.remote_city || flight.remote_iata || "-")}</div>`;
      case "flight": {
        const badgeHtml = flight.logo_url
          ? `<span class="airline-badge"><img src="${escapeHtml(flight.logo_url)}" alt="${escapeHtml(flight.airline_name || flight.airline_iata || "")}" loading="lazy"></span>`
          : `<span class="airline-badge"><span class="airline-fallback">${escapeHtml(flight.airline_iata || flight.airline_icao || "AENA")}</span></span>`;
        return `<div class="col-flight">${badgeHtml}<span class="flight-code">${escapeHtml(flight.flight_code)}</span></div>`;
      }
      case "codeshare":
        return `<div class="col-codeshare">${escapeHtml(pickDisplayedCodeshare(flight))}</div>`;
      case "est":
        return `<div class="col-est">${escapeHtml(flight.estimated_time || "")}</div>`;
      case "terminal":
        return `<div class="col-terminal">${escapeHtml(flight.terminal || "")}</div>`;
      case "gate":
        return `<div class="col-gate">${escapeHtml(flight.gate || "")}</div>`;
      case "checkin":
        return `<div class="col-checkin">${escapeHtml(flight.checkin_desks || "")}</div>`;
      case "hall":
        return `<div class="col-hall">${escapeHtml(flight.baggage_hall || "")}</div>`;
      case "belt":
        return `<div class="col-gate">${escapeHtml(flight.baggage_belt || "")}</div>`;
      case "obs": {
        const obs = formatObservation(flight, langCode);
        return `<div class="col-obs ${obs.cls}">${escapeHtml(obs.text)}</div>`;
      }
      default:
        return `<div></div>`;
    }
  }

  function renderFlightRow(flight, cols, dir, langCode, gridTemplate) {
    const cellsHtml = cols.map((colKey) => renderCell(colKey, flight, dir, langCode)).join("");
    return `<div class="flight-row" style="grid-template-columns: ${gridTemplate}">${cellsHtml}</div>`;
  }

  function renderBoard() {
    rebuildSlides();
    const slide = activeSlide();
    const langCode = activeLangCode();
    const dict = I18N[langCode] || I18N.es;
    const cols = activeColumnsForDir(slide.dir);
    const gridTemplate = cols.map((c) => COLUMN_META[c]?.fr || "1fr").join(" ");

    renderBoardHeader(slide, langCode);
    renderColumns(cols, slide.dir, langCode, gridTemplate);

    dom.ctrlPageInfo.textContent = `${slide.dir} ${slide.page + 1}/${slide.totalDirPages}`;
    dom.ctrlLangInfo.textContent = dict.code;
    dom.boardRows.style.setProperty("--page-size", String(state.pageSize));

    const pool = (state.flightsByDir[slide.dir] || []).slice(0, state.pageSize * maxPagesForDir(slide.dir));
    if (pool.length === 0) {
      dom.boardRows.innerHTML = `<div class="empty-board-msg">${escapeHtml(dict.empty)} ${escapeHtml(state.selectedAirport)}</div>`;
      return;
    }

    const start = slide.page * state.pageSize;
    const slice = pool.slice(start, start + state.pageSize);
    dom.boardRows.innerHTML = slice
      .map((flight) => renderFlightRow(flight, cols, slide.dir, langCode, gridTemplate))
      .join("");
  }

  function updateVisibleCodesharesOnly() {
    const slide = activeSlide();
    const pool = (state.flightsByDir[slide.dir] || []).slice(0, state.pageSize * maxPagesForDir(slide.dir));
    const start = slide.page * state.pageSize;
    const slice = pool.slice(start, start + state.pageSize);
    const cells = dom.boardRows.querySelectorAll(".col-codeshare");
    cells.forEach((cell, idx) => {
      const flight = slice[idx];
      if (flight) {
        cell.textContent = pickDisplayedCodeshare(flight);
      }
    });
  }

  async function refreshFlights() {
    try {
      const requests = state.directions.map(async (dir) => {
        const params = new URLSearchParams({
          airport: state.selectedAirport,
          type: dir,
          days: state.days,
          group_codeshares: "true",
        });
        const f = state.filtersByDir[dir] || {};
        if (dir === "S") {
          if (f.gate?.length) params.set("gate", f.gate.join(","));
          if (f.checkin?.length) params.set("checkin", f.checkin.join(","));
        } else {
          if (f.belt?.length) params.set("belt", f.belt.join(","));
          if (f.hall?.length) params.set("hall", f.hall.join(","));
        }
        if (f.terminal?.length) params.set("terminal", f.terminal.join(","));
        if (f.timeFrom) params.set("time_from", f.timeFrom);
        if (f.timeTo) params.set("time_to", f.timeTo);
        if (f.airline?.length) params.set("airline", f.airline.join(","));
        if (f.destination?.length) params.set("destination", f.destination.join(","));
        const resp = await fetch(`/api/flights?${params.toString()}`);
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const data = await resp.json();
        return [dir, data.flights || []];
      });

      const entries = await Promise.all(requests);
      for (const [dir, list] of entries) {
        state.flightsByDir[dir] = list;
      }
      state.countdown = state.refreshSeconds;
      renderBoard();
    } catch (err) {
      console.error("Error refrescando vuelos:", err);
    }
  }

  function advanceLanguageOrSlide() {
    rebuildSlides();
    if (state.langIndex + 1 < state.languages.length) {
      state.langIndex += 1;
    } else {
      state.langIndex = 0;
      state.slideIndex = (state.slideIndex + 1) % state.slides.length;
    }
    renderBoard();
  }

  function startTimers() {
    stopTimers();
    state.countdown = state.refreshSeconds;
    dom.ctrlCountdown.textContent = `${state.countdown}s`;

    state.refreshTimer = setInterval(() => {
      state.countdown -= 1;
      if (state.countdown <= 0) {
        state.countdown = state.refreshSeconds;
        refreshFlights();
      }
      dom.ctrlCountdown.textContent = `${state.countdown}s`;
    }, 1000);

    state.rotateTimer = setInterval(() => {
      if (!state.paused) {
        advanceLanguageOrSlide();
      }
    }, state.langRotateSeconds * 1000);

    state.codeshareTimer = setInterval(() => {
      if (!state.paused) {
        state.codeshareStep += 1;
        updateVisibleCodesharesOnly();
      }
    }, CODESHARE_ROTATE_MS);

    state.clockTimer = setInterval(() => {
      const el = document.getElementById("live-clock");
      if (el) el.textContent = currentMadridClock();
    }, 5000);
  }

  function stopTimers() {
    clearInterval(state.refreshTimer);
    clearInterval(state.rotateTimer);
    clearInterval(state.codeshareTimer);
    clearInterval(state.clockTimer);
    state.refreshTimer = null;
    state.rotateTimer = null;
    state.codeshareTimer = null;
    state.clockTimer = null;
  }

  function showControlsTemporarily() {
    if (!state.isBoardActive) return;
    dom.boardScreen.classList.add("controls-visible");
    dom.body.classList.remove("cursor-hidden");
    clearTimeout(state.hideCursorTimer);
    state.hideCursorTimer = setTimeout(() => {
      dom.boardScreen.classList.remove("controls-visible");
      dom.body.classList.add("cursor-hidden");
    }, 2600);
  }

  async function enterBoard({ fullscreen = false } = {}) {
    readFormIntoState();
    state.flightsByDir = { S: [], L: [] };
    state.slideIndex = 0;
    state.langIndex = 0;
    state.codeshareStep = 0;
    state.paused = false;
    state.isBoardActive = true;
    dom.btnTogglePause.textContent = "⏸";

    dom.setupScreen.classList.add("hidden");
    dom.boardScreen.classList.remove("hidden");
    dom.body.classList.remove("mode-setup");
    dom.body.classList.add("mode-board");

    renderBoard();
    await refreshFlights();
    startTimers();
    showControlsTemporarily();

    if (fullscreen && document.documentElement.requestFullscreen && !document.fullscreenElement) {
      try {
        await document.documentElement.requestFullscreen();
      } catch {
        // Ignore if browser blocks fullscreen without direct gesture
      }
    }
  }

  async function exitToMenu() {
    state.isBoardActive = false;
    stopTimers();
    clearTimeout(state.hideCursorTimer);

    if (document.fullscreenElement && document.exitFullscreen) {
      try {
        await document.exitFullscreen();
      } catch {
        // Ignore
      }
    }

    dom.boardScreen.classList.add("hidden");
    dom.setupScreen.classList.remove("hidden");
    dom.body.classList.remove("mode-board", "cursor-hidden");
    dom.body.classList.add("mode-setup");
  }

  async function toggleFullscreen() {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen?.();
    } else {
      await document.exitFullscreen?.();
    }
  }

  function enforceAtLeastOneChecked(groupCheckboxes, onAfter) {
    for (const cb of groupCheckboxes) {
      cb.addEventListener("change", () => {
        if (!groupCheckboxes.some((item) => item.checked)) {
          cb.checked = true;
        }
        onAfter?.();
      });
    }
  }

  enforceAtLeastOneChecked(dom.dirCheckboxes, () => {
    updateColumnPanelsVisibility();
    fetchFilterOptions();
  });
  for (const radio of dom.dayRadios) {
    radio.addEventListener("change", fetchFilterOptions);
  }
  enforceAtLeastOneChecked(dom.colsSCheckboxes);
  enforceAtLeastOneChecked(dom.colsLCheckboxes);

  for (const cb of dom.langCheckboxes) {
    cb.addEventListener("change", () => {
      if (cb.checked) {
        if (!state.languages.includes(cb.value)) {
          state.languages = [...state.languages, cb.value];
        }
      } else {
        const remaining = state.languages.filter((lang) => lang !== cb.value);
        if (remaining.length === 0) {
          cb.checked = true;
        } else {
          state.languages = remaining;
        }
      }
      updateLangHint();
    });
  }

  dom.airportSearch.addEventListener("input", () => {
    renderAirportOptions(dom.airportSearch.value);
  });

  if (dom.langRotateInput) {
    dom.langRotateInput.addEventListener("input", () => {
      updateLangHint();
    });
    dom.langRotateInput.addEventListener("change", () => {
      state.langRotateSeconds = clampLangRotateSeconds(dom.langRotateInput.value);
      dom.langRotateInput.value = String(state.langRotateSeconds);
      updateLangHint();
    });
  }

  dom.airportSelect.addEventListener("change", () => {
    state.selectedAirport = dom.airportSelect.value;
    updateSelectedAirportBadge();
    fetchFilterOptions();
  });

  for (const container of dom.multiSelects) {
    const dir = container.dataset.dir || "S";
    const key = container.dataset.filter;
    const controlEl = container.querySelector(".ms-control");
    const searchEl = container.querySelector(".ms-search");
    const dropdownEl = container.querySelector(".ms-dropdown");

    controlEl.addEventListener("click", (ev) => {
      const removeBtn = ev.target.closest(".ms-tag-remove");
      if (removeBtn) {
        const val = removeBtn.dataset.value;
        state.filtersByDir[dir][key] = (state.filtersByDir[dir][key] || []).filter((v) => v !== val);
        renderMultiSelect(container);
        saveSettings();
        return;
      }
      closeAllMultiSelectDropdowns(container);
      dropdownEl.classList.remove("hidden");
      searchEl.focus();
    });

    searchEl.addEventListener("focus", () => {
      closeAllMultiSelectDropdowns(container);
      dropdownEl.classList.remove("hidden");
    });

    searchEl.addEventListener("input", () => {
      dropdownEl.classList.remove("hidden");
      renderMultiSelect(container);
    });

    searchEl.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter") {
        ev.preventDefault();
      } else if (ev.key === "Escape") {
        dropdownEl.classList.add("hidden");
        searchEl.blur();
      }
    });

    dropdownEl.addEventListener("click", (ev) => {
      const optBtn = ev.target.closest(".ms-option");
      if (!optBtn) return;
      const val = optBtn.dataset.value;
      const current = state.filtersByDir[dir][key] || [];
      if (current.includes(val)) {
        state.filtersByDir[dir][key] = current.filter((v) => v !== val);
      } else {
        state.filtersByDir[dir][key] = [...current, val];
      }
      searchEl.value = "";
      renderMultiSelect(container);
      saveSettings();
      searchEl.focus();
    });
  }

  document.addEventListener("click", (ev) => {
    if (!ev.target.closest(".multi-select")) {
      closeAllMultiSelectDropdowns();
    }
  });

  if (dom.btnClearFilters) {
    dom.btnClearFilters.addEventListener("click", () => {
      state.filtersByDir = {
        S: emptyDirFilters("S"),
        L: emptyDirFilters("L"),
      };
      for (const container of dom.multiSelects) {
        container.querySelector(".ms-search").value = "";
      }
      syncFormWithState();
      saveSettings();
    });
  }

  dom.btnLaunch.addEventListener("click", () => enterBoard({ fullscreen: false }));
  dom.btnLaunchFs.addEventListener("click", () => enterBoard({ fullscreen: true }));
  dom.btnBackMenu.addEventListener("click", exitToMenu);
  dom.btnFullscreen.addEventListener("click", toggleFullscreen);

  dom.btnPrevPage.addEventListener("click", () => {
    rebuildSlides();
    state.slideIndex = (state.slideIndex - 1 + state.slides.length) % state.slides.length;
    state.langIndex = 0;
    renderBoard();
  });

  dom.btnNextPage.addEventListener("click", () => {
    rebuildSlides();
    state.slideIndex = (state.slideIndex + 1) % state.slides.length;
    state.langIndex = 0;
    renderBoard();
  });

  dom.btnTogglePause.addEventListener("click", () => {
    state.paused = !state.paused;
    dom.btnTogglePause.textContent = state.paused ? "▶" : "⏸";
  });

  dom.btnRefreshNow.addEventListener("click", () => {
    refreshFlights();
  });

  window.addEventListener("mousemove", showControlsTemporarily);
  window.addEventListener("resize", () => {
    if (state.isBoardActive) renderBoard();
  });

  window.addEventListener("keydown", (ev) => {
    if (!state.isBoardActive) return;
    if (ev.key === "ArrowRight") {
      dom.btnNextPage.click();
    } else if (ev.key === "ArrowLeft") {
      dom.btnPrevPage.click();
    } else if (ev.key === " ") {
      ev.preventDefault();
      dom.btnTogglePause.click();
    } else if (ev.key.toLowerCase() === "f") {
      toggleFullscreen();
    } else if (ev.key.toLowerCase() === "m" || (ev.key === "Escape" && !document.fullscreenElement)) {
      exitToMenu();
    }
  });

  loadSettings();
  fetchAirports();
})();
