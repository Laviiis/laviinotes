const STORAGE_KEY = "velvetcloud_state_v1";
const SYMPTOM_PRESETS = [
  "Cólica",
  "Dor no corpo",
  "Dor de cabeça",
  "Inchaço",
  "Sensibilidade nos seios",
  "Cansaço",
  "Vontade de doce"
];
const WEEKDAYS_PT = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const FULL_DAYS_PT = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];

function todayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function currentYM() {
  return todayISO().slice(0, 7);
}

function defaultWorkoutPlan() {
  return FULL_DAYS_PT.map((day, idx) => ({
    weekday: day,
    name: idx % 2 === 0 ? "Treino Rosa & Força" : "Cardio / Alongamento",
    exercises: ""
  }));
}

function createInitialState() {
  return {
    account: {
      accountId: "VC-" + Math.random().toString(36).substring(2, 8).toUpperCase(),
      profileName: "Starlight",
      syncUrl: "",
      updatedAt: new Date().toISOString()
    },
    personal: {
      tasks: [],
      weeklyGoals: "",
      quickNotes: ""
    },
    finance: {
      transactions: [],
      fixedCosts: []
    },
    cycle: {
      days: {} // "YYYY-MM-DD": { start, end, flowActive, flow, mood, symptoms: [], note }
    },
    college: {
      items: []
    },
    gym: {
      plan: defaultWorkoutPlan(),
      loggedDays: [] // ["YYYY-MM-DD"]
    }
  };
}

let state = loadState();
let currentTab = "personal";
let taskFilter = "all";
let cycleYear = new Date().getFullYear();
let cycleMonth = new Date().getMonth(); // 0..11
let selectedCycleDate = todayISO();
let gymYear = new Date().getFullYear();
let gymMonth = new Date().getMonth();
let selectedGymDate = todayISO();

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    const base = createInitialState();
    return {
      ...base,
      ...parsed,
      account: { ...base.account, ...(parsed.account || {}) },
      personal: { ...base.personal, ...(parsed.personal || {}) },
      finance: { ...base.finance, ...(parsed.finance || {}) },
      cycle: { ...base.cycle, ...(parsed.cycle || {}) },
      college: { ...base.college, ...(parsed.college || {}) },
      gym: {
        ...base.gym,
        ...(parsed.gym || {}),
        plan: Array.isArray(parsed.gym?.plan) && parsed.gym.plan.length === 7 ? parsed.gym.plan : base.gym.plan
      }
    };
  } catch {
    return createInitialState();
  }
}

function saveState(notify = false) {
  state.account.updatedAt = new Date().toISOString();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  updateHeaderProfile();
  if (notify) showToast("Salvo com brilho ✨");
}

function uid() {
  return Date.now().toString(36) + "-" + Math.random().toString(36).substring(2, 7);
}

function formatBRL(val) {
  return Number(val || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/* Efeitos visuais satisfatórios */
function spawnBurst(x, y, symbols = ["✦", "♡", "❀", "★", "✨"]) {
  const layer = document.getElementById("fxLayer");
  if (!layer) return;
  const count = 8;
  for (let i = 0; i < count; i++) {
    const el = document.createElement("span");
    el.className = "fx-particle";
    el.textContent = symbols[i % symbols.length];
    const angle = (Math.PI * 2 * i) / count + (Math.random() * 0.4 - 0.2);
    const dist = 36 + Math.random() * 48;
    const dx = `${Math.cos(angle) * dist}px`;
    const dy = `${Math.sin(angle) * dist - 22}px`;
    const rot = `${Math.floor(Math.random() * 120 - 60)}deg`;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.setProperty("--dx", dx);
    el.style.setProperty("--dy", dy);
    el.style.setProperty("--rot", rot);
    el.style.color = i % 2 === 0 ? "#ec4899" : "#9333ea";
    el.style.fontSize = `${13 + Math.floor(Math.random() * 8)}px`;
    layer.appendChild(el);
    setTimeout(() => el.remove(), 880);
  }
}

function showToast(msg) {
  const container = document.getElementById("toastContainer");
  if (!container) return;
  const t = document.createElement("div");
  t.className = "toast-item";
  t.textContent = msg;
  container.appendChild(t);
  setTimeout(() => {
    t.style.opacity = "0";
    t.style.transform = "translateY(10px)";
    t.style.transition = "all 0.25s ease";
    setTimeout(() => t.remove(), 260);
  }, 2300);
}

function initAmbienceSparkles() {
  const field = document.getElementById("sparkleField");
  if (!field) return;
  const glyphs = ["✦", "✧", "❀", "♡", "★"];
  for (let i = 0; i < 18; i++) {
    const s = document.createElement("span");
    s.className = "bg-star";
    s.textContent = glyphs[i % glyphs.length];
    s.style.left = `${Math.random() * 100}%`;
    s.style.top = `${Math.random() * 100}%`;
    s.style.setProperty("--dur", `${3.5 + Math.random() * 4}s`);
    s.style.animationDelay = `${Math.random() * 3}s`;
    field.appendChild(s);
  }
}

/* Navegação entre as 5 abas */
function initTabs() {
  document.querySelectorAll(".nav-tab").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const target = btn.dataset.tab;
      currentTab = target;
      document.querySelectorAll(".nav-tab").forEach((b) => b.classList.toggle("active", b === btn));
      document.querySelectorAll(".tab-panel").forEach((p) => {
        p.classList.toggle("active", p.id === `tab-${target}`);
      });
      spawnBurst(e.clientX || window.innerWidth / 2, e.clientY || 120, ["✦", "♡", "❀"]);
      renderAll();
    });
  });
}

