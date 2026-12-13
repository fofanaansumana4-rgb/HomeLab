const $ = (id) => document.getElementById(id);
const gb = (b) => (b / 1024 ** 3).toFixed(1) + " ГБ";
const pct = (a, b) => Math.round((100 * a) / b);
const cpuSeries = [], memSeries = [];
const MAX = 60;

const chart = new ApexCharts($("chart"), {
  chart: { type: "area", height: 260, background: "transparent", foreColor: getComputedStyle(document.body).color, animations: { enabled: false }, toolbar: { show: false }, fontFamily: "inherit" },
  series: [{ name: "CPU", data: [] }, { name: "RAM", data: [] }],
  xaxis: { type: "datetime", labels: { datetimeUTC: false } },
  yaxis: { min: 0, max: 100 },
  stroke: { curve: "smooth", width: 2 },
  dataLabels: { enabled: false },
  theme: { mode: document.documentElement.dataset.bsTheme },
  grid: { borderColor: "rgba(128,128,128,.25)" },
});
chart.render();

function dur(s) {
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  return `${d}д ${h}г ${m}хв`;
}

function esc(s) {
  const e = document.createElement("div");
  e.textContent = s;
  return e.innerHTML;
}

function setBar(id, v) {
  const el = $(id);
  el.style.width = v + "%";
}

async function tick() {
  try {
    const s = await (await fetch("api/stats")).json();
    $("conn").className = "badge bg-green-lt";
    $("conn").textContent = "онлайн";
    $("host").textContent = s.host;
    $("uptime").textContent = dur(s.uptime);
    $("load").textContent = s.load.map((x) => x.toFixed(2)).join(" ");
    $("cpus").textContent = s.cpus;
    $("cpu").textContent = s.cpu;
    setBar("cpu-bar", s.cpu);
    const mp = pct(s.mem.used, s.mem.total);
    $("mem").textContent = `${gb(s.mem.used)} / ${gb(s.mem.total)}`;
    setBar("mem-bar", mp);
    const dp = pct(s.disk.used, s.disk.total);
    $("disk").textContent = `${gb(s.disk.used)} / ${gb(s.disk.total)}`;
    setBar("disk-bar", dp);

    const t = s.time * 1000;
    cpuSeries.push([t, s.cpu]); memSeries.push([t, mp]);
    if (cpuSeries.length > MAX) { cpuSeries.shift(); memSeries.shift(); }
    chart.updateSeries([{ name: "CPU", data: cpuSeries }, { name: "RAM", data: memSeries }]);

    const tb = $("containers");
    if (s.docker === null) {
      tb.innerHTML = '<tr><td colspan="4" class="text-secondary">Docker недоступний</td></tr>';
    } else if (!s.docker.length) {
      tb.innerHTML = '<tr><td colspan="4" class="text-secondary">Контейнерів немає</td></tr>';
    } else {
      tb.innerHTML = s.docker.map((c) =>
        `<tr><td>${esc(c.name)}</td><td class="text-secondary">${esc(c.image)}</td>` +
        `<td><span class="badge ${c.state === "running" ? "bg-green-lt" : "bg-red-lt"}">${esc(c.state)}</span></td>` +
        `<td>${esc(c.status)}</td></tr>`).join("");
    }
  } catch (e) {
    $("conn").className = "badge bg-red-lt";
    $("conn").textContent = "офлайн";
  }
}

$("theme").onclick = () => {
  const h = document.documentElement;
  h.dataset.bsTheme = h.dataset.bsTheme === "dark" ? "light" : "dark";
  chart.updateOptions({ theme: { mode: h.dataset.bsTheme }, chart: { foreColor: getComputedStyle(document.body).color } });
};

tick();
setInterval(tick, 2000);
