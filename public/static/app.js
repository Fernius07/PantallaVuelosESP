(() => {
  "use strict";

  const STORAGE_KEY = "aena_fids_settings_v1";
  const PAGE_ROTATE_SECONDS = 12;

  const state = {
    airports: [],
    selectedAirport: "MAD",
    direction: "S",
    theme: "classic",
    refreshSeconds: 20,
    groupCodeshares: false,
    flights: [],
    airportInfo: null,
    updatedAt: null,
    page: 0,
    pageSize: 12,
    paused: false,
    countdown: 20,
    refreshTimer: null,
    pageTimer: null,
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
    groupCodeshares: document.getElementById("group-codeshares"),
    btnLaunch: document.getElementById("btn-launch"),
    btnLaunchFs: document.getElementById("btn-launch-fullscreen"),
    floatingControls: document.getElementById("floating-controls"),
    btnBackMenu: document.getElementById("btn-back-menu"),
    btnPrevPage: document.getElementById("btn-prev-page"),
    btnNextPage: document.getElementById("btn-next-page"),
    btnTogglePause: document.getElementById("btn-toggle-pause"),
    btnRefreshNow: document.getElementById("btn-refresh-now"),
    btnFullscreen: document.getElementById("btn-fullscreen"),
    ctrlPageInfo: document.getElementById("ctrl-page-info"),
    ctrlCountdown: document.getElementById("ctrl-countdown"),
    boardHeader: document.getElementById("board-header"),
    boardColumns: document.getElementById("board-columns"),
    boardRows: document.getElementById("board-rows"),
    boardFooter: document.getElementById("board-footer"),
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
      if (["classic", "t4s", "t4blue"].includes(saved.theme)) state.theme = saved.theme;
      if ([15, 20, 30].includes(Number(saved.refreshSeconds))) {
        state.refreshSeconds = Number(saved.refreshSeconds);
      }
      if (typeof saved.groupCodeshares === "boolean") {
        state.groupCodeshares = saved.groupCodeshares;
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
        theme: state.theme,
        refreshSeconds: state.refreshSeconds,
        groupCodeshares: state.groupCodeshares,
      })
    );
  }

  function syncFormWithState() {
    const dirRadio = document.querySelector(`input[name="direction"][value="${state.direction}"]`);
    if (dirRadio) dirRadio.checked = true;

    const themeRadio = document.querySelector(`input[name="theme"][value="${state.theme}"]`);
    if (themeRadio) themeRadio.checked = true;

    const refRadio = document.querySelector(`input[name="refresh"][value="${state.refreshSeconds}"]`);
    if (refRadio) refRadio.checked = true;

    dom.groupCodeshares.checked = state.groupCodeshares;
  }

  function readFormIntoState() {
    if (dom.airportSelect.value) {
      state.selectedAirport = dom.airportSelect.value;
    }
    const dirEl = document.querySelector('input[name="direction"]:checked');
    const themeEl = document.querySelector('input[name="theme"]:checked');
    const refEl = document.querySelector('input[name="refresh"]:checked');
    state.direction = dirEl ? dirEl.value : "S";
    state.theme = themeEl ? themeEl.value : "classic";
    state.refreshSeconds = refEl ? Number(refEl.value) : 20;
    state.groupCodeshares = dom.groupCodeshares.checked;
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
    if (found) {
      dom.selectedBadge.textContent = `Aeropuerto seleccionado: ${found.name} (${found.iata} / ${found.icao || "-"})`;
    } else {
      dom.selectedBadge.textContent = "";
    }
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
    const minRowHeight = state.groupCodeshares || state.theme !== "classic" ? 64 : 52;
    const available = Math.max(320, h - 170);
    return Math.max(6, Math.min(16, Math.floor(available / minRowHeight)));
  }

  function formatObservation(flight) {
    const code = (flight.status_code || "").toUpperCase();
    const label = (flight.status_label || "").trim();
    const isClassic = state.theme === "classic";
    const isT4s = state.theme === "t4s";

    if (code === "CAN") {
      return { text: isClassic ? "CANCELADO" : "Cancelado", cls: "obs-cancelled" };
    }
    if (code === "DES") {
      return { text: isClassic ? "DESVIADO" : "Desviado", cls: "obs-cancelled" };
    }
    if (code === "EMB") {
      return { text: isClassic ? "EMBARQUE" : "Embarcando", cls: "obs-boarding" };
    }
    if (code === "ULL") {
      return { text: isClassic ? "UL.LLAMADA" : "Última llamada", cls: "obs-estimated" };
    }
    if (code === "CER") {
      return { text: isClassic ? "EMB CERRAD" : "Cerrado", cls: "obs-closed" };
    }
    if (code === "BOR") {
      return { text: isClassic ? "FINALIZADO" : "Finalizado", cls: "obs-closed" };
    }
    if (code === "FLY" || code === "FNL" || code === "LND" || code === "IBK" || code === "OPE" || code === "OPF") {
      return { text: isClassic ? label.toUpperCase() : label, cls: "obs-default" };
    }
    if (flight.is_delayed && flight.estimated_time) {
      if (isT4s) {
        return { text: `Nueva hora: ${flight.estimated_time}`, cls: "obs-estimated" };
      }
      return {
        text: isClassic ? `ESTIMA. ${flight.estimated_time}` : `Estimado ${flight.estimated_time}`,
        cls: "obs-estimated",
      };
    }
    if (code === "BTR") {
      return { text: isClassic ? "IR A PTA" : "Diríjase a su puerta", cls: "obs-boarding" };
    }
    if (code === "NPT" || code === "NPR") {
      return { text: isClassic ? "NUEVA PTA" : label, cls: "obs-estimated" };
    }
    if (!label || code === "SCH" || code === "INI") {
      return { text: "", cls: "obs-default" };
    }
    return { text: isClassic ? label.toUpperCase() : label, cls: "obs-default" };
  }

  function renderBoardHeader(totalPages) {
    const isDeparture = state.direction === "S";
    const titleEs = isDeparture ? "Salidas" : "Llegadas";
    const titleEn = isDeparture ? "Departures" : "Arrivals";
    const airportName = state.airportInfo?.name || state.selectedAirport;
    const clock = currentMadridClock();
    const pageLabel = `Pág. ${state.page + 1}/${totalPages}`;

    if (state.theme === "classic") {
      dom.boardHeader.innerHTML = `
        <div class="hdr-left">
          <svg class="hdr-logo" viewBox="0 0 60 44" aria-hidden="true">
            <polygon points="4,40 34,4 54,4 24,40" fill="#9ee82d"/>
            <polygon points="30,40 44,20 56,40" fill="#6ab81d"/>
          </svg>
          <div class="hdr-airport-stack">
            <span class="hdr-aena-label">aena · ${escapeHtml(state.selectedAirport)}</span>
            <span class="hdr-airport-name">Aeropuerto de ${escapeHtml(airportName)}</span>
          </div>
        </div>
        <div class="hdr-title">${escapeHtml(titleEs.toUpperCase())}</div>
        <div class="hdr-right">
          <span class="hdr-page">${pageLabel}</span>
          <span class="hdr-clock" id="live-clock">${clock}</span>
        </div>
      `;
      return;
    }

    const letterBadge = state.theme === "t4s"
      ? `<span class="t4-letter-pill">${state.direction}</span>`
      : "";
    const iconChar = isDeparture ? "↗" : "↘";
    dom.boardHeader.innerHTML = `
      <div class="t4-hdr-left">
        <div class="t4-plane-box">${iconChar}</div>
        <div class="t4-titles">
          <span class="t4-title-es">${titleEs}</span>
          <span class="t4-title-en">${titleEn}</span>
        </div>
      </div>
      <div class="t4-hdr-right">
        <span class="t4-airport-tag">${escapeHtml(airportName)} (${escapeHtml(state.selectedAirport)}) · ${pageLabel}</span>
        ${letterBadge}
        <span class="t4-clock" id="live-clock">${clock}</span>
      </div>
    `;
  }

  function renderColumns() {
    const isDeparture = state.direction === "S";
    const placeLabel = isDeparture ? "DESTINO" : "ORIGEN";
    const gateLabel = isDeparture ? "PTA" : "CINTA";

    if (state.theme === "classic") {
      dom.boardColumns.innerHTML = `
        <div>HORA</div>
        <div>VUELO</div>
        <div>${placeLabel}</div>
        <div>TERM</div>
        <div>${gateLabel}</div>
        <div>OBSERVACIONES</div>
      `;
      return;
    }

    const placeMixed = isDeparture ? "Destino" : "Origen";
    const gateMixed = isDeparture ? "Pta." : "Cinta";
    const extraLabel = state.theme === "t4blue" ? "Terminal" : "";
    if (state.theme === "t4blue") {
      dom.boardColumns.innerHTML = `
        <div>Hora</div>
        <div>${placeMixed}</div>
        <div>Vuelo</div>
        <div>${extraLabel}</div>
        <div>${isDeparture ? "Puerta / Mostrador" : "Cinta / Estado"}</div>
      `;
      return;
    }

    dom.boardColumns.innerHTML = `
      <div>Hora</div>
      <div>${placeMixed}</div>
      <div>Vuelo</div>
      <div>${gateMixed}</div>
      <div>Observaciones</div>
    `;
  }

  function renderFlightRow(flight) {
    const isDeparture = state.direction === "S";
    const city = flight.remote_city || flight.remote_iata || "-";
    const obs = formatObservation(flight);
    const gateOrBelt = isDeparture ? (flight.gate || "") : (flight.baggage_belt || "");
    const codeshareText = flight.codeshares && flight.codeshares.length
      ? `Compartido: ${flight.codeshares.slice(0, 3).join("  ")}`
      : "";

    if (state.theme === "classic") {
      const badgeHtml = flight.logo_url
        ? `<span class="airline-badge"><img src="${escapeHtml(flight.logo_url)}" alt="${escapeHtml(flight.airline_name || flight.airline_iata || "")}" loading="lazy"></span>`
        : `<span class="airline-badge"><span class="airline-fallback">${escapeHtml(flight.airline_iata || flight.airline_icao || "AENA")}</span></span>`;

      const cityHtml = codeshareText
        ? `<span>${escapeHtml(city)}</span><span class="city-subline">${escapeHtml(codeshareText)}</span>`
        : escapeHtml(city);

      return `
        <div class="flight-row">
          <div class="col-time">${escapeHtml(flight.scheduled_time || "--:--")}</div>
          <div class="col-flight">
            ${badgeHtml}
            <span class="flight-code">${escapeHtml(flight.flight_code)}</span>
          </div>
          <div class="col-city">${cityHtml}</div>
          <div class="col-term">${escapeHtml(flight.terminal || "-")}</div>
          <div class="col-gate">${escapeHtml(gateOrBelt || "-")}</div>
          <div class="col-obs ${obs.cls}">${escapeHtml(obs.text)}</div>
        </div>
      `;
    }

    if (state.theme === "t4s") {
      const pillHtml = gateOrBelt ? `<span class="gate-pill">${escapeHtml(gateOrBelt)}</span>` : "";
      return `
        <div class="flight-row">
          <div class="col-time">${escapeHtml(flight.scheduled_time || "--:--")}</div>
          <div class="col-city">
            <span class="city-main">${escapeHtml(city)}</span>
            ${codeshareText ? `<span class="city-subline">${escapeHtml(codeshareText)}</span>` : ""}
          </div>
          <div class="col-flight">${escapeHtml(flight.flight_code)}</div>
          <div class="col-gate">${pillHtml}</div>
          <div class="col-obs ${obs.cls}">${escapeHtml(obs.text)}</div>
        </div>
      `;
    }

    // t4blue
    const detailCol = isDeparture
      ? [gateOrBelt || (flight.checkin_desks ? `Most. ${flight.checkin_desks}` : ""), obs.text].filter(Boolean).join(" · ")
      : [gateOrBelt ? `Cinta ${gateOrBelt}` : "", obs.text].filter(Boolean).join(" · ");

    return `
      <div class="flight-row">
        <div class="col-time">${escapeHtml(flight.scheduled_time || "--:--")}</div>
        <div class="col-city">
          <span class="city-main">${escapeHtml(city)}</span>
          ${codeshareText ? `<span class="city-subline">${escapeHtml(codeshareText)}</span>` : ""}
        </div>
        <div class="col-flight">${escapeHtml(flight.flight_code)}</div>
        <div class="col-term">${escapeHtml(flight.terminal || "-")}</div>
        <div class="col-obs ${obs.cls}">${escapeHtml(detailCol)}</div>
      </div>
    `;
  }

  function renderBoardFooter(totalPages) {
    const updated = state.updatedAt
      ? new Date(state.updatedAt).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
      : "--:--:--";

    if (state.theme === "t4s") {
      const msg = state.direction === "S"
        ? "Preséntese al embarque a la hora indicada por su compañía aérea · No se emitirán mensajes por megafonía"
        : "Información oficial de llegadas Aena · Consulte su sala y cinta de recogida de equipajes";
      dom.boardFooter.innerHTML = `
        <span>${msg}</span>
        <span>Act. ${updated} · Pág. ${state.page + 1}/${totalPages}</span>
      `;
      return;
    }

    dom.boardFooter.innerHTML = `
      <span>Aena Infovuelos · ${escapeHtml(state.airportInfo?.name || state.selectedAirport)} (${escapeHtml(state.selectedAirport)})</span>
      <span>Actualizado ${updated} · Refresco cada ${state.refreshSeconds}s · Pág. ${state.page + 1}/${totalPages}</span>
    `;
  }

  function renderBoard() {
    state.pageSize = computePageSize();
    const totalFlights = state.flights.length;
    const totalPages = Math.max(1, Math.ceil(totalFlights / state.pageSize));
    if (state.page >= totalPages) {
      state.page = 0;
    }

    dom.boardScreen.classList.remove("theme-classic", "theme-t4s", "theme-t4blue");
    dom.boardScreen.classList.add(`theme-${state.theme}`);

    renderBoardHeader(totalPages);
    renderColumns();
    renderBoardFooter(totalPages);

    dom.ctrlPageInfo.textContent = `${state.page + 1}/${totalPages}`;

    if (totalFlights === 0) {
      dom.boardRows.innerHTML = `<div class="empty-board-msg">No hay vuelos próximos programados para ${escapeHtml(state.selectedAirport)}</div>`;
      return;
    }

    const start = state.page * state.pageSize;
    const slice = state.flights.slice(start, start + state.pageSize);
    dom.boardRows.innerHTML = slice.map(renderFlightRow).join("");
  }

  async function refreshFlights() {
    const params = new URLSearchParams({
      airport: state.selectedAirport,
      type: state.direction,
      group_codeshares: state.groupCodeshares ? "true" : "false",
    });

    try {
      const resp = await fetch(`/api/flights?${params.toString()}`);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      state.flights = data.flights || [];
      state.airportInfo = data.airport || null;
      state.updatedAt = data.updated_at || new Date().toISOString();
      state.countdown = state.refreshSeconds;
      renderBoard();
    } catch (err) {
      console.error("Error refrescando vuelos:", err);
    }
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

    state.pageTimer = setInterval(() => {
      if (state.paused) return;
      const totalPages = Math.max(1, Math.ceil(state.flights.length / state.pageSize));
      if (totalPages > 1) {
        state.page = (state.page + 1) % totalPages;
        renderBoard();
      }
    }, PAGE_ROTATE_SECONDS * 1000);

    state.clockTimer = setInterval(() => {
      const el = document.getElementById("live-clock");
      if (el) el.textContent = currentMadridClock();
    }, 5000);
  }

  function stopTimers() {
    clearInterval(state.refreshTimer);
    clearInterval(state.pageTimer);
    clearInterval(state.clockTimer);
    state.refreshTimer = null;
    state.pageTimer = null;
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
        // User or headless browser may block fullscreen without gesture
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

  // Auto-toggle codeshare grouping suggestion when changing theme
  document.querySelectorAll('input[name="theme"]').forEach((radio) => {
    radio.addEventListener("change", () => {
      dom.groupCodeshares.checked = radio.value !== "classic";
    });
  });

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
    const totalPages = Math.max(1, Math.ceil(state.flights.length / state.pageSize));
    state.page = (state.page - 1 + totalPages) % totalPages;
    renderBoard();
  });

  dom.btnNextPage.addEventListener("click", () => {
    const totalPages = Math.max(1, Math.ceil(state.flights.length / state.pageSize));
    state.page = (state.page + 1) % totalPages;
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
