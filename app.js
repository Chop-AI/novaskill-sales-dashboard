const PERIOD_DATA = {
  june: {
    label: "Июнь",
    days: 30,
    warm: 92,
    hot: 9,
    warmDelta: "Базовый месяц",
    hotDelta: "Базовый месяц",
    ratioText: "1 горячая заявка на 10,2 тёплых контактов"
  },
  july: {
    label: "Июль",
    days: 31,
    warm: 127,
    hot: 14,
    warmDelta: "+38 % к июню",
    hotDelta: "+56 % к июню",
    ratioText: "1 горячая заявка на 9,1 тёплого контакта"
  },
  august: {
    label: "Август",
    days: 31,
    warm: 176,
    hot: 18,
    warmDelta: "+91 % к июню",
    hotDelta: "+100 % к июню",
    ratioText: "1 горячая заявка на 9,8 тёплых контактов"
  }
};

const CHART_COLUMNS = [
  { key: "june", label: "Июнь", warm: 92, hot: 9, clickable: true },
  { key: "july", label: "Июль", warm: 127, hot: 14, clickable: true },
  { key: "august", label: "Август", warm: 176, hot: 18, clickable: true },
  { key: "launchAvg", label: "Запуск (ср.)", warm: 420, hot: null, clickable: false },
  { key: "launchPeak", label: "Пик запуска", warm: 690, hot: 86, clickable: false }
];

const FUNNEL_DATA = {
  warm: {
    badge: "Тёплые контакты · база 100",
    title: "Путь от нового тёплого контакта до полной оплаты за 14 дней",
    finalRate: 7,
    insight: "Только 7 из 100 тёплых контактов доходят до полной оплаты — им критично быстрое первое касание и системный дожим.",
    stages: [
      { label: "1. Входящие тёплые контакты", per100: 100 },
      { label: "2. Начали диалог", per100: 64 },
      { label: "3. Оформили заказ или внесли деньги", per100: 18 },
      { label: "4. Полностью оплатили за 14 дней", per100: 7 }
    ]
  },
  hot: {
    badge: "Горячие заявки · база 100",
    title: "Путь от горячей заявки до полной оплаты за 14 дней",
    finalRate: 43,
    insight: "Горячая заявка конвертируется в полную оплату в 6,1 раза лучше тёплой (43 % против 7 %), поэтому задержка ответа стоит дороже всего.",
    stages: [
      { label: "1. Входящие горячие заявки", per100: 100 },
      { label: "2. Начали диалог", per100: 82 },
      { label: "3. Оформили заказ или внесли деньги", per100: 61 },
      { label: "4. Полностью оплатили за 14 дней", per100: 43 }
    ]
  }
};

const WORKLOAD_HOURS_PER_DAY = 48;
const USEFUL_HOURS_PER_MANAGER = 7;

const state = {
  period: "august",
  funnel: "warm",
  shiftSize: 7
};

function formatRu(num, decimals = 1) {
  return num.toLocaleString("ru-RU", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}

function renderPeriod() {
  const p = PERIOD_DATA[state.period];
  const totalLeads = p.warm + p.hot;
  const hotShare = (p.hot / totalLeads) * 100;
  const expectedPayments = p.warm * 0.07 + p.hot * 0.43;
  const monthlyWarm = Math.round(p.warm * p.days).toLocaleString("ru-RU");

  document.getElementById("kpi-warm-value").textContent = p.warm;
  document.getElementById("kpi-warm-delta").textContent = p.warmDelta;
  document.getElementById("kpi-warm-note").textContent = `За месяц (${p.days} дн.): ~${monthlyWarm} тёплых контактов`;

  document.getElementById("kpi-hot-value").textContent = p.hot;
  document.getElementById("kpi-hot-delta").textContent = p.hotDelta;
  document.getElementById("kpi-hot-note").textContent = p.ratioText;

  document.getElementById("kpi-total-value").textContent = totalLeads;
  document.getElementById("kpi-total-share").textContent = `${formatRu(hotShare)} % горячие`;
  document.getElementById("kpi-total-note").textContent = `По текущей воронке: ~${formatRu(expectedPayments)} полных оплат в день`;

  document.querySelectorAll(".js-period-name").forEach((el) => {
    el.textContent = p.label;
  });

  document.querySelectorAll("[data-period]").forEach((btn) => {
    const active = btn.dataset.period === state.period;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });

  renderDynamicsChart();
  renderFunnel();
  renderScenario();
}

function renderDynamicsChart() {
  const container = document.getElementById("dynamics-chart");
  const maxVal = 690;

  const colsHtml = CHART_COLUMNS.map((col) => {
    const warmHeight = Math.max(8, Math.round((col.warm / maxVal) * 136));
    const hotHeight = col.hot !== null ? Math.max(6, Math.round((col.hot / maxVal) * 136)) : 0;
    const isSelected = col.clickable && col.key === state.period;
    const isMuted = col.clickable && col.key !== state.period;

    const tag = col.clickable ? "button" : "div";
    const extraAttrs = col.clickable
      ? `type="button" data-chart-period="${col.key}" aria-label="Выбрать период: ${col.label}"`
      : "";
    const cls = col.clickable
      ? `chart-col chart-col--clickable ${isSelected ? "is-selected" : ""}`
      : "chart-col chart-col--peak";

    return `
      <${tag} class="${cls}" ${extraAttrs}>
        <div class="bars-pair">
          <div class="bar-wrap">
            <span class="bar-val">${col.warm}</span>
            <div class="bar bar--warm ${isMuted ? "bar--muted" : ""}" style="height: ${warmHeight}px"></div>
          </div>
          ${
            col.hot !== null
              ? `<div class="bar-wrap">
                  <span class="bar-val">${col.hot}</span>
                  <div class="bar bar--hot ${isMuted ? "bar--muted" : ""}" style="height: ${hotHeight}px"></div>
                </div>`
              : ""
          }
        </div>
        <span class="chart-axis-label">${col.label}</span>
      </${tag}>
    `;
  }).join("");

  container.innerHTML = `<div class="bar-chart-grid">${colsHtml}</div>`;

  container.querySelectorAll("[data-chart-period]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.period = btn.dataset.chartPeriod;
      renderPeriod();
    });
  });
}