function updateHeaderProfile() {
  const badge = document.getElementById("headerProfileBadge");
  if (badge) {
    badge.textContent = `${state.account.profileName || "Conta"} • ${state.account.accountId}`;
  }
  const pending = state.personal.tasks.filter((t) => t.status === "Pendente").length;
  const moodEl = document.getElementById("headerMoodText");
  if (moodEl) {
    moodEl.textContent = pending > 3 ? "Vibração: Foco Total" : "Vibração: Radiante";
  }
}

/* ============================================================================
   1. ORGANIZAÇÃO PESSOAL
   ============================================================================ */
function initPersonalTab() {
  document.getElementById("taskForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("taskTitleInput");
    const prio = document.getElementById("taskPrioritySelect").value;
    const title = input.value.trim();
    if (!title) return;

    state.personal.tasks.unshift({
      id: uid(),
      title,
      priority: prio,
      status: "Pendente",
      createdAt: todayISO()
    });
    input.value = "";
    saveState();
    renderPersonal();
    const rect = e.submitter?.getBoundingClientRect();
    spawnBurst(rect ? rect.left + rect.width / 2 : 200, rect ? rect.top : 200, ["✦", "✨", "♡"]);
    showToast("Tarefa adicionada!");
  });

  document.querySelectorAll("[data-task-filter]").forEach((chip) => {
    chip.addEventListener("click", (e) => {
      taskFilter = chip.dataset.taskFilter;
      document.querySelectorAll("[data-task-filter]").forEach((c) => c.classList.toggle("active", c === chip));
      spawnBurst(e.clientX, e.clientY, ["✦", "❀"]);
      renderPersonal();
    });
  });

  const saveNotesAction = (e) => {
    state.personal.weeklyGoals = document.getElementById("weeklyGoalsInput").value;
    state.personal.quickNotes = document.getElementById("quickNotesInput").value;
    saveState(true);
    spawnBurst(e.clientX, e.clientY, ["♡", "✦", "★"]);
  };

  document.getElementById("saveNotesBtn1").addEventListener("click", saveNotesAction);
  document.getElementById("saveNotesBtn2").addEventListener("click", saveNotesAction);
}

function renderPersonal() {
  document.getElementById("weeklyGoalsInput").value = state.personal.weeklyGoals || "";
  document.getElementById("quickNotesInput").value = state.personal.quickNotes || "";

  const pendingCount = state.personal.tasks.filter((t) => t.status === "Pendente").length;
  document.getElementById("taskCounterPill").textContent = `${pendingCount} pendente(s)`;

  const filtered = state.personal.tasks.filter((t) => taskFilter === "all" || t.status === taskFilter);
  const list = document.getElementById("taskList");
  list.innerHTML = "";

  if (!filtered.length) {
    list.innerHTML = `<p class="item-meta" style="text-align:center; padding: 18px;">Nenhuma tarefa por aqui ainda ✨</p>`;
    return;
  }

  filtered.forEach((t) => {
    const row = document.createElement("div");
    row.className = "list-item";

    const left = document.createElement("div");
    left.className = "item-left";

    const chk = document.createElement("input");
    chk.type = "checkbox";
    chk.checked = t.status === "Concluída";
    chk.style.width = "18px";
    chk.style.height = "18px";
    chk.style.accentColor = "#9333ea";
    chk.addEventListener("change", (ev) => {
      t.status = chk.checked ? "Concluída" : "Pendente";
      saveState();
      renderPersonal();
      if (chk.checked) {
        spawnBurst(ev.clientX, ev.clientY, ["★", "✦", "✨", "♡"]);
        showToast("Tarefa concluída! Arrasou ✨");
      }
    });

    const title = document.createElement("span");
    title.className = `item-title ${t.status === "Concluída" ? "done" : ""}`;
    title.textContent = t.title;

    left.append(chk, title);

    const right = document.createElement("div");
    right.className = "inline-row";

    const badge = document.createElement("span");
    badge.className = `prio-tag prio-${t.priority}`;
    badge.textContent = t.priority;

    const delBtn = document.createElement("button");
    delBtn.className = "btn-danger-soft bouncy";
    delBtn.textContent = "✕";
    delBtn.addEventListener("click", () => {
      state.personal.tasks = state.personal.tasks.filter((item) => item.id !== t.id);
      saveState();
      renderPersonal();
    });

    right.append(badge, delBtn);
    row.append(left, right);
    list.appendChild(row);
  });
}

/* ============================================================================
   2. FINANÇAS E GASTOS PESSOAIS
   ============================================================================ */
