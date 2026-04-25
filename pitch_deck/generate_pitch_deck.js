"use strict";

const fs = require("fs");
const path = require("path");
const PptxGenJS = require("pptxgenjs");

const OUTPUT_DIR = path.join(__dirname, "dist");
const OUTPUT_PATH = path.join(OUTPUT_DIR, "ClimateGuard_Hackathon_Pitch.pptx");

const COLORS = {
  navy: "081C2E",
  teal: "12B3A8",
  tealSoft: "D8F4EE",
  coral: "F76C3A",
  gold: "F4B544",
  sky: "D8EAF6",
  slate: "5B7289",
  ink: "173042",
  paper: "F7F4ED",
  white: "FFFFFF",
  border: "D8D0C3",
  green: "2F9E62",
  purple: "8E5CF0",
};

const RESULTS = {
  accuracy: 72.9,
  precision: 42.1,
  recall: 47.8,
  f1: 44.8,
  rocAuc: 80.1,
  weatherMse: 0.410,
  epochs: 23,
};

const SAMPLE_RUN = {
  probability: "0.95%",
  risk: "Low",
  caseBand: "17 - 22",
  temp: "24.68 C",
  humidity: "78.68%",
  rain: "41.43 mm",
  forecastLabels: ["Now", "W+1", "W+2", "W+3"],
  forecastPoints: [
    [0.0, 0.88],
    [1.4, 0.62],
    [2.8, 0.68],
    [4.2, 0.71],
  ],
  stocks: [
    ["GSK", "HOLD", "0.132"],
    ["MRK", "HOLD", "0.131"],
    ["PFE", "HOLD", "0.130"],
    ["JNJ", "HOLD", "0.129"],
    ["ABBV", "HOLD", "0.129"],
  ],
};

