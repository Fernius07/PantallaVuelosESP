(() => {
  "use strict";

  const STORAGE_KEY = "aena_fids_settings_v2";
  const LANG_ROTATE_SECONDS = 10;
  const CODESHARE_ROTATE_MS = 3500;
  const MAX_PAGES = 2;

  const I18N = {
    es: {
      code: "ES",
      titleS: "Salidas",
      titleL: "Llegadas",
      colsS: ["Hora", "Destino", "Vuelo", "Compartido", "H.Emb.", "Puerta", "Observaciones"],
      colsL: ["Hora", "Origen", "Vuelo", "Compartido", "Est.", "Cinta", "Observaciones"],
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
      colsS: ["Time", "Destination", "Flight", "Codeshare", "Board.", "Gate", "Remarks"],
      colsL: ["Time", "Origin", "Flight", "Codeshare", "Est.", "Belt", "Remarks"],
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
      colsS: ["Hora", "Destinació", "Vol", "Compartit", "H.Emb.", "Porta", "Observacions"],
      colsL: ["Hora", "Origen", "Vol", "Compartit", "Est.", "Cinta", "Observacions"],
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
      colsS: ["Ordua", "Helmuga", "Hegaldia", "Partekatua", "Ontz.O.", "Atea", "Oharrak"],
      colsL: ["Ordua", "Jatorria", "Hegaldia", "Partekatua", "Aurr.", "Zinta", "Oharrak"],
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
      colsS: ["Hora", "Destino", "Voo", "Compartido", "H.Emb.", "Porta", "Observacións"],
      colsL: ["Hora", "Orixe", "Voo", "Compartido", "Est.", "Cinta", "Observacións"],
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

  const state = {
    airports: [],
    selectedAirport: "BIO",
    direction: "S",
    languages: ["es", "en"],
    refreshSeconds: 20,
    flights: [],
    airportInfo: null,
    page: 0,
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
    langCheckboxes: [...document.querySelectorAll('input[name="languages"]')],
    langHint: document.getElementById("lang-hint"),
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
      if (saved.direction === "S" || saved.direction === "L") state.direction = saved.direction;
      if (Array.isArray(saved.languages)) {
        const clean = saved.languages.filter((l) => VALID_LANGS.includes(l));
        if (clean.length > 0) state.languages = clean;
      }
      if ([15, 20, 30].includes(Number(saved.refreshSeconds))) {
        state.refreshSeconds = Number(saved.refreshSeconds);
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
        direction: state.direction,
        languages: state.languages,
        refreshSeconds: state.refreshSeconds,
      })
    );
  }

  function syncFormWithState() {
    const dirRadio = document.querySelector(`input[name="direction"][value="${state.direction}"]`);
    if (dirRadio) dirRadio.checked = true;

    const refRadio = document.querySelector(`input[name="refresh"][value="${state.refreshSeconds}"]`);
    if (refRadio) refRadio.checked = true;

    for (const cb of dom.langCheckboxes) {
      cb.checked = state.languages.includes(cb.value);
    }
    updateLangHint();
  }

  function updateLangHint() {
    const selected = dom.langCheckboxes.filter((cb) => cb.checked).map((cb) => I18N[cb.value].code);
    dom.langHint.textContent = `Orden de rotación en cada pantalla: ${selected.join(" → ")} (${LANG_ROTATE_SECONDS}s por idioma, máx. 2 pantallas)`;
  }

  function readFormIntoState() {
    if (dom.airportSelect.value) {
      state.selectedAirport = dom.airportSelect.value;
    }
    const dirEl = document.querySelector('input[name="direction"]:checked');
    const refEl = document.querySelector('input[name="refresh"]:checked');
    const langs = dom.langCheckboxes.filter((cb) => cb.checked).map((cb) => cb.value);

    state.direction = dirEl ? dirEl.value : "S";
    state.refreshSeconds = refEl ? Number(refEl.value) : 20;
    state.languages = langs.length > 0 ? langs : ["es"];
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

  function activeLangCode() {
    return state.languages[state.langIndex % state.languages.length] || "es";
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

  function renderPlaneSvg() {
    if (state.direction === "S") {
      return `<svg viewBox="0 0 24 24" fill="#08090c" aria-hidden="true"><path d="M2.5 19h19v2h-19v-2zm19.57-9.36c-.21-.8-1.04-1.28-1.84-1.06L14.92 10l-6.9-6.43-1.93.51 4.14 7.17-4.97 1.33-1.97-1.54-1.45.39 2.59 4.49L21 11.49c.81-.23 1.28-1.05 1.07-1.85z"/></svg>`;
    }
    return `<svg viewBox="0 0 24 24" fill="#08090c" aria-hidden="true"><path d="M2.5 19h19v2h-19v-2zm7.18-5.73l4.35 1.16 5.31 1.42c.8.21 1.62-.26 1.84-1.06.21-.8-.26-1.62-1.06-1.84l-5.31-1.42-2.76-9.02L10.12 2v8.28L5.15 8.95l-.93-2.32-1.45-.39v5.17l1.6.43 5.31 1.43z"/></svg>`;
  }

  function renderBoardHeader(totalPages, langCode) {
    const isDeparture = state.direction === "S";
    const titlesHtml = state.languages
      .map((code) => {
        const dict = I18N[code];
        const label = isDeparture ? dict.titleS : dict.titleL;
        const activeCls = code === langCode ? " active" : "";
        return `<span class="hdr-lang-title${activeCls}">${escapeHtml(label)}</span>`;
      })
      .join("");

    const clock = currentMadridClock();
    dom.boardHeader.innerHTML = `
      <div class="hdr-left">
        <div class="plane-badge">${renderPlaneSvg()}</div>
        <div class="hdr-titles">${titlesHtml}</div>
      </div>
      <div class="hdr-meta">
        <span class="hdr-clock" id="live-clock">${clock}</span>
        <span class="hdr-airport-page">${escapeHtml(state.selectedAirport)} · ${state.page + 1}/${totalPages}</span>
      </div>
    `;
  }

  function renderColumns(langCode) {
    const dict = I18N[langCode] || I18N.es;
    const cols = state.direction === "S" ? dict.colsS : dict.colsL;
    dom.boardColumns.innerHTML = cols
      .map((label, idx) => {
        const centerCls = idx === 4 || idx === 5 ? "col-h-center" : "";
        return `<div class="${centerCls}">${escapeHtml(label)}</div>`;
      })
      .join("");
  }

  function pickDisplayedCodeshare(flight) {
    if (!flight.codeshares || flight.codeshares.length === 0) return "";
    return flight.codeshares[state.codeshareStep % flight.codeshares.length] || "";
  }

  function renderFlightRow(flight, langCode) {
    const isDeparture = state.direction === "S";
    const city = flight.remote_city || flight.remote_iata || "-";
    const obs = formatObservation(flight, langCode);
    const gateOrBelt = isDeparture ? (flight.gate || "") : (flight.baggage_belt || "");
    const codeshare = pickDisplayedCodeshare(flight);
    const estDisplay = flight.estimated_time || "";

    const badgeHtml = flight.logo_url
      ? `<span class="airline-badge"><img src="${escapeHtml(flight.logo_url)}" alt="${escapeHtml(flight.airline_name || flight.airline_iata || "")}" loading="lazy"></span>`
      : `<span class="airline-badge"><span class="airline-fallback">${escapeHtml(flight.airline_iata || flight.airline_icao || "AENA")}</span></span>`;

    return `
      <div class="flight-row">
        <div class="col-time">${escapeHtml(flight.scheduled_time || "--:--")}</div>
        <div class="col-city">${escapeHtml(city)}</div>
        <div class="col-flight">
          ${badgeHtml}
          <span class="flight-code">${escapeHtml(flight.flight_code)}</span>
        </div>
        <div class="col-codeshare">${escapeHtml(codeshare)}</div>
        <div class="col-est">${escapeHtml(estDisplay)}</div>
        <div class="col-gate">${escapeHtml(gateOrBelt)}</div>
        <div class="col-obs ${obs.cls}">${escapeHtml(obs.text)}</div>
      </div>
    `;
  }

  function renderBoard() {
    state.pageSize = computePageSize();
    const maxVisibleFlights = state.pageSize * MAX_PAGES;
    const visiblePool = state.flights.slice(0, maxVisibleFlights);
    const totalPages = Math.min(MAX_PAGES, Math.max(1, Math.ceil(visiblePool.length / state.pageSize)));
    if (state.page >= totalPages) {
      state.page = 0;
    }

    const langCode = activeLangCode();
    const dict = I18N[langCode] || I18N.es;

    renderBoardHeader(totalPages, langCode);
    renderColumns(langCode);

    dom.ctrlPageInfo.textContent = `${state.page + 1}/${totalPages}`;
    dom.ctrlLangInfo.textContent = dict.code;

    if (visiblePool.length === 0) {
      dom.boardRows.innerHTML = `<div class="empty-board-msg">${escapeHtml(dict.empty)} ${escapeHtml(state.selectedAirport)}</div>`;
      return;
    }

    const start = state.page * state.pageSize;
    const slice = visiblePool.slice(start, start + state.pageSize);
    dom.boardRows.innerHTML = slice.map((flight) => renderFlightRow(flight, langCode)).join("");
  }

  function updateVisibleCodesharesOnly() {
    const start = state.page * state.pageSize;
    const slice = state.flights.slice(start, start + state.pageSize);
    const cells = dom.boardRows.querySelectorAll(".col-codeshare");
    cells.forEach((cell, idx) => {
      const flight = slice[idx];
      if (flight) {
        cell.textContent = pickDisplayedCodeshare(flight);
      }
    });
  }

  async function refreshFlights() {
    const params = new URLSearchParams({
      airport: state.selectedAirport,
      type: state.direction,
      group_codeshares: "true",
    });

    try {
      const resp = await fetch(`/api/flights?${params.toString()}`);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      state.flights = data.flights || [];
      state.airportInfo = data.airport || null;
      state.countdown = state.refreshSeconds;
      renderBoard();
    } catch (err) {
      console.error("Error refrescando vuelos:", err);
    }
  }

  function advanceLanguageOrPage() {
    const maxVisibleFlights = state.pageSize * MAX_PAGES;
    const visibleCount = Math.min(state.flights.length, maxVisibleFlights);
    const totalPages = Math.min(MAX_PAGES, Math.max(1, Math.ceil(visibleCount / state.pageSize)));

    if (state.langIndex + 1 < state.languages.length) {
      state.langIndex += 1;
    } else {
      state.langIndex = 0;
      state.page = (state.page + 1) % totalPages;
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
        advanceLanguageOrPage();
      }
    }, LANG_ROTATE_SECONDS * 1000);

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
    state.page = 0;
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

  for (const cb of dom.langCheckboxes) {
    cb.addEventListener("change", () => {
      const checked = dom.langCheckboxes.filter((item) => item.checked);
      if (checked.length === 0) {
        cb.checked = true;
      }
      updateLangHint();
    });
  }

  dom.airportSearch.addEventListener("input", () => {
    renderAirportOptions(dom.airportSearch.value);
  });

  dom.airportSelect.addEventListener("change", () => {
    state.selectedAirport = dom.airportSelect.value;
    updateSelectedAirportBadge();
  });

  dom.btnLaunch.addEventListener("click", () => enterBoard({ fullscreen: false }));
  dom.btnLaunchFs.addEventListener("click", () => enterBoard({ fullscreen: true }));
  dom.btnBackMenu.addEventListener("click", exitToMenu);
  dom.btnFullscreen.addEventListener("click", toggleFullscreen);

  dom.btnPrevPage.addEventListener("click", () => {
    const totalPages = Math.min(MAX_PAGES, Math.max(1, Math.ceil(state.flights.length / state.pageSize)));
    state.page = (state.page - 1 + totalPages) % totalPages;
    state.langIndex = 0;
    renderBoard();
  });

  dom.btnNextPage.addEventListener("click", () => {
    const totalPages = Math.min(MAX_PAGES, Math.max(1, Math.ceil(state.flights.length / state.pageSize)));
    state.page = (state.page + 1) % totalPages;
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