function initFinanceTab() {
  const monthInput = document.getElementById("financeMonthInput");
  monthInput.value = currentYM();
  document.getElementById("txDateInput").value = todayISO();

  monthInput.addEventListener("change", renderFinance);

  document.getElementById("txForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const type = document.getElementById("txTypeSelect").value;
    const category = document.getElementById("txCategorySelect").value;
    const amount = parseFloat(document.getElementById("txAmountInput").value);
    const date = document.getElementById("txDateInput").value;
    const description = document.getElementById("txDescInput").value.trim();

    if (!amount || amount <= 0 || !date) return;

    state.finance.transactions.unshift({
      id: uid(),
      type,
      category,
      amount,
      date,
      description
    });
    document.getElementById("txAmountInput").value = "";
    document.getElementById("txDescInput").value = "";
    saveState();
    renderFinance();
    spawnBurst(e.clientX || 300, e.clientY || 300, ["♡", "✦", "✨"]);
    showToast("Lançamento registrado!");
  });

  document.getElementById("fixedCostForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("fcNameInput").value.trim();
    const amount = parseFloat(document.getElementById("fcAmountInput").value);
    const category = document.getElementById("fcCategorySelect").value;
    const dueDay = parseInt(document.getElementById("fcDayInput").value, 10) || 10;

    if (!name || !amount || amount <= 0) return;

    state.finance.fixedCosts.push({
      id: uid(),
      name,
      amount,
      category,
      dueDay
    });
    document.getElementById("fcNameInput").value = "";
    document.getElementById("fcAmountInput").value = "";
    saveState();
    renderFinance();
    spawnBurst(e.clientX || 300, e.clientY || 400, ["❀", "✦"]);
    showToast("Custo fixo salvo!");
  });
}

function renderFinance() {
  const ym = document.getElementById("financeMonthInput").value || currentYM();
  const monthTxs = state.finance.transactions.filter((t) => t.date && t.date.startsWith(ym));
  const fixedTotal = state.finance.fixedCosts.reduce((acc, fc) => acc + Number(fc.amount || 0), 0);

  const income = monthTxs.filter((t) => t.type === "Entrada").reduce((acc, t) => acc + Number(t.amount || 0), 0);
  const variableSpent = monthTxs.filter((t) => t.type === "Saída").reduce((acc, t) => acc + Number(t.amount || 0), 0);
  const totalSpent = variableSpent + fixedTotal;
  const balance = income - totalSpent;

  document.getElementById("kpiIncome").textContent = formatBRL(income);
  document.getElementById("kpiFixed").textContent = formatBRL(fixedTotal);
  document.getElementById("kpiSpent").textContent = formatBRL(totalSpent);

  const balEl = document.getElementById("kpiBalance");
  balEl.textContent = formatBRL(balance);
  balEl.className = `kpi-value ${balance >= 0 ? "positive" : "negative"}`;

  // Lista transações
  const txList = document.getElementById("txList");
  txList.innerHTML = "";
  if (!monthTxs.length) {
    txList.innerHTML = `<p class="item-meta" style="text-align:center; padding:10px;">Sem lançamentos neste mês.</p>`;
  } else {
    monthTxs.forEach((t) => {
      const row = document.createElement("div");
      row.className = "list-item";
      const sign = t.type === "Entrada" ? "+" : "-";
      row.innerHTML = `
        <div>
          <div class="item-title">${t.category}${t.description ? ` — ${t.description}` : ""}</div>
          <div class="item-meta">${t.date} • ${t.type}</div>
        </div>
        <div class="inline-row">
          <strong class="${t.type === "Entrada" ? "positive" : "negative"}">${sign}${formatBRL(t.amount)}</strong>
        </div>
      `;
      const del = document.createElement("button");
      del.className = "btn-danger-soft bouncy";
      del.textContent = "✕";
      del.addEventListener("click", () => {
        state.finance.transactions = state.finance.transactions.filter((x) => x.id !== t.id);
        saveState();
        renderFinance();
      });
      row.querySelector(".inline-row").appendChild(del);
      txList.appendChild(row);
    });
  }

  // Lista custos fixos
  const fcList = document.getElementById("fixedCostList");
  fcList.innerHTML = "";
  if (!state.finance.fixedCosts.length) {
    fcList.innerHTML = `<p class="item-meta" style="text-align:center; padding:10px;">Nenhum custo fixo cadastrado.</p>`;
  } else {
    state.finance.fixedCosts.forEach((fc) => {
      const row = document.createElement("div");
      row.className = "list-item";
      row.innerHTML = `
        <div>
          <div class="item-title">${fc.name}</div>
          <div class="item-meta">${fc.category} • Vence dia ${fc.dueDay}</div>
        </div>
        <div class="inline-row">
          <strong class="purple">${formatBRL(fc.amount)}</strong>
        </div>
      `;
      const del = document.createElement("button");
      del.className = "btn-danger-soft bouncy";
      del.textContent = "✕";
      del.addEventListener("click", () => {
        state.finance.fixedCosts = state.finance.fixedCosts.filter((x) => x.id !== fc.id);
        saveState();
        renderFinance();
      });
      row.querySelector(".inline-row").appendChild(del);
      fcList.appendChild(row);
    });
  }

  // Gráfico por categoria
  const catTotals = {};
  monthTxs.filter((t) => t.type === "Saída").forEach((t) => {
    catTotals[t.category] = (catTotals[t.category] || 0) + Number(t.amount || 0);
  });
  state.finance.fixedCosts.forEach((fc) => {
    const k = `Fixo: ${fc.category}`;
    catTotals[k] = (catTotals[k] || 0) + Number(fc.amount || 0);
  });

  const catChart = document.getElementById("categoryChart");
  catChart.innerHTML = "";
  const entries = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);
  const maxCat = entries.length ? entries[0][1] : 1;

  if (!entries.length) {
    catChart.innerHTML = `<p class="item-meta" style="text-align:center; padding:16px;">Adicione gastos para ver o gráfico por categoria.</p>`;
  } else {
    entries.forEach(([cat, val]) => {
      const pct = Math.max(6, Math.round((val / maxCat) * 100));
      const wrap = document.createElement("div");
      wrap.className = "cat-bar-row";
      wrap.innerHTML = `
        <div class="cat-bar-top">
          <span>${cat}</span>
          <span>${formatBRL(val)}</span>
        </div>
        <div class="cat-track">
          <div class="cat-fill" style="width: ${pct}%;"></div>
        </div>
      `;
      catChart.appendChild(wrap);
    });
  }

  // Comparativo últimos 6 meses
  const [yStr, mStr] = ym.split("-");
  const baseY = parseInt(yStr, 10);
  const baseM = parseInt(mStr, 10) - 1;
  const monthsData = [];

  for (let offset = 5; offset >= 0; offset--) {
    const dt = new Date(baseY, baseM - offset, 1);
    const mKey = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
    const label = `${String(dt.getMonth() + 1).padStart(2, "0")}/${String(dt.getFullYear()).slice(-2)}`;
    const mTx = state.finance.transactions.filter((t) => t.date && t.date.startsWith(mKey));
    const inc = mTx.filter((t) => t.type === "Entrada").reduce((a, b) => a + Number(b.amount || 0), 0);
    const exp = mTx.filter((t) => t.type === "Saída").reduce((a, b) => a + Number(b.amount || 0), 0) + fixedTotal;
    monthsData.push({ label, inc, exp });
  }

  const maxComp = Math.max(1, ...monthsData.flatMap((d) => [d.inc, d.exp]));
  const compBox = document.getElementById("monthlyCompChart");
  compBox.innerHTML = `
    <div class="legend-strip" style="margin-bottom:4px;">
      <span><i class="dot" style="background:#9333ea;"></i> Entradas</span>
      <span><i class="dot" style="background:#ec4899;"></i> Gastos Totais</span>
    </div>
    <div class="comp-bars-grid">
      ${monthsData
        .map((d) => {
          const hInc = Math.round((d.inc / maxComp) * 115);
          const hExp = Math.round((d.exp / maxComp) * 115);
          return `
            <div class="comp-col">
              <div class="comp-pair" title="Entradas: ${formatBRL(d.inc)} | Gastos: ${formatBRL(d.exp)}">
                <div class="comp-bar-inc" style="height:${hInc}px;"></div>
                <div class="comp-bar-exp" style="height:${hExp}px;"></div>
              </div>
              <span class="comp-label">${d.label}</span>
            </div>
          `;
        })
        .join("")}
    </div>
  `;
}