function renderFunnel() {
  const f = FUNNEL_DATA[state.funnel];
  const p = PERIOD_DATA[state.period];
  const isHot = state.funnel === "hot";
  const dailyBase = isHot ? p.hot : p.warm;
  const dailyPaid = dailyBase * (f.finalRate / 100);

  const badgeEl = document.getElementById("funnel-badge");
  badgeEl.textContent = f.badge;
  badgeEl.classList.toggle("funnel-tag--hot", isHot);

  document.getElementById("funnel-title").textContent = f.title;
  document.getElementById("funnel-final-rate").textContent = `${f.finalRate} %`;
  document.getElementById("funnel-daily-volume").textContent = `${dailyBase} → ~${formatRu(dailyPaid)} оплат`;
  document.getElementById("funnel-insight").textContent = f.insight;

  const stagesEl = document.getElementById("funnel-stages");
  stagesEl.innerHTML = f.stages
    .map((stage, idx) => {
      const prev = idx > 0 ? f.stages[idx - 1].per100 : null;
      const stepConv = prev ? ` · ${Math.round((stage.per100 / prev) * 100)} % от пред. этапа` : "";
      const dailyCount = formatRu((dailyBase * stage.per100) / 100);
      return `
        <div class="funnel-step">
          <div class="funnel-step-head">
            <span class="funnel-step-title">${stage.label}</span>
            <span class="funnel-step-stats">
              <strong>${stage.per100} из 100</strong> (${stage.per100} %)${stepConv} · ~${dailyCount}/день в ${p.label.toLowerCase().replace("ь", "е").replace("й", "е")}
            </span>
          </div>
          <div class="funnel-bar-track">
            <div class="funnel-bar-fill ${isHot ? "funnel-bar-fill--hot" : ""}" style="width: ${stage.per100}%"></div>
          </div>
        </div>
      `;
    })
    .join("");

  document.querySelectorAll("[data-funnel]").forEach((btn) => {
    const active = btn.dataset.funnel === state.funnel;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
}

function renderScenario() {
  const n = state.shiftSize;
  const p = PERIOD_DATA[state.period];
  const hoursPerPerson = WORKLOAD_HOURS_PER_DAY / n;
  const utilPct = (hoursPerPerson / USEFUL_HOURS_PER_MANAGER) * 100;

  const warmPerManager = p.warm / n;
  const hotPerManager = p.hot / n;
  const totalPerManager = warmPerManager + hotPerManager;

  const headcount52 = Math.ceil((n * 7) / 5);
  const headcount61 = Math.ceil((n * 7) / 6);
  const headcountReserve = Math.ceil(headcount52 * 1.15);

  let statusKey = "balance";
  let statusText = "Баланс";
  let verdictTitle = "Расчётный рабочий баланс";
  let verdictDesc =
    n === 7
      ? "Закрывает 48 ч потока в обычный день при 98 % загрузки. Для 64 % вечерних заявок минимум 5 из 7 смен нужны в 14:00–23:00."
      : "Комфортная нагрузка 6,0 ч/чел. с небольшим буфером на длинные диалоги и вечерний наплыв заявок.";

  if (n <= 6) {
    statusKey = "deficit";
    statusText = "Дефицит";
    verdictTitle = "Перегрузка и срыв SLA";
    verdictDesc = `Нехватка ${formatRu(WORKLOAD_HOURS_PER_DAY - n * 7)} полезных ч/день. Менеджеры работают сверх 7-часовой нормы — вечерние горячие заявки снова уйдут в очередь.`;
  } else if (n >= 9) {
    statusKey = "reserve";
    statusText = "Резерв";
    verdictTitle = "Запас под пики и отпуска";
    verdictDesc = `В обычный день есть ${formatRu(n * 7 - WORKLOAD_HOURS_PER_DAY)} ч резерва: удобно закрывать отпуска, болезни, обучение и всплески запуска до 420–690 лидов.`;
  }

  document.getElementById("slider-value-display").textContent = `${n} чел.`;
  document.getElementById("shift-slider").value = String(n);

  const badge = document.getElementById("scenario-status-badge");
  badge.textContent = statusText;
  badge.className = `status-badge status-badge--${statusKey}`;

  document.getElementById("res-hours-per-person").textContent = `${formatRu(hoursPerPerson)} ч / день`;
  document.getElementById("res-util-pct").textContent = `${Math.round(utilPct)} % от нормы 7 полезных часов`;

  const utilBar = document.getElementById("res-util-bar");
  utilBar.style.width = `${Math.min(100, Math.round(utilPct))}%`;
  utilBar.className = `util-fill util-fill--${statusKey}`;

  document.getElementById("res-leads-per-person").textContent = `${formatRu(totalPerManager)} лида`;
  document.getElementById("res-leads-breakdown").textContent = `${formatRu(warmPerManager)} тёплых + ${formatRu(hotPerManager)} горячих в день`;

  document.getElementById("res-headcount-52").textContent = `${headcount52} чел. (5/2)`;
  document.getElementById("res-headcount-reserve").textContent = `${headcount61} чел. при 6/1 · с резервом +15 %: ${headcountReserve} чел.`;

  const verdictBox = document.getElementById("res-verdict-box");
  verdictBox.className = `result-box result-box--verdict ${statusKey !== "balance" ? `result-box--${statusKey}` : ""}`;
  document.getElementById("res-verdict-title").textContent = verdictTitle;
  document.getElementById("res-verdict-desc").textContent = verdictDesc;

  document.querySelectorAll("[data-shift]").forEach((btn) => {
    btn.classList.toggle("is-active", Number(btn.dataset.shift) === n);
  });
}

function setupModal() {
  const modal = document.getElementById("recommendation-modal");
  const openBtns = document.querySelectorAll(".js-open-recommendation");
  const closeBtn = document.getElementById("close-modal-btn");
  const closeFooterBtn = document.getElementById("close-modal-footer-btn");
  const copyBtn = document.getElementById("copy-summary-btn");

  const openModal = () => {
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    closeBtn.focus();
  };

  const closeModal = () => {
    modal.hidden = true;
    document.body.style.overflow = "";
  };

  openBtns.forEach((btn) => btn.addEventListener("click", openModal));
  closeBtn.addEventListener("click", closeModal);
  closeFooterBtn.addEventListener("click", closeModal);

  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.hidden) closeModal();
  });

  copyBtn.addEventListener("click", async () => {
    const text =
      "Переходить на собственный отдел продаж стоит поэтапно: за лето поток вырос почти вдвое (92→176 тёплых и 9→18 горячих в день), 64 % лидов приходят с 18:30 до 22:30, а аутсорсинг отвечает с медианой 8 ч 40 мин. Расчётная потребность — 7 менеджеров в смене (базовый штат при 5/2 — 10 человек, при 6/1 — 9, с резервом на отпуска, болезни и пики — 12 человек). Оптимально начать с вечерней мини-команды на горячие заявки и за 4–6 недель полностью заменить подрядчика.";
    try {
      await navigator.clipboard.writeText(text);
      copyBtn.textContent = "Вывод скопирован";
      setTimeout(() => {
        copyBtn.textContent = "Скопировать краткий вывод";
      }, 2200);
    } catch {
      copyBtn.textContent = "Скопируйте вручную из окна";
    }
  });
}

function init() {
  document.querySelectorAll("[data-period]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.period = btn.dataset.period;
      renderPeriod();
    });
  });

  document.querySelectorAll("[data-funnel]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.funnel = btn.dataset.funnel;
      renderFunnel();
    });
  });

  const slider = document.getElementById("shift-slider");
  slider.addEventListener("input", (e) => {
    state.shiftSize = Number(e.target.value);
    renderScenario();
  });

  document.querySelectorAll("[data-shift]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.shiftSize = Number(btn.dataset.shift);
      renderScenario();
    });
  });

  setupModal();
  renderPeriod();
}

init();