function ensureOutputDir() {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

function svgDataUri(svg) {
  return "data:image/svg+xml;base64," + Buffer.from(svg).toString("base64");
}

function heroIllustrationSvg() {
  return `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 420">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#081C2E"/>
        <stop offset="100%" stop-color="#143B4F"/>
      </linearGradient>
    </defs>
    <rect x="18" y="18" rx="28" ry="28" width="484" height="384" fill="url(#bg)"/>
    <circle cx="364" cy="134" r="78" fill="#12B3A8" opacity="0.18"/>
    <circle cx="364" cy="134" r="44" fill="#12B3A8" opacity="0.95"/>
    <circle cx="364" cy="134" r="12" fill="#F7F4ED"/>
    <path d="M80 280 C145 230, 210 310, 280 250 S395 235, 450 180" fill="none" stroke="#F4B544" stroke-width="10" stroke-linecap="round"/>
    <path d="M80 308 C155 258, 212 340, 292 288 S402 276, 446 244" fill="none" stroke="#F76C3A" stroke-width="8" stroke-linecap="round" opacity="0.85"/>
    <rect x="66" y="92" rx="16" ry="16" width="128" height="74" fill="#F7F4ED"/>
    <text x="86" y="120" font-size="17" font-family="Arial" fill="#081C2E" font-weight="700">LIVE WEATHER</text>
    <text x="86" y="146" font-size="25" font-family="Arial" fill="#12B3A8" font-weight="700">API</text>
    <rect x="68" y="196" rx="16" ry="16" width="138" height="82" fill="#D8F4EE"/>
    <text x="88" y="226" font-size="17" font-family="Arial" fill="#081C2E" font-weight="700">OUTBREAK</text>
    <text x="88" y="254" font-size="25" font-family="Arial" fill="#081C2E" font-weight="700">RISK</text>
    <rect x="316" y="252" rx="16" ry="16" width="142" height="88" fill="#F7F4ED"/>
    <text x="338" y="282" font-size="17" font-family="Arial" fill="#081C2E" font-weight="700">STOCK</text>
    <text x="338" y="310" font-size="25" font-family="Arial" fill="#F76C3A" font-weight="700">SIGNAL</text>
    <circle cx="262" cy="146" r="8" fill="#F4B544"/>
    <circle cx="294" cy="160" r="8" fill="#F76C3A"/>
    <circle cx="228" cy="170" r="8" fill="#12B3A8"/>
    <path d="M215 144 L240 114 L268 124 L290 102 L320 118" fill="none" stroke="#F7F4ED" stroke-width="4" stroke-linecap="round"/>
  </svg>
  `;
}

function addSlideFrame(slide, title, kicker, slideNumber, sourceText) {
  slide.background = { color: COLORS.paper };
  slide.addShape("rect", {
    x: 0,
    y: 0,
    w: 13.333,
    h: 0.18,
    fill: { color: COLORS.teal },
    line: { color: COLORS.teal },
  });
  slide.addText(kicker, {
    x: 0.56,
    y: 0.33,
    w: 2.6,
    h: 0.24,
    fontFace: "Aptos",
    fontSize: 10,
    bold: true,
    color: COLORS.teal,
    margin: 0,
    charSpace: 0.5,
  });
  slide.addText(title, {
    x: 0.56,
    y: 0.58,
    w: 8.8,
    h: 0.6,
    fontFace: "Aptos Display",
    fontSize: 24,
    bold: true,
    color: COLORS.navy,
    margin: 0,
    fit: "shrink",
  });
  slide.addText(String(slideNumber).padStart(2, "0"), {
    x: 12.2,
    y: 0.42,
    w: 0.5,
    h: 0.28,
    fontFace: "Aptos Display",
    fontSize: 12,
    bold: true,
    color: COLORS.slate,
    align: "right",
    margin: 0,
  });
  slide.addText(sourceText, {
    x: 0.56,
    y: 7.08,
    w: 12.1,
    h: 0.22,
    fontFace: "Aptos",
    fontSize: 7,
    color: COLORS.slate,
    italic: true,
    margin: 0,
    fit: "shrink",
  });
}

function addRoundedCard(slide, x, y, w, h, fillColor, lineColor = fillColor) {
  slide.addShape("roundRect", {
    x,
    y,
    w,
    h,
    fill: { color: fillColor },
    line: { color: lineColor, width: 1 },
  });
}

function addText(slide, text, x, y, w, h, opts = {}) {
  slide.addText(text, {
    x,
    y,
    w,
    h,
    fontFace: opts.fontFace || "Aptos",
    fontSize: opts.fontSize || 12,
    color: opts.color || COLORS.ink,
    bold: Boolean(opts.bold),
    italic: Boolean(opts.italic),
    align: opts.align || "left",
    valign: opts.valign || "top",
    margin: opts.margin === undefined ? 0.04 : opts.margin,
    fit: opts.fit || "shrink",
  });
}

function addBulletList(slide, items, x, y, w, lineGap, color = COLORS.ink) {
  items.forEach((item, idx) => {
    slide.addShape("ellipse", {
      x,
      y: y + idx * lineGap + 0.09,
      w: 0.1,
      h: 0.1,
      fill: { color: COLORS.teal },
      line: { color: COLORS.teal },
    });
    addText(slide, item, x + 0.18, y + idx * lineGap, w - 0.18, 0.28, {
      fontSize: 12,
      color,
    });
  });
}

function metricCard(slide, x, y, w, h, label, value, accent = COLORS.teal, body = COLORS.white) {
  addRoundedCard(slide, x, y, w, h, body, COLORS.border);
  addText(slide, label.toUpperCase(), x + 0.16, y + 0.12, w - 0.32, 0.22, {
    fontSize: 9,
    color: COLORS.slate,
    bold: true,
  });
  addText(slide, value, x + 0.16, y + 0.42, w - 0.32, h - 0.54, {
    fontSize: 22,
    color: accent,
    bold: true,
    valign: "mid",
  });
}

function processStep(slide, stepNum, title, body, x, y, w) {
  addRoundedCard(slide, x, y, w, 1.06, COLORS.white, COLORS.border);
  slide.addShape("ellipse", {
    x: x + 0.12,
    y: y + 0.14,
    w: 0.34,
    h: 0.34,
    fill: { color: COLORS.teal },
    line: { color: COLORS.teal },
  });
  addText(slide, String(stepNum), x + 0.12, y + 0.14, 0.34, 0.34, {
    fontSize: 10,
    color: COLORS.white,
    bold: true,
    align: "center",
    valign: "mid",
  });
  addText(slide, title, x + 0.58, y + 0.1, w - 0.72, 0.24, {
    fontSize: 12,
    color: COLORS.navy,
    bold: true,
  });
  addText(slide, body, x + 0.58, y + 0.36, w - 0.72, 0.54, {
    fontSize: 10,
    color: COLORS.slate,
  });
}

function branchBlock(slide, x, y, w, h, title, lines, fill) {
  addRoundedCard(slide, x, y, w, h, fill, fill);
  addText(slide, title, x + 0.2, y + 0.16, w - 0.4, 0.24, {
    fontSize: 13,
    color: COLORS.navy,
    bold: true,
  });
  addBulletList(slide, lines, x + 0.16, y + 0.48, w - 0.3, 0.34, COLORS.ink);
}

function miniTableRow(slide, x, y, widths, values, fill) {
  let offset = x;
  values.forEach((value, idx) => {
    addRoundedCard(slide, offset, y, widths[idx], 0.34, fill, fill);
    addText(slide, value, offset + 0.08, y + 0.07, widths[idx] - 0.16, 0.18, {
      fontSize: 9,
      color: idx === 1 ? COLORS.coral : COLORS.ink,
      bold: idx === 1,
      align: idx === 0 ? "left" : "center",
      valign: "mid",
    });
    offset += widths[idx] + 0.06;
  });
}

function addMetricBars(slide, metrics, x, y, w) {
  const bars = [
    ["Accuracy", metrics.accuracy, COLORS.teal],
    ["Precision", metrics.precision, COLORS.gold],
    ["Recall", metrics.recall, COLORS.coral],
    ["F1", metrics.f1, COLORS.purple],
    ["ROC-AUC", metrics.rocAuc, COLORS.green],
  ];
  bars.forEach((entry, idx) => {
    const rowY = y + idx * 0.52;
    addText(slide, entry[0], x, rowY, 1.1, 0.22, {
      fontSize: 11,
      color: COLORS.ink,
      bold: true,
    });
    slide.addShape("roundRect", {
      x: x + 1.2,
      y: rowY + 0.03,
      w: w - 1.9,
      h: 0.18,
      fill: { color: COLORS.sky },
      line: { color: COLORS.sky },
    });
    slide.addShape("roundRect", {
      x: x + 1.2,
      y: rowY + 0.03,
      w: ((w - 1.9) * entry[1]) / 100,
      h: 0.18,
      fill: { color: entry[2] },
      line: { color: entry[2] },
    });
    addText(slide, `${entry[1].toFixed(1)}%`, x + w - 0.62, rowY - 0.02, 0.6, 0.26, {
      fontSize: 10,
      color: COLORS.navy,
      bold: true,
      align: "right",
      valign: "mid",
    });
  });
}

function buildDeck() {
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";
  pptx.author = "OpenAI Codex";
  pptx.company = "Hackathon Submission Pack";
  pptx.subject = "Climate-driven dengue outbreak forecasting pitch deck";
  pptx.title = "ClimateGuard Hackathon Pitch";
  pptx.lang = "en-US";
  pptx.theme = {
    headFontFace: "Aptos Display",
    bodyFontFace: "Aptos",
    lang: "en-US",
  };

  const heroSvg = svgDataUri(heroIllustrationSvg());

  {
    const slide = pptx.addSlide();
    slide.background = { color: COLORS.paper };
    slide.addShape("rect", {
      x: 0,
      y: 0,
      w: 13.333,
      h: 7.5,
      fill: { color: COLORS.paper },
      line: { color: COLORS.paper },
    });
    slide.addShape("rect", {
      x: 8.8,
      y: 0,
      w: 4.533,
      h: 7.5,
      fill: { color: COLORS.navy },
      line: { color: COLORS.navy },
    });
    slide.addText("CLIMATEGUARD", {
      x: 0.7,
      y: 0.72,
      w: 3.4,
      h: 0.28,
      fontFace: "Aptos",
      fontSize: 11,
      bold: true,
      color: COLORS.teal,
      margin: 0,
      charSpace: 1,
    });
    slide.addText("Predict climate-driven dengue outbreaks and convert them into operational signals.", {
      x: 0.7,
      y: 1.05,
      w: 7.5,
      h: 1.1,
      fontFace: "Aptos Display",
      fontSize: 25,
      bold: true,
      color: COLORS.navy,
      margin: 0,
      fit: "shrink",
    });
    addText(slide, "An end-to-end system that combines weekly climate history, live weather APIs, LSTM forecasting, outbreak classification, and pharma watch signals.", 0.72, 2.18, 7.35, 0.65, {
      fontSize: 13,
      color: COLORS.slate,
    });
    metricCard(slide, 0.72, 3.15, 1.78, 0.96, "Lead Time", "4 weeks", COLORS.coral, COLORS.white);
    metricCard(slide, 2.68, 3.15, 1.78, 0.96, "Cities", "2 pilots", COLORS.teal, COLORS.white);
    metricCard(slide, 4.64, 3.15, 1.78, 0.96, "Signals", "Health + Market", COLORS.gold, COLORS.white);
    const teamCards = [
      ["[Member 1]", "ML modeling and outbreak scoring"],
      ["[Member 2]", "Data pipeline and feature engineering"],
      ["[Member 3]", "APIs, inference, and deployment"],
      ["[Member 4]", "Product story and business framing"],
    ];
    teamCards.forEach((card, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 0.72 + col * 3.15;
      const y = 4.55 + row * 1.08;
      addRoundedCard(slide, x, y, 2.9, 0.88, COLORS.white, COLORS.border);
      addText(slide, card[0], x + 0.14, y + 0.12, 2.62, 0.22, {
        fontSize: 13,
        color: COLORS.navy,
        bold: true,
      });
      addText(slide, card[1], x + 0.14, y + 0.39, 2.62, 0.28, {
        fontSize: 10,
        color: COLORS.slate,
      });
    });
    addText(slide, "Replace placeholder names before submission.", 0.72, 6.95, 4.0, 0.16, {
      fontSize: 8,
      color: COLORS.slate,
      italic: true,
    });
    slide.addImage({ data: heroSvg, x: 9.05, y: 0.92, w: 3.82, h: 5.95 });
    addText(slide, "Hackathon pitch deck | production-ready prototype", 9.22, 6.94, 3.45, 0.2, {
      fontSize: 9,
      color: COLORS.white,
      align: "center",
      italic: true,
    });
  }

  {
    const slide = pptx.addSlide();
    addSlideFrame(slide, "The Problem Is Not Just Disease. It Is Timing.", "PROBLEM", 2, "Sources: WHO Dengue and severe dengue; WHO Vector-borne diseases fact sheet.");
    metricCard(slide, 0.72, 1.38, 2.28, 1.08, "Population At Risk", "Half the world", COLORS.coral, COLORS.white);
    metricCard(slide, 3.18, 1.38, 2.28, 1.08, "Annual Dengue Infections", "100-400M", COLORS.teal, COLORS.white);
    metricCard(slide, 5.64, 1.38, 2.28, 1.08, "Vector-borne Deaths", ">700k", COLORS.gold, COLORS.white);
    addRoundedCard(slide, 0.72, 2.76, 5.55, 2.66, COLORS.white, COLORS.border);
    addText(slide, "Why existing response is reactive", 0.92, 2.96, 4.7, 0.24, {
      fontSize: 14,
      color: COLORS.navy,
      bold: true,
    });
    addBulletList(slide, [
      "Case reports arrive after transmission conditions have already formed.",
      "Vector activity shifts with weather, humidity, and warming seasons.",
      "Hospitals, public-health teams, and supply chains need earlier warning.",
    ], 0.92, 3.34, 5.0, 0.42);
    addRoundedCard(slide, 6.58, 1.38, 6.05, 4.04, COLORS.navy, COLORS.navy);
    addText(slide, "Climate-to-impact chain", 6.9, 1.66, 2.2, 0.26, {
      fontSize: 14,
      color: COLORS.white,
      bold: true,
    });
    const chain = [
      ["Weather shift", COLORS.teal],
      ["Vector growth", COLORS.gold],
      ["Case surge", COLORS.coral],
      ["Health-system stress", "F0EEE7"],
    ];
    chain.forEach((item, idx) => {
      const x = 6.92 + idx * 1.38;
      addRoundedCard(slide, x, 2.52, 1.12, 1.04, item[1], item[1]);
      addText(slide, item[0], x + 0.08, 2.78, 0.96, 0.34, {
        fontSize: 10,
        color: idx === 2 ? COLORS.white : COLORS.navy,
        bold: true,
        align: "center",
        valign: "mid",
      });
      if (idx < chain.length - 1) {
        slide.addShape("line", {
          x: x + 1.12,
          y: 3.04,
          w: 0.22,
          h: 0,
          line: { color: COLORS.white, width: 2, endArrowType: "triangle" },
        });
      }
    });
    addText(slide, "Climate change is expanding vector range and lengthening transmission seasons, which makes earlier forecasting operationally important.", 6.92, 4.0, 5.32, 0.9, {
      fontSize: 12,
      color: COLORS.white,
    });
    addRoundedCard(slide, 0.72, 5.7, 11.9, 0.82, COLORS.tealSoft, COLORS.tealSoft);
    addText(slide, "Judges should see this as a timing problem: the value is not only predicting disease, but moving intervention earlier than traditional surveillance can.", 0.98, 5.95, 11.2, 0.26, {
      fontSize: 12,
      color: COLORS.navy,
      bold: true,
      align: "center",
    });
  }

  {
    const slide = pptx.addSlide();
    addSlideFrame(slide, "Why Climate Signals Are Actionable", "EVIDENCE", 3, "Sources: Naish et al. climate and dengue review; WHO Vector-borne diseases; DrivenData DengAI benchmark.");
    addText(slide, "The literature consistently links dengue transmission to temperature, humidity, rainfall, and seasonality. We encoded that biology directly into the model.", 0.72, 1.35, 7.3, 0.48, {
      fontSize: 14,
      color: COLORS.slate,
    });
    const evidenceCards = [
      [0.72, "Temperature", COLORS.coral, "Warmer conditions speed mosquito development and viral replication, but extreme heat can reduce survival. This is why we model trend and range, not only mean temperature."],
      [4.35, "Humidity and dew point", COLORS.teal, "Humidity and dew-point-linked moisture features are strong signals in dengue forecasting literature and in the DengAI benchmark correlations."],
      [7.98, "Rainfall and seasonality", COLORS.gold, "Rainfall matters, but often through non-linear and delayed effects. We therefore use totals, volatility, interactions, and cyclical week encodings."],
    ];
    evidenceCards.forEach((card) => {
      addRoundedCard(slide, card[0], 2.05, 2.95, 2.62, COLORS.white, COLORS.border);
      slide.addShape("rect", {
        x: card[0],
        y: 2.05,
        w: 2.95,
        h: 0.22,
        fill: { color: card[2] },
        line: { color: card[2] },
      });
      addText(slide, card[1], card[0] + 0.18, 2.38, 2.58, 0.28, {
        fontSize: 15,
        color: COLORS.navy,
        bold: true,
      });
      addText(slide, card[3], card[0] + 0.18, 2.76, 2.58, 1.48, {
        fontSize: 11,
        color: COLORS.slate,
      });
    });
    addRoundedCard(slide, 0.72, 5.1, 12.0, 1.3, COLORS.navy, COLORS.navy);
    addText(slide, "Takeaway for judges", 0.96, 5.36, 2.0, 0.24, {
      fontSize: 13,
      color: COLORS.tealSoft,
      bold: true,
    });
    addText(slide, "This is not generic forecasting. The feature set is grounded in vector biology, city seasonality, and time-aware weather dynamics, which is why the hybrid model is defensible.", 0.96, 5.68, 10.8, 0.42, {
      fontSize: 13,
      color: COLORS.white,
    });
  }

  {
    const slide = pptx.addSlide();
    addSlideFrame(slide, "Approach And Data Pipeline", "SYSTEM", 4, "Sources: DrivenData DengAI benchmark; OpenWeather API; project training and inference code.");
    processStep(slide, 1, "Historical data", "1456 weekly rows across San Juan and Iquitos, with climate features plus case labels.", 0.72, 1.45, 3.85);
    processStep(slide, 2, "Preprocessing", "Normalize columns, fill gaps city-wise, clip impossible weather values, avoid leakage by time split.", 4.76, 1.45, 3.85);
    processStep(slide, 3, "Feature engineering", "4-week rolling summaries, trends, precipitation volatility, dew point, humidity interactions, seasonal encodings.", 8.8, 1.45, 3.85);
    processStep(slide, 4, "Weather forecasting", "LSTM uses 12 weeks of weather to forecast the next weather vector, iterated into a 3-step future path.", 0.72, 3.0, 3.85);
    processStep(slide, 5, "Outbreak classifier", "XGBoost scores next-week outbreak risk using engineered climate windows and city-specific thresholds.", 4.76, 3.0, 3.85);
    processStep(slide, 6, "Live inference", "OpenWeather current plus forecast data refreshes the latest climate state for each supported city.", 8.8, 3.0, 3.85);
    processStep(slide, 7, "Decision outputs", "Outbreak probability, case band, risk level, and pharma watchlist signals for five tracked stocks.", 2.76, 4.55, 7.1);
    metricCard(slide, 0.72, 5.95, 1.85, 0.92, "Raw Columns", "24", COLORS.teal, COLORS.white);
    metricCard(slide, 2.78, 5.95, 1.85, 0.92, "Weather Features", "10", COLORS.coral, COLORS.white);
    metricCard(slide, 4.84, 5.95, 1.85, 0.92, "Lookback", "12 weeks", COLORS.gold, COLORS.white);
    metricCard(slide, 6.9, 5.95, 1.85, 0.92, "Lead Window", "4 weeks", COLORS.teal, COLORS.white);
    metricCard(slide, 8.96, 5.95, 1.85, 0.92, "Artifacts", ".pkl + .h5", COLORS.coral, COLORS.white);
  }

  {
    const slide = pptx.addSlide();
    addSlideFrame(slide, "Feature Engineering That Matches Disease Biology", "FEATURES", 5, "Sources: Project feature engineering code; Naish et al. climate-dengue review; DrivenData DengAI correlations.");
    addRoundedCard(slide, 0.72, 1.45, 4.25, 4.9, COLORS.white, COLORS.border);
    addText(slide, "4-week climate window", 0.96, 1.72, 1.9, 0.24, {
      fontSize: 14,
      color: COLORS.navy,
      bold: true,
    });
    [1.05, 1.95, 2.85, 3.75].forEach((x, idx) => {
      addRoundedCard(slide, x, 2.25, 0.68, 1.1, idx === 3 ? COLORS.tealSoft : COLORS.sky, idx === 3 ? COLORS.teal : COLORS.sky);
      addText(slide, `W-${3 - idx}`, x + 0.08, 2.42, 0.52, 0.22, {
        fontSize: 12,
        color: COLORS.navy,
        bold: true,
        align: "center",
      });
      addText(slide, "temp\nhumid\nrain", x + 0.08, 2.72, 0.52, 0.4, {
        fontSize: 9,
        color: COLORS.slate,
        align: "center",
      });
    });
    slide.addShape("line", {
      x: 1.42,
      y: 3.85,
      w: 2.95,
      h: 0,
      line: { color: COLORS.coral, width: 2, endArrowType: "triangle" },
    });
    addText(slide, "Engineered summary features", 1.8, 3.98, 1.85, 0.18, {
      fontSize: 10,
      color: COLORS.coral,
      bold: true,
      align: "center",
    });
    addBulletList(slide, [
      "avg_temp_mean_4w, min_temp_low_4w, max_temp_high_4w",
      "humidity_mean_4w, humidity_trend_4w, dew_point_mean_4w",
      "precip_total_4w, precip_volatility_4w",
      "heat_humidity_index and rain_humidity_interaction",
      "target_week_sin / target_week_cos for seasonality",
    ], 0.96, 4.48, 3.8, 0.34);
    addRoundedCard(slide, 5.32, 1.45, 7.3, 4.9, COLORS.navy, COLORS.navy);
    addText(slide, "Why these features are stronger than raw columns", 5.6, 1.72, 4.6, 0.28, {
      fontSize: 15,
      color: COLORS.white,
      bold: true,
    });
    addBulletList(slide, [
      "They encode lagged biological effects rather than a single-day weather snapshot.",
      "They separate stable seasonal signal from sudden shifts in rain and humidity.",
      "They give tree models structured, interpretable, tabular inputs.",
      "They let us mix live data with forecasted weather vectors in one common feature space.",
    ], 5.62, 2.2, 6.45, 0.45, COLORS.white);
    addRoundedCard(slide, 5.62, 4.62, 6.62, 1.16, COLORS.white, COLORS.white);
    addText(slide, "Modeling insight", 5.84, 4.88, 1.3, 0.2, {
      fontSize: 12,
      color: COLORS.teal,
      bold: true,
    });
    addText(slide, "We convert climate into mosquito-friendly conditions, not just weather logs. That makes the output easier to explain in a public-health setting.", 5.84, 5.16, 5.96, 0.34, {
      fontSize: 12,
      color: COLORS.navy,
    });
  }

  {
    const slide = pptx.addSlide();
    addSlideFrame(slide, "Hybrid Model Architecture", "MODELS", 6, "Sources: Project train.py and main.py; comparative dengue forecasting literature.");
    addRoundedCard(slide, 0.72, 1.52, 3.6, 4.95, COLORS.tealSoft, COLORS.tealSoft);
    addText(slide, "Temporal weather forecaster", 0.98, 1.82, 2.8, 0.24, {
      fontSize: 15,
      color: COLORS.navy,
      bold: true,
    });
    branchBlock(slide, 1.02, 2.26, 3.0, 3.62, "LSTM branch", [
      "Input: 12 weeks x 10 weather variables",
      "LSTM(64) -> Dropout(0.2)",
      "Dense(32, relu) -> Dense(10)",
      "Output: next weather vector",
      "Iterated to build a 3-step future weather path",
    ], COLORS.white);
    addRoundedCard(slide, 4.88, 1.52, 3.6, 4.95, COLORS.sky, COLORS.sky);
    addText(slide, "Outbreak risk scorer", 5.16, 1.82, 2.4, 0.24, {
      fontSize: 15,
      color: COLORS.navy,
      bold: true,
    });
    branchBlock(slide, 5.18, 2.26, 3.0, 3.62, "Classifier branch", [
      "Input: engineered 4-week climate features",
      "Primary model: XGBoost",
      "Fallback model: RandomForest",
      "Label: next-week cases above city 75th percentile",
      "Output: outbreak probability",
    ], COLORS.white);
    addRoundedCard(slide, 9.0, 1.52, 3.6, 4.95, "FCEADB", "FCEADB");
    addText(slide, "Decision layer", 9.26, 1.82, 1.9, 0.24, {
      fontSize: 15,
      color: COLORS.navy,
      bold: true,
    });
    branchBlock(slide, 9.3, 2.26, 3.0, 3.62, "Operational outputs", [
      "Risk level: low / elevated / high",
      "Estimated weekly case band",
      "3-week weather path",
      "Stock watchlist for 5 pharma names",
      "Dashboard- and API-ready outputs",
    ], COLORS.white);
    slide.addShape("line", {
      x: 4.34,
      y: 4.0,
      w: 0.42,
      h: 0,
      line: { color: COLORS.coral, width: 2, endArrowType: "triangle" },
    });
    slide.addShape("line", {
      x: 8.5,
      y: 4.0,
      w: 0.42,
      h: 0,
      line: { color: COLORS.coral, width: 2, endArrowType: "triangle" },
    });
    addRoundedCard(slide, 4.7, 6.72, 4.02, 0.42, COLORS.navy, COLORS.navy);
    addText(slide, "Why hybrid? LSTM learns temporal weather dynamics; XGBoost excels on compact engineered tabular signals.", 4.9, 6.83, 3.62, 0.16, {
      fontSize: 9,
      color: COLORS.white,
      align: "center",
      bold: true,
      valign: "mid",
    });
  }

  {
    const slide = pptx.addSlide();
    addSlideFrame(slide, "What The User Actually Sees", "PRODUCT", 7, "Source: Live inference sample from project run on 2026-03-24.");
    addRoundedCard(slide, 0.72, 1.45, 12.0, 5.6, COLORS.white, COLORS.border);
    addText(slide, "Prototype experience: San Juan live inference", 1.0, 1.76, 3.8, 0.24, {
      fontSize: 15,
      color: COLORS.navy,
      bold: true,
    });
    addRoundedCard(slide, 1.0, 2.18, 2.3, 1.9, COLORS.navy, COLORS.navy);
    addText(slide, "Outbreak probability", 1.22, 2.42, 1.86, 0.18, {
      fontSize: 11,
      color: COLORS.tealSoft,
      bold: true,
      align: "center",
    });
    addText(slide, SAMPLE_RUN.probability, 1.16, 2.84, 1.98, 0.44, {
      fontSize: 30,
      color: COLORS.white,
      bold: true,
      align: "center",
      valign: "mid",
    });
    addText(slide, `Risk: ${SAMPLE_RUN.risk}`, 1.22, 3.46, 1.86, 0.22, {
      fontSize: 12,
      color: COLORS.gold,
      bold: true,
      align: "center",
    });
    metricCard(slide, 3.6, 2.18, 1.72, 0.92, "Avg Temp", SAMPLE_RUN.temp, COLORS.coral, COLORS.sky);
    metricCard(slide, 5.48, 2.18, 1.72, 0.92, "Humidity", SAMPLE_RUN.humidity, COLORS.teal, COLORS.tealSoft);
    metricCard(slide, 7.36, 2.18, 1.72, 0.92, "Rain Proxy", SAMPLE_RUN.rain, COLORS.gold, "FDF2DA");
    metricCard(slide, 9.24, 2.18, 1.72, 0.92, "Case Band", SAMPLE_RUN.caseBand, COLORS.navy, COLORS.white);
    addRoundedCard(slide, 3.6, 3.38, 6.1, 2.56, COLORS.paper, COLORS.border);
    addText(slide, "3-week weather path", 3.84, 3.64, 2.1, 0.22, {
      fontSize: 13,
      color: COLORS.navy,
      bold: true,
    });
    const chartX = 4.02;
    const chartY = 4.12;
    slide.addShape("line", {
      x: chartX,
      y: chartY + 1.25,
      w: 4.48,
      h: 0,
      line: { color: COLORS.border, width: 1 },
    });
    slide.addShape("line", {
      x: chartX,
      y: chartY,
      w: 0,
      h: 1.25,
      line: { color: COLORS.border, width: 1 },
    });
    for (let i = 0; i < SAMPLE_RUN.forecastPoints.length - 1; i += 1) {
      const p1 = SAMPLE_RUN.forecastPoints[i];
      const p2 = SAMPLE_RUN.forecastPoints[i + 1];
      slide.addShape("line", {
        x: chartX + p1[0],
        y: chartY + p1[1],
        w: p2[0] - p1[0],
        h: p2[1] - p1[1],
        line: { color: COLORS.teal, width: 2 },
      });
    }
    SAMPLE_RUN.forecastPoints.forEach((point, idx) => {
      slide.addShape("ellipse", {
        x: chartX + point[0] - 0.04,
        y: chartY + point[1] - 0.04,
        w: 0.08,
        h: 0.08,
        fill: { color: COLORS.teal },
        line: { color: COLORS.teal },
      });
      addText(slide, SAMPLE_RUN.forecastLabels[idx], chartX + point[0] - 0.18, chartY + 1.32, 0.36, 0.14, {
        fontSize: 8,
        color: COLORS.slate,
        align: "center",
      });
    });
    addText(slide, "Temp trend is stable with moderate rain decline, which aligns with a low current risk score in this sample run.", 3.84, 5.4, 5.42, 0.22, {
      fontSize: 10,
      color: COLORS.slate,
    });
    addRoundedCard(slide, 9.98, 3.38, 2.46, 2.56, COLORS.navy, COLORS.navy);
    addText(slide, "Pharma watchlist", 10.18, 3.64, 1.9, 0.22, {
      fontSize: 13,
      color: COLORS.white,
      bold: true,
    });
    miniTableRow(slide, 10.18, 4.02, [0.64, 0.64, 0.76], ["Name", "Signal", "Score"], "163246");
    SAMPLE_RUN.stocks.forEach((row, idx) => {
      miniTableRow(slide, 10.18, 4.44 + idx * 0.28, [0.64, 0.64, 0.76], row, "F3F6F9");
    });
  }

  {
    const slide = pptx.addSlide();
    addSlideFrame(slide, "Held-Out Results Against Actual Outbreak Labels", "RESULTS", 8, "Source: Project training run completed on 2026-03-24 using DengAI data.");
    addRoundedCard(slide, 0.72, 1.48, 7.1, 4.95, COLORS.white, COLORS.border);
    addText(slide, "Classifier validation metrics", 0.98, 1.78, 3.1, 0.24, {
      fontSize: 15,
      color: COLORS.navy,
      bold: true,
    });
    addText(slide, "Future-only validation split by city to avoid temporal leakage.", 0.98, 2.1, 4.8, 0.2, {
      fontSize: 10,
      color: COLORS.slate,
    });
    addMetricBars(slide, RESULTS, 1.02, 2.54, 6.2);
    addRoundedCard(slide, 8.18, 1.48, 4.54, 2.18, COLORS.navy, COLORS.navy);
    addText(slide, "Most important headline metric", 8.46, 1.82, 2.9, 0.2, {
      fontSize: 11,
      color: COLORS.tealSoft,
      bold: true,
    });
    addText(slide, `${RESULTS.rocAuc.toFixed(1)}% ROC-AUC`, 8.44, 2.22, 3.0, 0.42, {
      fontSize: 28,
      color: COLORS.white,
      bold: true,
      valign: "mid",
    });
    addText(slide, "The model separates high-risk and low-risk outbreak weeks meaningfully on unseen future data.", 8.46, 2.76, 3.56, 0.42, {
      fontSize: 11,
      color: COLORS.white,
    });
    addRoundedCard(slide, 8.18, 3.88, 4.54, 2.55, COLORS.tealSoft, COLORS.tealSoft);
    addText(slide, "Weather forecasting branch", 8.44, 4.18, 2.5, 0.24, {
      fontSize: 14,
      color: COLORS.navy,
      bold: true,
    });
    addBulletList(slide, [
      `Validation MSE: ${RESULTS.weatherMse.toFixed(3)}`,
      `Epochs until early stopping: ${RESULTS.epochs}`,
      "Inputs: 12-week lookback, 10 weather variables",
      "Used to project the future climate path before scoring outbreak risk",
    ], 8.46, 4.56, 3.88, 0.37);
  }

  {
    const slide = pptx.addSlide();
    addSlideFrame(slide, "System Ablation And Quantified Benefits", "VALUE", 9, "Source: Project architecture analysis and deployed pipeline design.");
    addRoundedCard(slide, 0.72, 1.5, 7.42, 5.06, COLORS.white, COLORS.border);
    addText(slide, "What each block contributes", 0.98, 1.8, 2.3, 0.24, {
      fontSize: 15,
      color: COLORS.navy,
      bold: true,
    });
    const rows = [
      ["No live weather API", "Risk scores stay stale when local weather shifts quickly."],
      ["No LSTM weather branch", "You lose forward-looking climate context and become more reactive."],
      ["No engineered interactions", "The model sees raw columns but misses mosquito-friendly condition patterns."],
      ["No stock signal layer", "You lose the operational and market-intelligence story that makes the system more decision-ready."],
    ];
    rows.forEach((row, idx) => {
      const y = 2.24 + idx * 0.9;
      addRoundedCard(slide, 0.98, y, 2.3, 0.66, COLORS.sky, COLORS.sky);
      addText(slide, row[0], 1.12, y + 0.16, 2.0, 0.22, {
        fontSize: 11,
        color: COLORS.navy,
        bold: true,
        align: "center",
        valign: "mid",
      });
      addRoundedCard(slide, 3.48, y, 4.34, 0.66, "F7F4ED", COLORS.border);
      addText(slide, row[1], 3.66, y + 0.15, 4.0, 0.24, {
        fontSize: 10,
        color: COLORS.slate,
      });
    });
    addRoundedCard(slide, 8.46, 1.5, 4.26, 5.06, COLORS.navy, COLORS.navy);
    addText(slide, "Quantified benefits", 8.74, 1.84, 2.6, 0.24, {
      fontSize: 15,
      color: COLORS.white,
      bold: true,
    });
    const benefitCards = [
      ["4-week", "outbreak lead signal"],
      ["12-week", "weather memory for LSTM"],
      ["10", "climate variables modeled"],
      ["5", "pharma names monitored"],
      ["2", "endemic cities validated"],
    ];
    benefitCards.forEach((card, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 8.78 + col * 1.9;
      const y = 2.28 + row * 1.08;
      addRoundedCard(slide, x, y, 1.58, 0.9, idx === 4 ? COLORS.gold : COLORS.white, idx === 4 ? COLORS.gold : COLORS.white);
      addText(slide, card[0], x + 0.12, y + 0.16, 1.34, 0.24, {
        fontSize: 21,
        color: idx === 4 ? COLORS.navy : COLORS.coral,
        bold: true,
        align: "center",
      });
      addText(slide, card[1], x + 0.1, y + 0.46, 1.38, 0.22, {
        fontSize: 9,
        color: COLORS.navy,
        align: "center",
      });
    });
    addRoundedCard(slide, 8.78, 5.6, 3.68, 0.52, COLORS.tealSoft, COLORS.tealSoft);
    addText(slide, "Operational message: earlier vector control, diagnostics staging, and inventory planning.", 9.0, 5.76, 3.26, 0.16, {
      fontSize: 9,
      color: COLORS.navy,
      bold: true,
      align: "center",
      valign: "mid",
    });
  }

  {
    const slide = pptx.addSlide();
    addSlideFrame(slide, "Why This Can Win, And What Comes Next", "CLOSING", 10, "Sources: Project scope, deployment path, and cited literature pack in pitch_deck/research_sources.md.");
    addRoundedCard(slide, 0.72, 1.48, 6.0, 5.2, COLORS.navy, COLORS.navy);
    addText(slide, "Why this stands out", 1.02, 1.82, 2.2, 0.24, {
      fontSize: 15,
      color: COLORS.white,
      bold: true,
    });
    addBulletList(slide, [
      "Not just a model: a full climate-to-decision workflow.",
      "Live weather integration makes the output current, not static.",
      "Health impact plus market awareness creates a sharper product story.",
      "Artifacts are saved and deployable: train once, infer anytime.",
    ], 1.02, 2.22, 5.1, 0.46, COLORS.white);
    addRoundedCard(slide, 7.08, 1.48, 5.64, 5.2, COLORS.white, COLORS.border);
    addText(slide, "Next 30 days", 7.38, 1.82, 1.6, 0.24, {
      fontSize: 15,
      color: COLORS.navy,
      bold: true,
    });
    addBulletList(slide, [
      "Deploy a Streamlit dashboard with .env-based secrets.",
      "Add Gemini-generated analyst and public-health narrative briefs.",
      "Expand from dengue-first validation to malaria once matched climate labels are integrated.",
      "Move from city-level pilots to district-level geo-expansion.",
    ], 7.38, 2.2, 4.8, 0.56);
    addRoundedCard(slide, 0.72, 6.92, 12.0, 0.32, COLORS.teal, COLORS.teal);
    addText(slide, "Predict earlier. Explain clearly. Act before the spike.", 0.9, 6.98, 11.6, 0.14, {
      fontSize: 12,
      color: COLORS.white,
      bold: true,
      align: "center",
      valign: "mid",
    });
  }

  return pptx;
}

async function main() {
  ensureOutputDir();
  const pptx = buildDeck();
  await pptx.writeFile({ fileName: OUTPUT_PATH });
  console.log(`Wrote pitch deck to ${OUTPUT_PATH}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