/* ============================================================================
   3. CALENDÁRIO MENSTRUAL E BEM-ESTAR + INSIGHTS AUTOMÁTICOS
   ============================================================================ */
function initCycleTab() {
  const weekdaysEl = document.getElementById("cycleWeekdays");
  weekdaysEl.innerHTML = WEEKDAYS_PT.map((d) => `<div class="weekday-cell">${d}</div>`).join("");

  const chipsWrap = document.getElementById("symptomChipsWrap");
  SYMPTOM_PRESETS.forEach((sym) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip bouncy";
    btn.dataset.symptom = sym;
    btn.textContent = sym;
    btn.addEventListener("click", (e) => {
      btn.classList.toggle("active");
      spawnBurst(e.clientX, e.clientY, ["❀", "♡"]);
    });
    chipsWrap.appendChild(btn);
  });

  document.getElementById("prevCycleMonthBtn").addEventListener("click", () => {
    cycleMonth--;
    if (cycleMonth < 0) {
      cycleMonth = 11;
      cycleYear--;
    }
    renderCycle();
  });

  document.getElementById("nextCycleMonthBtn").addEventListener("click", () => {
    cycleMonth++;
    if (cycleMonth > 11) {
      cycleMonth = 0;
      cycleYear++;
    }
    renderCycle();
  });

  document.getElementById("todayCycleBtn").addEventListener("click", () => {
    const now = new Date();
    cycleYear = now.getFullYear();
    cycleMonth = now.getMonth();
    selectedCycleDate = todayISO();
    loadCycleDayForm(selectedCycleDate);
    renderCycle();
  });

  document.getElementById("cycleDayForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const activeChips = Array.from(document.querySelectorAll("#symptomChipsWrap .chip.active")).map(
      (b) => b.dataset.symptom
    );
    const customRaw = document.getElementById("customSymptomInput").value.trim();
    const customList = customRaw ? customRaw.split(",").map((s) => s.trim()).filter(Boolean) : [];
    const symptoms = Array.from(new Set([...activeChips, ...customList]));

    const start = document.getElementById("cycleStartCheck").checked;
    const end = document.getElementById("cycleEndCheck").checked;
    const flowActive = document.getElementById("cycleFlowActiveCheck").checked || start;

    state.cycle.days[selectedCycleDate] = {
      start,
      end,
      flowActive,
      flow: document.getElementById("cycleFlowSelect").value,
      mood: document.getElementById("cycleMoodSelect").value,
      symptoms,
      note: document.getElementById("cycleNoteInput").value.trim()
    };

    saveState();
    renderCycle();
    spawnBurst(e.clientX || 400, e.clientY || 300, ["❀", "♡", "✦", "✨"]);
    showToast(`Registro de ${selectedCycleDate} salvo!`);
  });

  loadCycleDayForm(selectedCycleDate);
}

