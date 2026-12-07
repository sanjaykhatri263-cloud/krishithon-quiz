/* KRISHITHON 2026 — Grape & Onion labs.
 * Interactive, animated teaching visualisations. Self-contained: it adds its own
 * screens and entry buttons and does not touch the quiz engine.
 * The models are simplified illustrations, not agronomic advice; the on-screen
 * notes say so and point to local experts.
 */
(() => {
  "use strict";

  // ---------------------------------------------------------------- helpers
  const MR_DIGITS = ["०", "१", "२", "३", "४", "५", "६", "७", "८", "९"];
  const toMr = (value) => String(value).replace(/\d/g, (d) => MR_DIGITS[Number(d)]);
  const esc = (value) => String(value).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  const mix = (a, b, t) => {
    const from = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
    const to = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
    return "#" + from.map((v, i) => Math.round(v + (to[i] - v) * clamp(t)).toString(16).padStart(2, "0")).join("");
  };
  const rnd = (i) => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
  const sfx = (kind) => { if (window.KrishiEventSfx) window.KrishiEventSfx.cue(kind); };
  const DAY = 86400000;
  const f1 = (v) => v.toFixed(1);

  function leafPath(x, y, theta, len, width) {
    const c = Math.cos(theta), s = Math.sin(theta);
    const tx = x + c * len, ty = y + s * len;
    const mx = x + c * len * 0.5, my = y + s * len * 0.5;
    const px = -s * width, py = c * width;
    return `M${f1(x)} ${f1(y)} Q${f1(mx + px)} ${f1(my + py)} ${f1(tx)} ${f1(ty)} ` +
           `Q${f1(mx - px)} ${f1(my - py)} ${f1(x)} ${f1(y)} Z`;
  }

  // ---------------------------------------------------------------- UI pieces
  const slider = (id, label, min, max, step, value) => `
    <label class="lab-slider" for="${id}">
      <span class="lab-slider-label">${label} <strong id="${id}-out"></strong></span>
      <input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${value}" />
    </label>`;

  const select = (id, label, options, value) => `
    <div class="lab-field">
      <label class="lab-field-label" for="${id}">${label}</label>
      <select id="${id}">${options.map(([v, t]) =>
        `<option value="${esc(v)}"${String(v) === String(value) ? " selected" : ""}>${esc(t)}</option>`).join("")}</select>
    </div>`;

  const meter = (id, label) => `
    <div class="lab-meter">
      <div class="lab-meter-head"><span>${label}</span><strong class="lab-meter-lvl" id="${id}-lvl">—</strong></div>
      <div class="lab-meter-track"><div class="lab-meter-fill" id="${id}-fill"></div></div>
      <p class="lab-meter-note" id="${id}-note"></p>
    </div>`;

  const num = (root, id) => Number(root.querySelector("#" + id).value);
  const out = (root, id, text) => { const el = root.querySelector("#" + id + "-out"); if (el) el.textContent = text; };
  const setText = (root, id, text) => { const el = root.querySelector("#" + id); if (el) el.textContent = text; };

  function setMeter(root, id, value, note) {
    const level = value < 0.33 ? "low" : value < 0.66 ? "mid" : "high";
    const label = { low: "कमी", mid: "मध्यम", high: "जास्त" }[level];
    const fill = root.querySelector("#" + id + "-fill");
    fill.style.width = Math.round(clamp(value) * 100) + "%";
    fill.className = "lab-meter-fill" + (level === "low" ? "" : " " + level);
    const lvl = root.querySelector("#" + id + "-lvl");
    lvl.textContent = label;
    lvl.className = "lab-meter-lvl " + level;
    setText(root, id + "-note", note);
  }

  // ================================================================ GRAPE
  const GRAPE_STAGES = [
    { from: 0, short: "छाटणी", name: "छाटणी (Pruning)",
      text: "जुन्या काड्या छाटल्या जातात आणि पुढील हंगामासाठी काड्यांवर ठराविक डोळे (buds) ठेवले जातात." },
    { from: 22, short: "फुटवा", name: "फुटवा (Bud break)",
      text: "डोळ्यांतून नवीन कोंब व पाने बाहेर पडतात. या काळात वेलीची पाणी व पोषणाची गरज वाढते." },
    { from: 55, short: "फुलोरा", name: "फुलोरा (Flowering)",
      text: "घडांवर लहान फुले येतात. या काळात सततच्या पावसामुळे फुलगळ व रोगांचा धोका वाढतो." },
    { from: 75, short: "फळधारणा", name: "फळधारणा (Fruit set)",
      text: "फुलांचे रूपांतर लहान हिरव्या मण्यांत होते. चांगली मणी-धारणा हे उत्पादनाचे मूळ आहे." },
    { from: 100, short: "रंग बदल", name: "मणी वाढ व रंग बदल (Veraison)",
      text: "मणी वाढून रंग बदलू लागतात; साखर वाढते आणि आम्लता कमी होते." },
    { from: 118, short: "काढणी", name: "काढणीची योग्य वेळ (Harvest)",
      text: "साखर (ब्रिक्स), आकार व बाजाराची मानके पाहून काढणीचा योग्य काळ ठरवला जातो." }
  ];

  function renderVine(svg, day) {
    const leafy = clamp((day - 22) / 50);
    const flowering = clamp((day - 55) / 12) * (1 - clamp((day - 82) / 10));
    const berry = clamp((day - 75) / 25);
    const size = clamp((day - 75) / 40);
    const ripe = clamp((day - 100) / 18);
    const harvest = day >= 118;
    const berryColour = mix("#a3e635", "#f59e0b", ripe);
    const prevLeaves = Number(svg.dataset.leaves || 0);
    const leaves = Math.round(leafy * 58);
    const p = [];
    p.push('<defs><linearGradient id="gcSky" x1="0" y1="0" x2="0" y2="1">' +
           '<stop offset="0" stop-color="#0b1330"/><stop offset="1" stop-color="#1e3a8a"/></linearGradient></defs>');
    p.push('<rect width="640" height="330" rx="14" fill="url(#gcSky)"/>');
    p.push(`<circle cx="560" cy="58" r="26" fill="#fde68a" opacity="${(0.35 + 0.45 * leafy).toFixed(2)}"/>`);
    p.push('<rect y="262" width="640" height="68" fill="#0f2a1a"/>');
    // trellis posts and wires
    p.push('<line x1="90" y1="262" x2="90" y2="92" stroke="#8b5e34" stroke-width="8" stroke-linecap="round"/>');
    p.push('<line x1="550" y1="262" x2="550" y2="92" stroke="#8b5e34" stroke-width="8" stroke-linecap="round"/>');
    p.push('<line x1="90" y1="112" x2="550" y2="112" stroke="#cbd5e1" stroke-width="2"/>');
    p.push('<line x1="90" y1="150" x2="550" y2="150" stroke="#cbd5e1" stroke-width="2"/>');
    // trunk and canes
    p.push('<path d="M320 262 C318 220 322 170 320 112" stroke="#7c4a1d" stroke-width="10" fill="none" stroke-linecap="round"/>');
    p.push('<path d="M320 112 L110 112 M320 112 L530 112" stroke="#8b5e34" stroke-width="5" stroke-linecap="round"/>');
    // canopy leaves (new ones pop in)
    for (let i = 0; i < leaves; i++) {
      const x = 110 + rnd(i) * 420;
      const y = 40 + rnd(i + 99) * 100;
      const theta = rnd(i + 7) * Math.PI * 2;
      const len = 28 + rnd(i + 3) * 12;
      const cls = i >= prevLeaves ? ' class="lab-leaf"' : "";
      p.push(`<path${cls} d="${leafPath(x, y, theta, len, 9)}" fill="${mix("#15803d", "#4ade80", rnd(i + 5))}" opacity="0.92"/>`);
    }
    // flower and berry clusters hang from the lower wire
    if (day >= 55) {
      [200, 320, 440].forEach((cx) => {
        const hang = 36 + 30 * berry;
        p.push(`<line x1="${cx}" y1="150" x2="${cx}" y2="${f1(150 + hang)}" stroke="#4d7c0f" stroke-width="2"/>`);
        for (let k = 0; k < 15; k++) {
          const row = Math.floor(k / 3), col = (k % 3) - 1;
          const x = cx + col * (7 + row * 3) + (row % 2 ? 2 : 0);
          const y = 162 + row * (hang / 5.4);
          if (berry < 0.05) {
            if (flowering > 0.05) p.push(`<circle cx="${f1(x)}" cy="${f1(y)}" r="2.8" fill="#fef9c3" opacity="${flowering.toFixed(2)}"/>`);
          } else {
            const r = 2.2 + 3.4 * size;
            p.push(`<circle class="lab-berry" cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${berryColour}" stroke="#78350f" stroke-opacity="0.25"/>`);
          }
        }
        if (harvest) {
          p.push(`<ellipse class="lab-pulse" cx="${cx}" cy="${f1(150 + hang / 2)}" rx="36" ry="${f1(hang / 2 + 14)}" fill="none" stroke="#ffbe0b" stroke-width="2" stroke-dasharray="5 6"/>`);
        }
      });
    }
    svg.innerHTML = p.join("");
    svg.dataset.leaves = String(leaves);
  }

  const grapeCycle = {
    icon: "🌱", title: "वर्षचक्र",
    html: `
      <div class="lab-split">
        <div class="lab-visual"><svg class="lab-svg" id="gc-svg" viewBox="0 0 640 330" role="img" aria-label="छाटणीनंतर द्राक्ष वेलीची वाढ"></svg></div>
        <div class="lab-panel">
          ${slider("gc-day", "छाटणीनंतरचे दिवस", 0, 130, 1, 60)}
          <span class="lab-pill" id="gc-stage">—</span>
          <p class="lab-text" id="gc-text"></p>
          <div class="lab-timeline" id="gc-timeline"></div>
          <p class="lab-meter-note">टीप: दिवसांचे आकडे सरासरी अंदाज आहेत. वाण, हवामान आणि छाटणीच्या तारखेनुसार ते बदलतात.</p>
        </div>
      </div>`,
    setup(root) {
      const svg = root.querySelector("#gc-svg");
      root.querySelector("#gc-timeline").innerHTML =
        GRAPE_STAGES.map((s, i) => `<span class="lab-tl-seg" data-i="${i}">${s.short}</span>`).join("");
      return () => {
        const day = num(root, "gc-day");
        out(root, "gc-day", toMr(day) + " दिवस");
        const idx = GRAPE_STAGES.reduce((acc, s, i) => (day >= s.from ? i : acc), 0);
        setText(root, "gc-stage", GRAPE_STAGES[idx].name);
        setText(root, "gc-text", GRAPE_STAGES[idx].text);
        root.querySelectorAll(".lab-tl-seg").forEach((el) => {
          const i = Number(el.dataset.i);
          el.classList.toggle("current", i === idx);
          el.classList.toggle("passed", i < idx);
        });
        renderVine(svg, day);
      };
    }
  };

  function pruneZone(n) {
    if (n < 6) return ["कमी भार", "वेल फार जोमदार होऊ शकते आणि उत्पादन कमी मिळेल."];
    if (n < 8) return ["थोडा कमी भार", "उत्पादन थोडे कमी, पण वेलीवर ताण कमी."];
    if (n <= 12) return ["संतुलित पट्टा (उदाहरण)", "उत्पादन व वेलीची ताकद यांचा समतोल. प्रत्यक्ष संख्या बागेच्या निरीक्षणावरून ठरवा."];
    if (n <= 14) return ["जास्त भार", "घड व मणी लहान होऊ शकतात, साखर कमी होऊ शकते आणि पुढील फुटवा कमजोर होण्याचा धोका."];
    return ["अति भार", "वेलीवर खूप ताण; पुढील हंगामावर परिणाम होईल."];
  }

  function renderPruning(shears, plant, n) {
    const cut = 100 + (n - 1) * 30 + 18;
    const parts = [];
    parts.push('<rect width="640" height="260" rx="14" fill="#070d24"/>');
    parts.push('<line x1="60" y1="150" x2="600" y2="150" stroke="#78350f" stroke-width="10" stroke-linecap="round" opacity="0.5"/>');
    parts.push(`<line x1="${cut}" y1="150" x2="600" y2="150" stroke="#475569" stroke-width="10" stroke-dasharray="4 8" stroke-linecap="round"/>`);
    for (let i = 0; i < 16; i++) {
      const x = 100 + i * 30;
      const kept = i < n;
      if (kept) {
        parts.push(`<path d="${leafPath(x, 136, -Math.PI / 2 + (rnd(i) - 0.5) * 0.9, 34, 8)}" fill="#22c55e" opacity="0.9"/>`);
      }
      parts.push(`<circle class="lab-bud" cx="${x}" cy="142" r="8" fill="${kept ? "#fde047" : "#475569"}" opacity="${kept ? 1 : 0.45}"/>`);
    }
    plant.innerHTML = parts.join("");
    shears.style.transform = `translate(${cut}px, 150px)`;
  }

  const grapePrune = {
    icon: "✂️", title: "छाटणी सिम्युलेटर",
    html: `
      <div class="lab-split">
        <div class="lab-visual">
          <svg class="lab-svg" id="gp-svg" viewBox="0 0 640 260" role="img" aria-label="काडीवरील डोळे आणि छाटणीची जागा">
            <g id="gp-plant"></g>
            <g id="gp-shears" class="lab-shears" style="transform: translate(0px, 150px)">
              <circle cx="-14" cy="-14" r="5" fill="none" stroke="#fde047" stroke-width="2.5"/>
              <circle cx="-14" cy="14" r="5" fill="none" stroke="#fde047" stroke-width="2.5"/>
              <path d="M-8 -8 L14 10 M-8 8 L14 -10" stroke="#f8fafc" stroke-width="3" stroke-linecap="round"/>
            </g>
          </svg>
        </div>
        <div class="lab-panel">
          ${slider("gp-buds", "प्रति काडी ठेवलेले डोळे", 2, 16, 1, 10)}
          <div class="lab-readout">
            <div>अंदाजे घड / काडी (नमुना)<strong id="gp-clusters">—</strong></div>
            <div>भार-पट्टा<strong id="gp-zone">—</strong></div>
          </div>
          ${meter("gp-load", "वेलीवरील भार")}
          <p class="lab-text" id="gp-note"></p>
        </div>
      </div>`,
    setup(root) {
      const plant = root.querySelector("#gp-plant");
      const shears = root.querySelector("#gp-shears");
      return () => {
        const n = num(root, "gp-buds");
        out(root, "gp-buds", toMr(n) + " डोळे");
        renderPruning(shears, plant, n);
        setText(root, "gp-clusters", toMr(Math.round(n * 0.8)));
        const [zone, note] = pruneZone(n);
        setText(root, "gp-zone", zone);
        setText(root, "gp-note", note);
        setMeter(root, "gp-load", clamp((n - 2) / 14), note);
      };
    }
  };

  const grapeDisease = {
    icon: "🔬", title: "रोग-जोखीम मीटर",
    html: `
      <div class="lab-split">
        <div class="lab-visual"><svg class="lab-svg" id="gd-svg" viewBox="0 0 640 260" role="img" aria-label="पानावरील रोग-लक्षणे"></svg></div>
        <div class="lab-panel">
          ${slider("gd-temp", "तापमान (°C)", 10, 36, 1, 24)}
          ${slider("gd-rh", "आर्द्रता (%)", 30, 100, 1, 85)}
          ${slider("gd-wet", "पानावर ओलावा टिकण्याचा कालावधी (तास)", 0, 24, 1, 8)}
          ${meter("gd-down", "केवडा (Downy mildew)")}
          ${meter("gd-pow", "भुरी (Powdery mildew)")}
        </div>
      </div>`,
    setup(root) {
      const svg = root.querySelector("#gd-svg");
      return () => {
        const T = num(root, "gd-temp"), RH = num(root, "gd-rh"), W = num(root, "gd-wet");
        out(root, "gd-temp", toMr(T) + " °C");
        out(root, "gd-rh", toMr(RH) + " %");
        out(root, "gd-wet", toMr(W) + " तास");
        const tempDown = T < 10 ? 0 : T < 18 ? (T - 10) / 8 : T <= 26 ? 1 : T <= 32 ? (32 - T) / 6 : 0;
        const down = tempDown * clamp(W / 8) * (0.5 + 0.5 * clamp((RH - 70) / 20));
        const tempPow = T < 15 ? 0 : T < 20 ? (T - 15) / 5 : T <= 30 ? 1 : clamp((35 - T) / 5);
        const humPow = RH < 40 ? 0.4 : RH <= 80 ? 1 : Math.max(0.3, 1 - (RH - 80) / 20);
        const pow = tempPow * humPow * (W > 6 ? 0.5 : 1);
        setMeter(root, "gd-down", down,
          down < 0.33 ? "सध्या धोका कमी. नियमित निरीक्षण ठेवा."
          : down < 0.66 ? "पानावरील ओलावा व तापमान अनुकूल. पानांची खालची बाजू तपासा आणि स्थानिक तज्ज्ञांचा सल्ला घ्या."
          : "केवडा वाढण्यास पोषक परिस्थिती. तातडीने तज्ज्ञांचा सल्ला घ्या; उपाय फक्त लेबल-सूचनांनुसार करा.");
        setMeter(root, "gd-pow", pow,
          pow < 0.33 ? "सध्या भुरीचा धोका कमी."
          : pow < 0.66 ? "हवामान भुरीस अनुकूल आहे. पानांवर पांढरी पावडर दिसते का ते तपासा."
          : "भुरीसाठी पोषक परिस्थिती. लवकर तज्ज्ञांचा सल्ला घ्या आणि नियोजित व्यवस्थापन करा.");
        const parts = [];
        parts.push('<rect width="640" height="260" rx="14" fill="#070d24"/>');
        parts.push('<path d="M320 40 C380 30 440 70 440 140 C440 210 380 240 320 232 C260 240 200 210 200 140 C200 70 260 30 320 40 Z" fill="#15803d" stroke="#14532d" stroke-width="3"/>');
        parts.push('<path d="M320 52 L320 226 M320 110 L260 80 M320 110 L380 80 M320 160 L256 136 M320 160 L384 136" stroke="#86efac" stroke-width="2" fill="none" opacity="0.7"/>');
        const nDown = Math.round(down * 16), nPow = Math.round(pow * 10);
        for (let i = 0; i < nDown; i++) {
          parts.push(`<circle class="lab-spot" cx="${f1(220 + rnd(i) * 200)}" cy="${f1(70 + rnd(i + 40) * 140)}" r="${f1(5 + rnd(i + 9) * 5)}" fill="#fde047" opacity="0.85"/>`);
        }
        for (let i = 0; i < nPow; i++) {
          parts.push(`<ellipse class="lab-spot" cx="${f1(230 + rnd(i + 70) * 180)}" cy="${f1(80 + rnd(i + 90) * 120)}" rx="${f1(12 + rnd(i + 11) * 8)}" ry="${f1(9 + rnd(i + 13) * 5)}" fill="#e5e7eb" opacity="0.55"/>`);
        }
        parts.push('<text x="320" y="252" text-anchor="middle" fill="#94a3b8" font-size="14">पान — पिवळे ठिपके: केवडा · पांढरी पावडर: भुरी</text>');
        svg.innerHTML = parts.join("");
      };
    }
  };

  // ================================================================ ONION
  const LAT = 20.0; // approximate Nashik latitude (illustrative)
  const THRESHOLD = { short: 11.5, long: 13.5 }; // day-length (hours) that triggers bulbing, illustrative
  const MONTHS = ["जानेवारी", "फेब्रुवारी", "मार्च", "एप्रिल", "मे", "जून",
                  "जुलै", "ऑगस्ट", "सप्टेंबर", "ऑक्टोबर", "नोव्हेंबर", "डिसेंबर"];

  function dayOfYear(date) {
    return Math.floor((date - new Date(date.getFullYear(), 0, 0)) / DAY);
  }

  function dayLength(date) {
    const decl = 23.44 * Math.PI / 180 * Math.sin(2 * Math.PI * (284 + dayOfYear(date)) / 365);
    const lat = LAT * Math.PI / 180;
    const x = clamp(-Math.tan(lat) * Math.tan(decl), -1, 1);
    return (24 / Math.PI) * Math.acos(x);
  }

  function renderOnionPlant(svg, leaves, progress, bend) {
    const prev = Number(svg.dataset.leaves || 0);
    const base = [200, 230];
    const p = [];
    p.push('<rect width="640" height="300" rx="14" fill="#070d24"/>');
    p.push('<rect y="232" width="640" height="68" rx="0" fill="#3f2a1d"/>');
    p.push('<line x1="0" y1="232" x2="640" y2="232" stroke="#78350f" stroke-width="2"/>');
    for (let k = 0; k < leaves; k++) {
      const a = leaves === 1 ? 0 : -38 + (76 * k) / (leaves - 1);
      const lean = a * (1 + 1.1 * bend) * Math.PI / 180;
      const theta = -Math.PI / 2 + lean;
      const len = 120 + rnd(k) * 16;
      const cls = k >= prev ? ' class="lab-leaf"' : "";
      p.push(`<path${cls} d="${leafPath(base[0], base[1], theta, len, 11)}" fill="${mix("#166534", "#65a30d", rnd(k + 2))}" opacity="0.95"/>`);
    }
    // bulb cross-section, grows with progress
    const R = 16 + 74 * progress;
    const cx = 520, cy = 150;
    const bulbFill = mix("#f5e8ff", "#c084fc", progress * 0.6);
    const ry = R * 0.92, neckY = cy - ry - R * 0.2;
    p.push(`<path d="M${cx - R * 0.2} ${f1(cy - ry * 0.85)} L${cx} ${f1(neckY)} L${cx + R * 0.2} ${f1(cy - ry * 0.85)} Z" fill="${bulbFill}" stroke="#7e22ce" stroke-width="2"/>`);
    p.push(`<ellipse cx="${cx}" cy="${cy}" rx="${f1(R)}" ry="${f1(ry)}" fill="${bulbFill}" stroke="#7e22ce" stroke-width="2"/>`);
    [0.78, 0.56, 0.34].forEach((k, i) => {
      p.push(`<ellipse cx="${cx}" cy="${cy}" rx="${f1(R * k)}" ry="${f1(ry * k)}" fill="none" stroke="#a855f7" stroke-width="1.5" opacity="${0.5 - i * 0.1}"/>`);
    });
    p.push(`<text x="${cx}" y="${f1(cy + ry + 22)}" text-anchor="middle" fill="#e2e8f0" font-size="14">कंद (आडवा छेद)</text>`);
    p.push(`<text x="200" y="262" text-anchor="middle" fill="#fde68a" font-size="14">पाने व मुळे</text>`);
    svg.innerHTML = p.join("");
    svg.dataset.leaves = String(leaves);
  }

  function renderDayChart(svg, plantDoy, currentDoy, currentDl, thr) {
    const xOf = (doy) => 30 + ((doy - 1) / 364) * 590;
    const yOf = (h) => 118 - ((h - 9) / 6) * 100;
    const pts = [];
    for (let doy = 1; doy <= 365; doy += 3) {
      const dl = dayLength(new Date(2026, 0, doy));
      pts.push(`${f1(xOf(doy))},${f1(yOf(dl))}`);
    }
    const p = [];
    p.push('<rect width="640" height="150" rx="14" fill="#070d24"/>');
    p.push(`<line x1="${f1(xOf(1))}" y1="${f1(yOf(9))}" x2="${f1(xOf(365))}" y2="${f1(yOf(9))}" stroke="#334155"/>`);
    [11.5, 13.5].forEach((h) => {
      const sel = Math.abs(h - thr) < 0.01;
      p.push(`<line x1="30" y1="${f1(yOf(h))}" x2="620" y2="${f1(yOf(h))}" stroke="${sel ? "#ffbe0b" : "#64748b"}" stroke-dasharray="6 6" stroke-width="${sel ? 2 : 1}"/>`);
      p.push(`<text x="36" y="${f1(yOf(h) - 5)}" text-anchor="start" fill="${sel ? "#ffbe0b" : "#94a3b8"}" font-size="11">${toMr(h)} तास</text>`);
    });
    p.push(`<polyline points="${pts.join(" ")}" fill="none" stroke="#00f5d4" stroke-width="2.5"/>`);
    p.push(`<line x1="${f1(xOf(plantDoy))}" y1="14" x2="${f1(xOf(plantDoy))}" y2="128" stroke="#f472b6" stroke-dasharray="3 4"/>`);
    p.push(`<circle cx="${f1(xOf(currentDoy))}" cy="${f1(yOf(currentDl))}" r="6" fill="#ffbe0b" stroke="#060a1c" stroke-width="2"/>`);
    [1, 3, 5, 7, 9, 11].forEach((m) => {
      p.push(`<text x="${f1(xOf(1 + (m - 1) * 30.4))}" y="144" text-anchor="middle" fill="#94a3b8" font-size="11">${toMr(m)}</text>`);
    });
    svg.innerHTML = p.join("");
  }

  const onionGrowth = {
    icon: "🌱", title: "बल्ब वाढ व दिवस-लांबी",
    html: `
      <div class="lab-split">
        <div class="lab-visual">
          <svg class="lab-svg" id="og-svg" viewBox="0 0 640 300" role="img" aria-label="कांद्याचे रोप आणि कंद"></svg>
          <svg class="lab-svg" id="og-chart" viewBox="0 0 640 150" role="img" aria-label="वर्षभरातील दिवसाची लांबी" style="margin-top:10px"></svg>
        </div>
        <div class="lab-panel">
          ${select("og-variety", "वाणाचा प्रकार", [["short", "लघु-दिवस (short-day) वाण"], ["long", "दीर्घ-दिवस (long-day) वाण"]], "short")}
          ${select("og-month", "लागवडीचा महिना", MONTHS.map((m, i) => [i + 1, m]), 12)}
          ${slider("og-days", "लागवडीनंतरचे दिवस", 0, 150, 1, 100)}
          <div class="lab-readout">
            <div>सध्याची तारीख<strong id="og-date">—</strong></div>
            <div>दिवसाची लांबी<strong id="og-dl">—</strong></div>
            <div>वाणाचा उंबरठा<strong id="og-thr">—</strong></div>
            <div>कंद-निर्मिती<strong id="og-status">—</strong></div>
          </div>
          <p class="lab-text" id="og-note"></p>
        </div>
      </div>`,
    setup(root) {
      const svg = root.querySelector("#og-svg");
      const chart = root.querySelector("#og-chart");
      return () => {
        const variety = root.querySelector("#og-variety").value;
        const month = Number(root.querySelector("#og-month").value);
        const days = num(root, "og-days");
        out(root, "og-days", toMr(days) + " दिवस");
        const plant = new Date(2026, month - 1, 15);
        const thr = THRESHOLD[variety];
        let start = null;
        for (let d = 0; d <= days; d++) {
          if (dayLength(new Date(plant.getTime() + d * DAY)) >= thr) { start = d; break; }
        }
        const progress = start === null ? 0 : clamp((days - start) / 45);
        const bend = clamp((progress - 0.8) / 0.2);
        const leaves = Math.min(10, 1 + Math.floor(days / 9));
        const current = new Date(plant.getTime() + days * DAY);
        const dl = dayLength(current);
        renderOnionPlant(svg, leaves, progress, bend);
        renderDayChart(chart, dayOfYear(plant), dayOfYear(current), dl, thr);
        setText(root, "og-date", toMr(current.getDate()) + " " + MONTHS[current.getMonth()]);
        setText(root, "og-dl", toMr(f1(dl)) + " तास");
        setText(root, "og-thr", toMr(f1(thr)) + " तास");
        let status;
        if (start === null) {
          status = "अजून नाही";
        } else {
          const s = new Date(plant.getTime() + start * DAY);
          status = "सुरू: " + toMr(s.getDate()) + " " + MONTHS[s.getMonth()];
        }
        setText(root, "og-status", status);
        setText(root, "og-note", start === null
          ? "दिवसाची लांबी अजून उंबरठ्यापर्यंत पोहोचलेली नाही, म्हणून कंद सुरू झालेला नाही. पाने वाढत राहतात."
          : `दिवसाची लांबी उंबरठा ओलांडल्यावर कंद-निर्मिती सुरू होते. सध्या कंदाचा विकास सुमारे ${toMr(Math.round(progress * 100))}% आहे. पाने पिवळी पडून लोळली की काढणीचा काळ जवळ येतो.`);
      };
    }
  };

  const STORAGE_WEEKS = 24;
  function storageModel(T, RH, weeks, cured) {
    const weekly = 0.25 * Math.pow(2, (T - 15) / 12) * (RH < 65 ? 1 + (65 - RH) / 25 : 1) * (cured ? 0.6 : 1);
    const loss = weekly * weeks;
    const rot = clamp((RH - 70) / 20) * clamp((T - 15) / 15) * clamp(weeks / 12) * (cured ? 0.7 : 1);
    const sprout = clamp((T - 16) / 10) * clamp(weeks / 10) * (cured ? 0.8 : 1);
    return { weekly, loss, rot, sprout };
  }

  const onionStorage = {
    icon: "🏚️", title: "साठवण सिम्युलेटर",
    html: `
      <div class="lab-split">
        <div class="lab-visual">
          <svg class="lab-svg" id="os-svg" viewBox="0 0 640 300" role="img" aria-label="कांद्याच्या कॅरेटमधील साठवण"></svg>
        </div>
        <div class="lab-panel">
          ${slider("os-temp", "साठवण तापमान (°C)", 0, 35, 1, 15)}
          ${slider("os-rh", "सापेक्ष आर्द्रता (%)", 40, 95, 1, 70)}
          ${slider("os-weeks", "साठवण कालावधी (आठवडे)", 0, STORAGE_WEEKS, 1, 12)}
          <label class="lab-toggle"><input type="checkbox" id="os-cure" checked /> योग्य सुकवणी (क्युरिंग) केली आहे</label>
          <div class="lab-readout">
            <div>आठवड्याची वजन-घट<strong id="os-weekly">—</strong></div>
            <div>एकूण वजन-घट<strong id="os-loss">—</strong></div>
          </div>
          ${meter("os-rot", "सडण्याचा धोका")}
          ${meter("os-sprout", "अंकुरण्याचा धोका")}
        </div>
      </div>`,
    setup(root) {
      const svg = root.querySelector("#os-svg");
      const bulbs = [];
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 6; col++) bulbs.push({ x: 130 + col * 70, y: 118 + row * 40 });
      }
      const body = bulbs.map((b, i) => `
        <g class="lab-crate-bulb" id="os-b${i}">
          <circle cx="${b.x}" cy="${b.y}" r="22" fill="#f3e8ff" stroke="#a855f7" stroke-width="1.5"/>
          <circle class="lab-spot" id="os-r${i}" cx="${b.x + 6}" cy="${b.y + 6}" r="6" fill="#5b3a1a" opacity="0"/>
          <path class="lab-sprout" id="os-s${i}" d="M${b.x - 4} ${b.y - 20} l -6 -16 M${b.x} ${b.y - 21} l 0 -20 M${b.x + 4} ${b.y - 20} l 6 -16" stroke="#22c55e" stroke-width="2.5" fill="none" stroke-linecap="round" opacity="0"/>
        </g>`).join("");
      svg.innerHTML = `
        <rect width="640" height="300" rx="14" fill="#070d24"/>
        <rect x="90" y="78" width="460" height="196" rx="14" fill="none" stroke="#c08457" stroke-width="6"/>
        <g id="os-pile" class="lab-pile" style="transform-box: fill-box; transform-origin: center; transition: transform .8s ease">${body}</g>
        <text x="320" y="292" text-anchor="middle" fill="#94a3b8" font-size="13">कॅरेट: बल्बवरील डाग = सडण्याची सुरुवात · हिरवे कोंब = अंकुरण</text>`;
      return () => {
        const T = num(root, "os-temp"), RH = num(root, "os-rh"), W = num(root, "os-weeks");
        const cured = root.querySelector("#os-cure").checked;
        out(root, "os-temp", toMr(T) + " °C");
        out(root, "os-rh", toMr(RH) + " %");
        out(root, "os-weeks", toMr(W) + " आठवडे");
        const m = storageModel(T, RH, W, cured);
        setText(root, "os-weekly", toMr(f1(m.weekly)) + " %");
        setText(root, "os-loss", toMr(f1(m.loss)) + " %");
        svg.querySelector("#os-pile").style.transform = `scale(${f1(clamp(1 - m.loss / 100 * 1.2, 0.6, 1))})`;
        const rotN = Math.round(m.rot * bulbs.length), sproutN = Math.round(m.sprout * bulbs.length);
        bulbs.forEach((_, i) => {
          const bulb = svg.querySelector("#os-b" + i);
          bulb.querySelector("circle").setAttribute("fill", mix("#f3e8ff", "#c8a77a", m.rot));
          svg.querySelector("#os-r" + i).setAttribute("opacity", i < rotN ? "1" : "0");
          svg.querySelector("#os-s" + i).setAttribute("opacity", i < sproutN ? "1" : "0");
        });
        setMeter(root, "os-rot", m.rot,
          m.rot < 0.33 ? "सडण्याचा धोका कमी. नियमित तपासणी सुरू ठेवा."
          : m.rot < 0.66 ? "आर्द्रता किंवा तापमान जास्त आहे. हवा खेळती ठेवा आणि खराब कंद वेगळे करा."
          : "सडण्याचा धोका जास्त. तातडीने खराब कंद काढा, तापमान व आर्द्रता कमी करा.");
        setMeter(root, "os-sprout", m.sprout,
          m.sprout < 0.33 ? "अंकुरण्याचा धोका कमी."
          : m.sprout < 0.66 ? "तापमान अंकुरणास अनुकूल होत आहे. थंड व कोरड्या जागेत ठेवा."
          : "अंकुरण्याचा धोका जास्त. तापमान कमी करा; अंकुरण नियंत्रणाबाबत स्थानिक तज्ज्ञांचा सल्ला घ्या.");
      };
    }
  };

  function pestModel(T, RH, wet) {
    const thrips = clamp((T - 24) / 6) * clamp((70 - RH) / 30);
    const tempPB = T < 15 ? 0 : T < 20 ? (T - 15) / 5 : T <= 28 ? 1 : clamp((34 - T) / 6);
    const purple = clamp((RH - 80) / 12) * clamp(wet / 10) * tempPB;
    return { thrips, purple };
  }

  const onionPest = {
    icon: "🐛", title: "कीड-रोग अलर्ट",
    html: `
      <div class="lab-split">
        <div class="lab-visual"><svg class="lab-svg" id="op-svg" viewBox="0 0 640 300" role="img" aria-label="कांद्याच्या पानावरील फुलकिडे व करपा"></svg></div>
        <div class="lab-panel">
          ${slider("op-temp", "तापमान (°C)", 15, 38, 1, 30)}
          ${slider("op-rh", "आर्द्रता (%)", 40, 100, 1, 55)}
          ${slider("op-wet", "पानावर ओलावा टिकण्याचा कालावधी (तास)", 0, 24, 1, 2)}
          ${meter("op-thrips", "फुलकिडे (Thrips)")}
          ${meter("op-purple", "जांभळा करपा (Purple blotch)")}
          <p class="lab-text">निरीक्षण टीप: प्रत्येक आठवड्यात १० रोपांची पाने-गाभा तपासा. फुलकिडे व डागांचे प्रमाण नोंदवा. शंका असल्यास स्थानिक कृषी तज्ज्ञांचा सल्ला घ्या.</p>
        </div>
      </div>`,
    setup(root) {
      const svg = root.querySelector("#op-svg");
      return () => {
        const T = num(root, "op-temp"), RH = num(root, "op-rh"), W = num(root, "op-wet");
        out(root, "op-temp", toMr(T) + " °C");
        out(root, "op-rh", toMr(RH) + " %");
        out(root, "op-wet", toMr(W) + " तास");
        const m = pestModel(T, RH, W);
        setMeter(root, "op-thrips", m.thrips,
          m.thrips < 0.33 ? "फुलकिडे कमी. नियमित निरीक्षण ठेवा."
          : m.thrips < 0.66 ? "उष्ण व कोरडे हवामान फुलकिड्यांना पोषक. पानांच्या गाभ्यात संख्या तपासा."
          : "फुलकिड्यांचा प्रादुर्भाव वाढण्याची शक्यता. तज्ज्ञांचा सल्ला घेऊन नियोजित व्यवस्थापन करा.");
        setMeter(root, "op-purple", m.purple,
          m.purple < 0.33 ? "जांभळा करपा धोका कमी."
          : m.purple < 0.66 ? "दमट व ओलसर हवामान करप्यास अनुकूल. रात्री पानांवर जास्त वेळ ओलावा टिकू देऊ नका."
          : "करप्याचा धोका जास्त. लवकर तज्ज्ञांचा सल्ला घ्या आणि पानांची नियमित तपासणी करा.");
        const parts = [];
        parts.push('<rect width="640" height="300" rx="14" fill="#070d24"/>');
        parts.push('<path d="M320 20 C345 80 355 200 330 282 L310 282 C285 200 295 80 320 20 Z" fill="#65a30d" stroke="#3f6212" stroke-width="2"/>');
        parts.push('<path d="M320 30 L320 276" stroke="#bef264" stroke-width="2" opacity="0.6"/>');
        const nP = Math.round(m.purple * 12), nT = Math.round(m.thrips * 18);
        for (let i = 0; i < nP; i++) {
          parts.push(`<ellipse class="lab-spot" cx="${f1(302 + rnd(i + 20) * 36)}" cy="${f1(60 + rnd(i + 31) * 200)}" rx="${f1(5 + rnd(i + 3) * 4)}" ry="${f1(8 + rnd(i + 5) * 7)}" fill="#7e22ce" opacity="0.8"/>`);
        }
        for (let i = 0; i < nT; i++) {
          const cls = ["lab-thrip", "lab-thrip d2", "lab-thrip d3"][i % 3];
          parts.push(`<ellipse class="${cls}" cx="${f1(298 + rnd(i + 50) * 44)}" cy="${f1(50 + rnd(i + 60) * 220)}" rx="3" ry="2" fill="#1f2937"/>`);
        }
        parts.push('<text x="320" y="296" text-anchor="middle" fill="#94a3b8" font-size="13">जांभळे डाग = करपा · काळे ठिपके = फुलकिडे</text>');
        svg.innerHTML = parts.join("");
      };
    }
  };

  // ================================================================ QUIZ + SHELL
  const LABS = {
    grape: {
      screenId: "screenGrapeLab",
      badge: "द्राक्ष · नाशिक पट्टा",
      title: "🍇 द्राक्ष प्रयोगशाळा",
      subtitle: "वेलीचे वर्षचक्र, छाटणीचा भार आणि रोग-जोखीम — स्वतः बदल करून पहा.",
      modules: [grapeCycle, grapePrune, grapeDisease],
      check: [
        { q: "द्राक्ष वेलीच्या वर्षचक्रात फळधारणेच्या (मणी धरण्याच्या) आधी खालीलपैकी कोणता टप्पा येतो?",
          options: ["काढणी", "फुलोरा (फुले येणे)", "मणी रंग बदलणे", "काढणीनंतरची विश्रांती"], answer: 1,
          explain: "फुलोऱ्यानंतर फुलांचे रूपांतर मण्यांत होते; रंग बदल आणि काढणी त्यानंतर येतात." },
        { q: "छाटणीच्या वेळी प्रति काडी डोळे खूप जास्त ठेवल्यास सहसा काय होते?",
          options: ["मणी मोठे व गोड होतात", "भार वाढून घड व मणी लहान होऊ शकतात, साखर कमी होऊ शकते", "वेल अजिबात फुलत नाही", "काहीच फरक पडत नाही"], answer: 1,
          explain: "जास्त भारामुळे वेलीची ऊर्जा विभागली जाते; म्हणून संतुलन महत्त्वाचे असते." },
        { q: "पानांवर जास्त वेळ ओलावा टिकून तापमान मध्यम असेल तर कोणता रोग वाढण्याची शक्यता जास्त?",
          options: ["केवडा (Downy mildew)", "सूर्यप्रकाशामुळे पाने पिवळी पडणे", "माती भुसभुशीत होणे", "पाण्याअभावी पाने सुकणे"], answer: 0,
          explain: "ओलसर पाने आणि मध्यम तापमान केवड्यासाठी पोषक असतात." }
      ],
      foot: "हे सिम्युलेशन शैक्षणिक आहे; प्रत्यक्ष शेतीसाठी स्थानिक कृषी विज्ञान केंद्र (KVK), ICAR-राष्ट्रीय द्राक्ष संशोधन केंद्र (पुणे) आणि NHRDF (नाशिक) यांचा सल्ला घ्या."
    },
    onion: {
      screenId: "screenOnionLab",
      badge: "कांदा · रांगडा व रब्बी",
      title: "🧅 कांदा प्रयोगशाळा",
      subtitle: "कंद कधी सुरू होतो, साठवणीत काय होते आणि कोणते कीड-रोग वाढतात — सिम्युलेशनद्वारे समजून घ्या.",
      modules: [onionGrowth, onionStorage, onionPest],
      check: [
        { q: "कांद्याचा कंद (बल्ब) तयार होण्याची सुरुवात मुख्यत्वे कशावर अवलंबून असते?",
          options: ["फक्त पाण्याच्या प्रमाणावर", "दिवसाची लांबी (प्रकाश-कालावधी) आणि वाणाची संवेदनशीलता", "मातीचा रंग", "लागवडीची खोली एवढेच"], answer: 1,
          explain: "वाणानुसार उंबरठा वेगळा असतो; दिवस मोठे होऊन तो ओलांडला की कंद सुरू होतो." },
        { q: "साठवणीत कांदा सडण्याचा धोका कोणत्या परिस्थितीत सर्वाधिक असतो?",
          options: ["थंड, कोरडी आणि हवेशीर जागा", "जास्त आर्द्रता, उष्णता आणि हवा खेळती नसणे", "योग्य सुकवणी (क्युरिंग) झालेला कांदा", "पूर्ण अंधार आणि कोरडी हवा"], answer: 1,
          explain: "दमट व उष्ण वातावरण आणि हवेचा अभाव सडण्यास पोषक ठरतो." },
        { q: "फुलकिडे (Thrips) कोणत्या हवामानात जास्त वाढतात?",
          options: ["उष्ण व कोरडे हवामान", "सतत ओलसर व पावसाळी हवामान", "अत्यंत थंड गोठणबिंदूजवळचे तापमान", "तापमानाचा परिणाम होत नाही"], answer: 0,
          explain: "उष्ण व कोरड्या हवेत फुलकिड्यांची संख्या झपाट्याने वाढू शकते." }
      ],
      foot: "हे सिम्युलेशन शैक्षणिक आहे; प्रत्यक्ष शेतीसाठी स्थानिक कृषी विज्ञान केंद्र (KVK), ICAR-कांदा व लसूण संशोधन संचालनालय (पुणे) आणि NHRDF (नाशिक) यांचा सल्ला घ्या."
    }
  };

  function mountCheck(el, questions, labKey) {
    el.innerHTML = `<h3>🧠 झटपट तपासणी (३ प्रश्न)</h3>` + questions.map((q, qi) => `
      <div class="lab-q">
        <p>${qi + 1}. ${esc(q.q)}</p>
        <div class="lab-q-opts">${q.options.map((opt, oi) =>
          `<button type="button" class="lab-q-opt" data-q="${qi}" data-o="${oi}">${esc(opt)}</button>`).join("")}</div>
        <div class="lab-q-note" id="${labKey}-qn-${qi}"></div>
      </div>`).join("");
    el.addEventListener("click", (event) => {
      const btn = event.target.closest(".lab-q-opt");
      if (!btn || btn.disabled) return;
      const qi = Number(btn.dataset.q), oi = Number(btn.dataset.o), q = questions[qi];
      const group = el.querySelectorAll(`.lab-q-opt[data-q="${qi}"]`);
      group.forEach((b) => { b.disabled = true; });
      const ok = oi === q.answer;
      btn.classList.add(ok ? "right" : "wrong");
      group[q.answer].classList.add("right");
      el.querySelector(`#${labKey}-qn-${qi}`).textContent = (ok ? "बरोबर! " : "चूक. ") + q.explain;
      sfx(ok ? "correct" : "wrong");
    });
  }

  function buildLab(key, cfg) {
    const section = document.createElement("section");
    section.id = cfg.screenId;
    section.className = "screen";
    section.innerHTML = `
      <div class="lab-card">
        <div class="lab-top">
          <button type="button" class="btn-sm lab-back">← मुख्य स्क्रीन</button>
          <span class="lab-badge">${cfg.badge}</span>
        </div>
        <h2>${cfg.title}</h2>
        <p class="lab-subtitle">${cfg.subtitle}</p>
        <div class="lab-tabs" role="tablist">${cfg.modules.map((m, i) =>
          `<button type="button" role="tab" class="lab-tab" data-idx="${i}" aria-selected="false">${m.icon} ${m.title}</button>`).join("")}</div>
        <div class="lab-stage"></div>
        <div class="lab-check"></div>
        <p class="lab-foot">${cfg.foot}</p>
      </div>`;
    document.querySelector("main").appendChild(section);

    const stage = section.querySelector(".lab-stage");
    const tabs = [...section.querySelectorAll(".lab-tab")];
    let update = null;
    const show = (idx) => {
      const mod = cfg.modules[idx];
      tabs.forEach((t, i) => {
        const on = i === idx;
        t.classList.toggle("active", on);
        t.setAttribute("aria-selected", on ? "true" : "false");
      });
      stage.innerHTML = mod.html;
      update = mod.setup(stage);
      update();
    };
    // one input listener for the lab; it always drives whichever module is showing
    stage.addEventListener("input", () => { if (update) update(); });
    tabs.forEach((t) => t.addEventListener("click", () => show(Number(t.dataset.idx))));
    section.querySelector(".lab-back").addEventListener("click", () => goTo("screenHome"));
    mountCheck(section.querySelector(".lab-check"), cfg.check, key);

    return {
      open() {
        goTo(cfg.screenId);
        show(0);
        sfx("transition");
      }
    };
  }

  function goTo(screenId) {
    if (typeof window.showScreen === "function") {
      window.showScreen(screenId);
      return;
    }
    document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("active", s.id === screenId));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function init() {
    const host = document.getElementById("labsEntry");
    if (!host) return;
    host.innerHTML = `
      <div class="labs-entry">
        <div class="labs-entry-title">🔬 प्रयोगशाळा — खेळापूर्वी शिका (Labs)</div>
        <div class="labs-entry-grid">
          <button type="button" class="lab-entry-btn" data-lab="grape">🍇 द्राक्ष प्रयोगशाळा<small>वर्षचक्र · छाटणी · रोग-जोखीम</small></button>
          <button type="button" class="lab-entry-btn" data-lab="onion">🧅 कांदा प्रयोगशाळा<small>बल्ब वाढ · साठवण · कीड-रोग</small></button>
        </div>
      </div>`;
    const labs = {
      grape: buildLab("grape", LABS.grape),
      onion: buildLab("onion", LABS.onion)
    };
    host.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-lab]");
      if (btn && labs[btn.dataset.lab]) labs[btn.dataset.lab].open();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