function loadCycleDayForm(dateStr) {
  selectedCycleDate = dateStr;
  document.getElementById("selectedCycleDayTitle").textContent = `Dia: ${dateStr}`;
  const info = state.cycle.days[dateStr] || {
    start: false,
    end: false,
    flowActive: false,
    flow: "",
    mood: "",
    symptoms: [],
    note: ""
  };

  document.getElementById("cycleStartCheck").checked = !!info.start;
  document.getElementById("cycleEndCheck").checked = !!info.end;
  document.getElementById("cycleFlowActiveCheck").checked = !!info.flowActive;
  document.getElementById("cycleFlowSelect").value = info.flow || "";
  document.getElementById("cycleMoodSelect").value = info.mood || "";
  document.getElementById("cycleNoteInput").value = info.note || "";

  const syms = info.symptoms || [];
  document.querySelectorAll("#symptomChipsWrap .chip").forEach((btn) => {
    btn.classList.toggle("active", syms.includes(btn.dataset.symptom));
  });
  const extras = syms.filter((s) => !SYMPTOM_PRESETS.includes(s));
  document.getElementById("customSymptomInput").value = extras.join(", ");
}

function analyzeCyclePatterns() {
  const allEntries = Object.entries(state.cycle.days)
    .map(([d, v]) => ({ date: d, ...v }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const rawStarts = allEntries.filter((e) => e.start).map((e) => new Date(e.date + "T12:00:00"));
  const starts = [];
  for (const dt of rawStarts) {
    if (!starts.length || (dt - starts[starts.length - 1]) / 86400000 >= 14) {
      starts.push(dt);
    }
  }

  const insights = [];
  if (starts.length >= 2) {
    const lengths = [];
    for (let i = 1; i < starts.length; i++) {
      const diff = Math.round((starts[i] - starts[i - 1]) / 86400000);
      if (diff >= 15 && diff <= 60) lengths.push(diff);
    }
    if (lengths.length) {
      const avg = Math.round(lengths.reduce((a, b) => a + b, 0) / lengths.length);
      const nextDate = new Date(starts[starts.length - 1].getTime() + avg * 86400000);
      const formattedNext = nextDate.toLocaleDateString("pt-BR");
      insights.push(`Duração média do ciclo: ${avg} dias (com base em ${lengths.length} ciclo(s)).`);
      insights.push(`Previsão da próxima menstruação: ${formattedNext}.`);
    }
  } else if (starts.length === 1) {
    insights.push(
      `Último início registrado em ${starts[0].toLocaleDateString("pt-BR")}. Marque mais um início para calcular a média do ciclo.`
    );
  } else {
    insights.push("Marque os dias de início no calendário para ativar a previsão automática do ciclo.");
  }

  // Padrões de sintomas antes do início da menstruação (janela de 1 a 7 dias antes)
  const preWindowCounts = {}; // "Sintoma|diasAntes" -> count
  for (const sDt of starts) {
    for (const log of allEntries) {
      if (!log.symptoms || !log.symptoms.length) continue;
      const lDt = new Date(log.date + "T12:00:00");
      const diffDays = Math.round((sDt - lDt) / 86400000);
      if (diffDays >= 1 && diffDays <= 7) {
        for (const sym of log.symptoms) {
          const key = `${sym}|${diffDays}`;
          preWindowCounts[key] = (preWindowCounts[key] || 0) + 1;
        }
      }
    }
  }

  const bestPatternBySym = {};
  for (const [key, count] of Object.entries(preWindowCounts)) {
    if (count >= 2) {
      const [sym, daysStr] = key.split("|");
      const daysBefore = parseInt(daysStr, 10);
      if (!bestPatternBySym[sym] || count > bestPatternBySym[sym].count) {
        bestPatternBySym[sym] = { daysBefore, count };
      }
    }
  }

  for (const [sym, info] of Object.entries(bestPatternBySym)) {
    insights.push(
      `Seu corpo costuma registrar "${sym}" cerca de ${info.daysBefore} dia(s) antes da menstruação (${info.count}x no histórico).`
    );
  }

  // Sintoma geral mais frequente
  const totalSymFreq = {};
  for (const log of allEntries) {
    for (const s of log.symptoms || []) {
      totalSymFreq[s] = (totalSymFreq[s] || 0) + 1;
    }
  }
  const topSym = Object.entries(totalSymFreq).sort((a, b) => b[1] - a[1])[0];
  if (topSym) {
    insights.push(`Sintoma mais frequente nos seus registros: ${topSym[0]} (${topSym[1]}x).`);
  }

  return insights;
}

function renderCycle() {
  const monthNames = [
    "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
  ];
  document.getElementById("cycleMonthTitle").textContent = `${monthNames[cycleMonth]} ${cycleYear}`;

  const grid = document.getElementById("cycleCalendarGrid");
  grid.innerHTML = "";

  const firstDay = new Date(cycleYear, cycleMonth, 1);
  const startOffset = (firstDay.getDay() + 6) % 7; // Seg=0
  const daysInMonth = new Date(cycleYear, cycleMonth + 1, 0).getDate();

  for (let i = 0; i < startOffset; i++) {
    const empty = document.createElement("div");
    empty.className = "cal-day-btn empty";
    grid.appendChild(empty);
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${cycleYear}-${String(cycleMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const info = state.cycle.days[dateStr] || {};
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cal-day-btn bouncy";

    if (dateStr === selectedCycleDate) btn.classList.add("selected");
    if (info.start || info.end) btn.classList.add("period-start");
    else if (info.flowActive) btn.classList.add("period-flow");

    const hasSym = (info.symptoms && info.symptoms.length > 0) || !!info.mood;
    const badges = [];
    if (info.start) badges.push("Início");
    else if (info.end) badges.push("Fim");
    if (hasSym) badges.push("●");

    btn.innerHTML = `<span>${d}</span>${badges.length ? `<span class="cal-badges">${badges.join(" ")}</span>` : ""}`;
    btn.addEventListener("click", (e) => {
      loadCycleDayForm(dateStr);
      renderCycle();
      spawnBurst(e.clientX, e.clientY, ["❀", "♡"]);
    });
    grid.appendChild(btn);
  }

  const insightsBox = document.getElementById("cycleInsightsList");
  const insights = analyzeCyclePatterns();
  insightsBox.innerHTML = insights.map((txt) => `<div class="insight-bubble">✦ ${txt}</div>`).join("");
}

/* ============================================================================
   4. FACULDADE
   ============================================================================ */
function initCollegeTab() {
  document.getElementById("collegeDateInput").value = todayISO();

  document.getElementById("collegeForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const subject = document.getElementById("collegeSubjectInput").value.trim();
    const type = document.getElementById("collegeTypeSelect").value;
    const title = document.getElementById("collegeTitleInput").value.trim();
    const dueDate = document.getElementById("collegeDateInput").value;
    if (!subject || !title || !dueDate) return;

    state.college.items.push({
      id: uid(),
      subject,
      type,
      title,
      dueDate,
      done: false
    });
    document.getElementById("collegeTitleInput").value = "";
    saveState();
    renderCollege();
    spawnBurst(e.clientX || 350, e.clientY || 250, ["★", "✦", "✨"]);
    showToast("Item acadêmico adicionado!");
  });
}

function renderCollege() {
  const list = document.getElementById("collegeList");
  const sorted = [...state.college.items].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    return a.dueDate.localeCompare(b.dueDate);
  });

  const openCount = state.college.items.filter((i) => !i.done).length;
  document.getElementById("collegeCounterPill").textContent = `${openCount} pendente(s)`;

  list.innerHTML = "";
  if (!sorted.length) {
    list.innerHTML = `<p class="item-meta" style="text-align:center; padding: 18px;">Nenhuma prova, trabalho ou lembrete cadastrado ★</p>`;
    return;
  }

  const todayMid = new Date(todayISO() + "T12:00:00");

  sorted.forEach((it) => {
    const dueMid = new Date(it.dueDate + "T12:00:00");
    const diffDays = Math.round((dueMid - todayMid) / 86400000);

    let badgeText = `Faltam ${diffDays}d`;
    let badgeClass = "cd-normal";
    if (it.done) {
      badgeText = "Concluído ✓";
      badgeClass = "cd-done";
    } else if (diffDays < 0) {
      badgeText = `Atrasado (${Math.abs(diffDays)}d)`;
      badgeClass = "cd-late";
    } else if (diffDays === 0) {
      badgeText = "É HOJE! ★";
      badgeClass = "cd-today";
    } else if (diffDays <= 3) {
      badgeText = `Faltam ${diffDays}d (Urgente)`;
      badgeClass = "cd-soon";
    }

    const row = document.createElement("div");
    row.className = "list-item";

    const left = document.createElement("div");
    left.className = "item-left";

    const chk = document.createElement("input");
    chk.type = "checkbox";
    chk.checked = !!it.done;
    chk.style.width = "18px";
    chk.style.height = "18px";
    chk.style.accentColor = "#7c3aed";
    chk.addEventListener("change", (ev) => {
      it.done = chk.checked;
      saveState();
      renderCollege();
      if (it.done) spawnBurst(ev.clientX, ev.clientY, ["★", "✨", "✦"]);
    });

    const textWrap = document.createElement("div");
    textWrap.innerHTML = `
      <div class="item-title ${it.done ? "done" : ""}">[${it.subject}] ${it.type}: ${it.title}</div>
      <div class="item-meta">Entrega/Data: ${dueMid.toLocaleDateString("pt-BR")}</div>
    `;

    left.append(chk, textWrap);

    const right = document.createElement("div");
    right.className = "inline-row";

    const cd = document.createElement("span");
    cd.className = `countdown-badge ${badgeClass}`;
    cd.textContent = badgeText;

    const del = document.createElement("button");
    del.className = "btn-danger-soft bouncy";
    del.textContent = "✕";
    del.addEventListener("click", () => {
      state.college.items = state.college.items.filter((x) => x.id !== it.id);
      saveState();
      renderCollege();
    });

    right.append(cd, del);
    row.append(left, right);
    list.appendChild(row);
  });
}

/* ============================================================================
   5. TREINO DE ACADEMIA + BARRA DE ALEGRIA (0% A 100% COM 5 TREINOS/SEMANA)
   ============================================================================ */
function initGymTab() {
  document.getElementById("gymWeekdays").innerHTML = WEEKDAYS_PT.map((d) => `<div class="weekday-cell">${d}</div>`).join("");

  document.getElementById("prevGymMonthBtn").addEventListener("click", () => {
    gymMonth--;
    if (gymMonth < 0) {
      gymMonth = 11;
      gymYear--;
    }
    renderGym();
  });

  document.getElementById("nextGymMonthBtn").addEventListener("click", () => {
    gymMonth++;
    if (gymMonth > 11) {
      gymMonth = 0;
      gymYear++;
    }
    renderGym();
  });

  document.getElementById("toggleGymDayBtn").addEventListener("click", (e) => {
    const idx = state.gym.loggedDays.indexOf(selectedGymDate);
    if (idx >= 0) {
      state.gym.loggedDays.splice(idx, 1);
      saveState();
      renderGym();
      showToast(`Treino removido em ${selectedGymDate}`);
    } else {
      state.gym.loggedDays.push(selectedGymDate);
      saveState();
      renderGym();
      spawnBurst(e.clientX || 450, e.clientY || 400, ["⚡", "★", "♡", "✨"]);
      showToast("Treino marcado! Barra de Alegria subiu! ⚡");
    }
  });
}

function getWeekBounds(dateStr) {
  const dt = new Date(dateStr + "T12:00:00");
  const dayIdx = (dt.getDay() + 6) % 7; // Seg=0 .. Dom=6
  const monday = new Date(dt.getTime() - dayIdx * 86400000);
  const sunday = new Date(monday.getTime() + 6 * 86400000);
  return { monday, sunday };
}

function renderGym() {
  // Ficha Seg a Dom
  const planList = document.getElementById("workoutPlanList");
  planList.innerHTML = "";

  state.gym.plan.forEach((slot) => {
    const card = document.createElement("div");
    card.className = "workout-day-card";

    const top = document.createElement("div");
    top.className = "workout-day-top";

    const dayTag = document.createElement("span");
    dayTag.className = "day-pill";
    dayTag.textContent = slot.weekday;

    const nameInp = document.createElement("input");
    nameInp.type = "text";
    nameInp.value = slot.name || "";
    nameInp.placeholder = "Foco do treino (ex.: Pernas, Upper)";

    const saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "btn-soft bouncy";
    saveBtn.textContent = "Salvar";

    const exInp = document.createElement("input");
    exInp.type = "text";
    exInp.value = slot.exercises || "";
    exInp.placeholder = "Exercícios, séries e repetições...";

    saveBtn.addEventListener("click", (e) => {
      slot.name = nameInp.value.trim();
      slot.exercises = exInp.value.trim();
      saveState(true);
      spawnBurst(e.clientX, e.clientY, ["⚡", "✦"]);
    });

    top.append(dayTag, nameInp, saveBtn);
    card.append(top, exInp);
    planList.appendChild(card);
  });

  // Barra de Alegria / Motivação (meta de 5 treinos na semana)
  const { monday, sunday } = getWeekBounds(selectedGymDate);
  const weekCount = state.gym.loggedDays.filter((dStr) => {
    const dt = new Date(dStr + "T12:00:00");
    return dt >= monday && dt <= sunday;
  }).length;

  const capped = Math.min(weekCount, 5);
  const pct = capped * 20;

  const joyStates = {
    0: "0/5 treinos na semana — 0% (Barra vazia! Pronta para o primeiro treino com brilho?)",
    1: "1/5 treinos na semana — 20% (Primeiro treino feito! A barra já começou a ganhar cor ♡)",
    2: "2/5 treinos na semana — 40% (40% de pura energia! Continue assim ✦)",
    3: "3/5 treinos na semana — 60% (60% concluído! Passou da metade com estilo ❀)",
    4: "4/5 treinos na semana — 80% (80% preenchida! Falta só 1 treino para o 100% ★)",
    5: "5/5 treinos na semana — 100% CHEIA E FELIZ! Meta semanal concluída com chave de ouro! ✨★♡"
  };

  document.getElementById("joyPercentBadge").textContent = `${pct}%`;
  document.getElementById("joyBarFill").style.width = `${pct}%`;
  const extraTxt = weekCount > 5 ? ` (+${weekCount - 5} treino extra!)` : "";
  document.getElementById("joyMessageText").textContent = joyStates[capped] + extraTxt;

  // Calendário de frequência
  const monthNames = [
    "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
  ];
  document.getElementById("gymMonthTitle").textContent = `${monthNames[gymMonth]} ${gymYear}`;

  const grid = document.getElementById("gymCalendarGrid");
  grid.innerHTML = "";
  const firstDay = new Date(gymYear, gymMonth, 1);
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(gymYear, gymMonth + 1, 0).getDate();

  for (let i = 0; i < startOffset; i++) {
    const empty = document.createElement("div");
    empty.className = "cal-day-btn empty";
    grid.appendChild(empty);
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${gymYear}-${String(gymMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const trained = state.gym.loggedDays.includes(dateStr);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cal-day-btn bouncy";
    if (trained) btn.classList.add("trained-day");
    if (dateStr === selectedGymDate) btn.classList.add("selected");
    btn.innerHTML = `<span>${d}</span>${trained ? `<span class="cal-badges">⚡</span>` : ""}`;
    btn.addEventListener("click", () => {
      selectedGymDate = dateStr;
      renderGym();
    });
    grid.appendChild(btn);
  }

  const isSelTrained = state.gym.loggedDays.includes(selectedGymDate);
  const toggleBtn = document.getElementById("toggleGymDayBtn");
  toggleBtn.textContent = isSelTrained
    ? `Desmarcar treino em ${selectedGymDate}`
    : `Marcar treino em ${selectedGymDate} ⚡`;
}

/* ============================================================================
   CONTA & SINCRONIZAÇÃO PC <-> CELULAR
   ============================================================================ */
function initAccountModal() {
  const modal = document.getElementById("accountModal");

  document.getElementById("openAccountBtn").addEventListener("click", () => {
    document.getElementById("profileNameInput").value = state.account.profileName || "";
    document.getElementById("accountIdDisplay").value = state.account.accountId || "";
    document.getElementById("syncUrlInput").value = state.account.syncUrl || "";
    modal.classList.remove("hidden");
  });

  document.getElementById("closeAccountBtn").addEventListener("click", () => {
    modal.classList.add("hidden");
  });

  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.classList.add("hidden");
  });

  document.getElementById("saveAccountBtn").addEventListener("click", () => {
    state.account.profileName = document.getElementById("profileNameInput").value.trim() || "Starlight";
    state.account.syncUrl = document.getElementById("syncUrlInput").value.trim();
    saveState(true);
  });

  document.getElementById("copyIdBtn").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(state.account.accountId);
      showToast("ID copiado!");
    } catch {
      showToast("Selecione o ID para copiar");
    }
  });

  // Exportar JSON
  document.getElementById("exportJsonBtn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `velvetcloud-${state.account.accountId}-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Backup .json baixado! Envie para o celular ✨");
  });

  // Importar JSON
  document.getElementById("importJsonInput").addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = JSON.parse(String(reader.result));
        const base = createInitialState();
        state = {
          ...base,
          ...imported,
          account: { ...base.account, ...(imported.account || {}) },
          personal: { ...base.personal, ...(imported.personal || {}) },
          finance: { ...base.finance, ...(imported.finance || {}) },
          cycle: { ...base.cycle, ...(imported.cycle || {}) },
          college: { ...base.college, ...(imported.college || {}) },
          gym: { ...base.gym, ...(imported.gym || {}) }
        };
        saveState(true);
        renderAll();
        loadCycleDayForm(selectedCycleDate);
      } catch {
        showToast("Arquivo .json inválido");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  });

  // Código portátil
  document.getElementById("toggleCodeBoxBtn").addEventListener("click", () => {
    document.getElementById("portableCodeBox").classList.toggle("hidden");
  });

  document.getElementById("generateCodeBtn").addEventListener("click", () => {
    const jsonStr = JSON.stringify(state);
    const encoded = btoa(unescape(encodeURIComponent(jsonStr)));
    document.getElementById("portableCodeArea").value = encoded;
    showToast("Código portátil gerado!");
  });

  document.getElementById("applyCodeBtn").addEventListener("click", () => {
    const raw = document.getElementById("portableCodeArea").value.trim();
    if (!raw) return;
    try {
      const decodedJson = decodeURIComponent(escape(atob(raw)));
      const parsed = JSON.parse(decodedJson);
      const base = createInitialState();
      state = {
        ...base,
        ...parsed,
        account: { ...base.account, ...(parsed.account || {}) },
        personal: { ...base.personal, ...(parsed.personal || {}) },
        finance: { ...base.finance, ...(parsed.finance || {}) },
        cycle: { ...base.cycle, ...(parsed.cycle || {}) },
        college: { ...base.college, ...(parsed.college || {}) },
        gym: { ...base.gym, ...(parsed.gym || {}) }
      };
      saveState(true);
      renderAll();
      loadCycleDayForm(selectedCycleDate);
    } catch {
      showToast("Código portátil inválido");
    }
  });

  // Sync opcional com URL
  document.getElementById("pushCloudBtn").addEventListener("click", async () => {
    const url = document.getElementById("syncUrlInput").value.trim();
    if (!url) {
      showToast("Preencha uma URL de sync primeiro");
      return;
    }
    state.account.syncUrl = url;
    saveState();
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountId: state.account.accountId, payload: state })
      });
      if (!res.ok) throw new Error();
      showToast("Enviado para a URL com sucesso! ☁");
    } catch {
      showToast("Não foi possível enviar para a URL");
    }
  });

  document.getElementById("pullCloudBtn").addEventListener("click", async () => {
    const url = document.getElementById("syncUrlInput").value.trim();
    if (!url) {
      showToast("Preencha uma URL de sync primeiro");
      return;
    }
    try {
      const sep = url.includes("?") ? "&" : "?";
      const res = await fetch(`${url}${sep}accountId=${encodeURIComponent(state.account.accountId)}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      const incoming = data.payload || data;
      if (!incoming.personal && !incoming.finance) throw new Error();
      const base = createInitialState();
      state = {
        ...base,
        ...incoming,
        account: { ...base.account, ...(incoming.account || {}), syncUrl: url }
      };
      saveState(true);
      renderAll();
      loadCycleDayForm(selectedCycleDate);
    } catch {
      showToast("Não foi possível baixar dados da URL");
    }
  });
}

function renderAll() {
  updateHeaderProfile();
  renderPersonal();
  renderFinance();
  renderCycle();
  renderCollege();
  renderGym();
}

document.addEventListener("DOMContentLoaded", () => {
  initAmbienceSparkles();
  initTabs();
  initPersonalTab();
  initFinanceTab();
  initCycleTab();
  initCollegeTab();
  initGymTab();
  initAccountModal();
  renderAll();

  document.getElementById("mascotBtn").addEventListener("click", (e) => {
    spawnBurst(e.clientX, e.clientY, ["✦", "♡", "❀", "★", "✨"]);
    showToast("Você é incrível! Continue brilhando ✨");
  });
});
