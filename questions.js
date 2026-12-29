// Bank of 52 verified SVG IQ & Logic questions across 4 categories
// Each attempt randomly selects 20 questions (5 per category for balanced assessment)
(function () {
  const S = "var(--svg-stroke)";
  const F = "var(--svg-fill)";
  const A = "var(--accent)";
  const M = "var(--svg-muted)";

  function svgBox(inner, w = 340, h = 110) {
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
  }

  function optSvg(inner) {
    return `<svg width="64" height="64" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
  }

  function shape(type, cx, cy, r, fill = "none", rot = 0) {
    const tr = rot ? ` transform="rotate(${rot} ${cx} ${cy})"` : "";
    switch (type) {
      case "circle":
        return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${S}" stroke-width="2.4"${tr}/>`;
      case "square":
        return `<rect x="${cx - r}" y="${cy - r}" width="${r * 2}" height="${r * 2}" rx="2" fill="${fill}" stroke="${S}" stroke-width="2.4"${tr}/>`;
      case "triangle":
        return `<polygon points="${cx},${cy - r} ${cx + r * 0.9},${cy + r * 0.8} ${cx - r * 0.9},${cy + r * 0.8}" fill="${fill}" stroke="${S}" stroke-width="2.4"${tr}/>`;
      case "diamond":
        return `<polygon points="${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}" fill="${fill}" stroke="${S}" stroke-width="2.4"${tr}/>`;
      case "pentagon": {
        const pts = [];
        for (let i = 0; i < 5; i++) {
          const ang = (Math.PI * 2 * i) / 5 - Math.PI / 2;
          pts.push(`${(cx + r * Math.cos(ang)).toFixed(1)},${(cy + r * Math.sin(ang)).toFixed(1)}`);
        }
        return `<polygon points="${pts.join(" ")}" fill="${fill}" stroke="${S}" stroke-width="2.4"${tr}/>`;
      }
      case "hex": {
        const pts = [];
        for (let i = 0; i < 6; i++) {
          const ang = (Math.PI / 3) * i - Math.PI / 6;
          pts.push(`${(cx + r * Math.cos(ang)).toFixed(1)},${(cy + r * Math.sin(ang)).toFixed(1)}`);
        }
        return `<polygon points="${pts.join(" ")}" fill="${fill}" stroke="${S}" stroke-width="2.4"${tr}/>`;
      }
      default:
        return "";
    }
  }

  function arrow(cx, cy, rot, color = S) {
    return `<g transform="rotate(${rot} ${cx} ${cy})">
      <line x1="${cx}" y1="${cy + 15}" x2="${cx}" y2="${cy - 13}" stroke="${color}" stroke-width="3" stroke-linecap="round"/>
      <polyline points="${cx - 8},${cy - 5} ${cx},${cy - 15} ${cx + 8},${cy - 5}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    </g>`;
  }

  function qMark(cx, cy) {
    return `<rect x="${cx - 26}" y="${cy - 26}" width="52" height="52" rx="10" fill="none" stroke="${M}" stroke-width="2" stroke-dasharray="5 4"/>
      <text x="${cx}" y="${cy + 8}" text-anchor="middle" font-size="22" font-weight="800" fill="${F}">?</text>`;
  }

  function cell(x, y, w = 62, h = 62) {
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="none" stroke="${M}" stroke-width="1.5"/>`;
  }

  function textOpt(txt) {
    return optSvg(`<text x="32" y="40" text-anchor="middle" font-size="22" font-weight="800" fill="${S}">${txt}</text>`);
  }

  const bank = [];
  let idCounter = 1;

  // --- CATEGORY 1: סדרות צורות (13 questions) ---
  // 1-4: Alternating fill & shape sequences
  const seqPairs = [
    { a: "circle", b: "square", fa: F, fb: "none", nameA: "עיגול מלא", nameB: "ריבוע ריק" },
    { a: "triangle", b: "diamond", fa: "none", fb: F, nameA: "משולש ריק", nameB: "מעוין מלא" },
    { a: "hex", b: "circle", fa: F, fb: "none", nameA: "משושה מלא", nameB: "עיגול ריק" },
    { a: "pentagon", b: "triangle", fa: "none", fb: F, nameA: "מחומש ריק", nameB: "משולש מלא" }
  ];
  seqPairs.forEach((p) => {
    bank.push({
      id: idCounter++,
      category: "סדרות צורות",
      prompt: "איזו צורה ממשיכה את הסדרה?",
      visual: svgBox(
        cell(12, 24) + shape(p.a, 43, 55, 15, p.fa) +
        cell(90, 24) + shape(p.b, 121, 55, 15, p.fb) +
        cell(168, 24) + shape(p.a, 199, 55, 15, p.fa) +
        cell(246, 24) + qMark(277, 55),
        320, 110
      ),
      options: [
        optSvg(shape(p.b, 32, 32, 16, p.fb)),
        optSvg(shape(p.a, 32, 32, 16, p.fa)),
        optSvg(shape(p.b, 32, 32, 16, p.fb === "none" ? F : "none")),
        optSvg(shape(p.a, 32, 32, 16, p.fa === "none" ? F : "none"))
      ],
      correct: 0,
      explanation: `הסדרה מתחלפת לסירוגין בין ${p.nameA} לבין ${p.nameB}, ולכן הצורה הרביעית היא ${p.nameB}.`
    });
  });

  // 5-8: Arrow rotation sequences
  const rotConfigs = [
    { start: 0, step: 90, desc: "90° עם כיוון השעון" },
    { start: 0, step: -90, desc: "90° נגד כיוון השעון" },
    { start: 45, step: 90, desc: "90° עם כיוון השעון" },
    { start: 180, step: 45, desc: "45° עם כיוון השעון" }
  ];
  rotConfigs.forEach((rc) => {
    const a1 = rc.start;
    const a2 = (rc.start + rc.step + 360) % 360;
    const a3 = (rc.start + rc.step * 2 + 720) % 360;
    const ans = (rc.start + rc.step * 3 + 1080) % 360;
    const d1 = (ans + 90) % 360;
    const d2 = (ans + 180) % 360;
    const d3 = (ans + 270) % 360;
    bank.push({
      id: idCounter++,
      category: "סדרות צורות",
      prompt: "מהו כיוון החץ הבא בסדרה?",
      visual: svgBox(
        cell(12, 24) + arrow(43, 55, a1) +
        cell(90, 24) + arrow(121, 55, a2) +
        cell(168, 24) + arrow(199, 55, a3) +
        cell(246, 24) + qMark(277, 55),
        320, 110
      ),
      options: [
        optSvg(arrow(32, 32, ans)),
        optSvg(arrow(32, 32, d1)),
        optSvg(arrow(32, 32, d2)),
        optSvg(arrow(32, 32, d3))
      ],
      correct: 0,
      explanation: `החץ מסתובב בכל צעד ב-${rc.desc}.`
    });
  });

  // 9-11: Polygon side count progression
  bank.push({
    id: idCounter++,
    category: "סדרות צורות",
    prompt: "מספר הצלעות גדל בכל צעד. מהי הצורה הבאה?",
    visual: svgBox(
      cell(12, 24) + shape("triangle", 43, 57, 16, "none") +
      cell(90, 24) + shape("square", 121, 55, 14, "none") +
      cell(168, 24) + shape("pentagon", 199, 55, 16, "none") +
      cell(246, 24) + qMark(277, 55),
      320, 110
    ),
    options: [
      optSvg(shape("hex", 32, 32, 17, "none")),
      optSvg(shape("circle", 32, 32, 17, "none")),
      optSvg(shape("triangle", 32, 34, 17, "none")),
      optSvg(shape("diamond", 32, 32, 17, "none"))
    ],
    correct: 0,
    explanation: "מספר הצלעות עולה ב-1 בכל צעד: 3 (משולש), 4 (ריבוע), 5 (מחומש), ולכן הבא הוא 6 (משושה)."
  });

  // 10: Dot movement around corners
  bank.push({
    id: idCounter++,
    category: "סדרות צורות",
    prompt: "הנקודה הכחולה נעה עם כיוון השעון מפינה לפינה. היכן תהיה בצעד הבא?",
    visual: svgBox(
      cell(12, 24) + `<circle cx="26" cy="38" r="6" fill="${F}"/>` +
      cell(90, 24) + `<circle cx="138" cy="38" r="6" fill="${F}"/>` +
      cell(168, 24) + `<circle cx="216" cy="72" r="6" fill="${F}"/>` +
      cell(246, 24) + qMark(277, 55),
      320, 110
    ),
    options: [
      optSvg(cell(4, 4, 56, 56) + `<circle cx="18" cy="46" r="6" fill="${F}"/>`),
      optSvg(cell(4, 4, 56, 56) + `<circle cx="46" cy="18" r="6" fill="${F}"/>`),
      optSvg(cell(4, 4, 56, 56) + `<circle cx="18" cy="18" r="6" fill="${F}"/>`),
      optSvg(cell(4, 4, 56, 56) + `<circle cx="32" cy="32" r="6" fill="${F}"/>`)
    ],
    correct: 0,
    explanation: "הנקודה עוברת בפינות עם כיוון השעון: שמאל-למעלה ← ימין-למעלה ← ימין-למטה ← שמאל-למטה."
  });

  // 11-13: Numeric dot/bar progressions
  const numSeqs = [
    { vals: [1, 2, 4, 8], dist: [6, 10, 12], exp: "כמות הנקודות מוכפלת פי 2 בכל צעד (1, 2, 4, 8)." },
    { vals: [1, 3, 5, 7], dist: [6, 8, 9], exp: "הסדרה עולה ב-2 בכל צעד (מספרים אי-זוגיים: 1, 3, 5, 7)." },
    { vals: [2, 4, 6, 8], dist: [7, 10, 12], exp: "הסדרה עולה ב-2 בכל צעד (מספרים זוגיים: 2, 4, 6, 8)." }
  ];
  numSeqs.forEach((ns) => {
    const drawDots = (n, x0, y0) => {
      let s = "";
      for (let i = 0; i < n; i++) {
        const col = i % 3;
        const row = Math.floor(i / 3);
        s += `<circle cx="${x0 + col * 12}" cy="${y0 + row * 12}" r="4" fill="${F}"/>`;
      }
      return s;
    };
    bank.push({
      id: idCounter++,
      category: "סדרות צורות",
      prompt: "כמה נקודות יהיו במשבצת הרביעית?",
      visual: svgBox(
        cell(12, 24) + drawDots(ns.vals[0], 30, 48) +
        cell(90, 24) + drawDots(ns.vals[1], 108, 48) +
        cell(168, 24) + drawDots(ns.vals[2], 186, 44) +
        cell(246, 24) + qMark(277, 55),
        320, 110
      ),
      options: [
        textOpt(ns.vals[3]),
        textOpt(ns.dist[0]),
        textOpt(ns.dist[1]),
        textOpt(ns.dist[2])
      ],
      correct: 0,
      explanation: ns.exp
    });
  });

  // --- CATEGORY 2: מטריצות (13 questions) ---
  const matrixShapes = [
    { r1: "circle", r2: "square", name2: "ריבוע" },
    { r1: "triangle", r2: "diamond", name2: "מעוין" },
    { r1: "hex", r2: "pentagon", name2: "מחומש" },
    { r1: "square", r2: "triangle", name2: "משולש" }
  ];
  matrixShapes.forEach((ms) => {
    // Empty -> Filled down the column
    bank.push({
      id: idCounter++,
      category: "מטריצות",
      prompt: "השלימו את המשבצת החסרה במטריצה:",
      visual: svgBox(
        cell(10, 10) + shape(ms.r1, 41, 41, 14, "none") +
        cell(82, 10) + shape(ms.r2, 113, 41, 14, "none") +
        cell(10, 82) + shape(ms.r1, 41, 113, 14, F) +
        cell(82, 82) + qMark(113, 113),
        154, 154
      ),
      options: [
        optSvg(shape(ms.r2, 32, 32, 16, F)),
        optSvg(shape(ms.r2, 32, 32, 16, "none")),
        optSvg(shape(ms.r1, 32, 32, 16, F)),
        optSvg(shape(ms.r1, 32, 32, 16, "none"))
      ],
      correct: 0,
      explanation: `השורה הראשונה מכילה צורות ריקות והשנייה צורות מלאות. בעמודה השנייה הצורה היא ${ms.name2}, ולכן התשובה היא ${ms.name2} מלא.`
    });
  });

  // 2x2 Matrix with rotation
  [0, 90].forEach((baseRot) => {
    const r01 = (baseRot + 180) % 360;
    const r10 = (baseRot + 90) % 360;
    const r11 = (baseRot + 270) % 360;
    bank.push({
      id: idCounter++,
      category: "מטריצות",
      prompt: "זהו את חוקיות ההיפוך במטריצה והשלימו את החסר:",
      visual: svgBox(
        cell(10, 10) + arrow(41, 41, baseRot) +
        cell(82, 10) + arrow(113, 41, r01) +
        cell(10, 82) + arrow(41, 113, r10) +
        cell(82, 82) + qMark(113, 113),
        154, 154
      ),
      options: [
        optSvg(arrow(32, 32, r11)),
        optSvg(arrow(32, 32, r10)),
        optSvg(arrow(32, 32, baseRot)),
        optSvg(arrow(32, 32, r01))
      ],
      correct: 0,
      explanation: "בכל שורה החץ הימני פונה לכיוון ההפוך (180°) מהחץ השמאלי."
    });
  });

  // 3x2 Union matrices
  const unionCases = [
    {
      a: `<line x1="25" y1="41" x2="57" y2="41" stroke="${S}" stroke-width="3"/>`,
      b: `<line x1="41" y1="25" x2="41" y2="57" stroke="${S}" stroke-width="3"/>`,
      c: `<line x1="25" y1="41" x2="57" y2="41" stroke="${S}" stroke-width="3"/><line x1="41" y1="25" x2="41" y2="57" stroke="${S}" stroke-width="3"/>`,
      d: shape("circle", 41, 113, 15, "none"),
      e: `<circle cx="113" cy="113" r="5" fill="${F}"/>`,
      ans: shape("circle", 32, 32, 16, "none") + `<circle cx="32" cy="32" r="5" fill="${F}"/>`,
      w1: shape("square", 32, 32, 16, "none") + `<circle cx="32" cy="32" r="5" fill="${F}"/>`,
      w2: shape("circle", 32, 32, 16, F),
      w3: `<circle cx="32" cy="32" r="6" fill="${F}"/>`,
      exp: "התא השלישי בכל שורה הוא איחוד של שני התאים הראשונים: עיגול + נקודה מרכזית."
    },
    {
      a: shape("square", 41, 41, 14, "none"),
      b: `<line x1="27" y1="41" x2="55" y2="41" stroke="${S}" stroke-width="2.5"/>`,
      c: shape("square", 41, 41, 14, "none") + `<line x1="27" y1="41" x2="55" y2="41" stroke="${S}" stroke-width="2.5"/>`,
      d: shape("diamond", 41, 113, 15, "none"),
      e: `<line x1="41" y1="98" x2="41" y2="128" stroke="${S}" stroke-width="2.5"/>`,
      ans: shape("diamond", 32, 32, 16, "none") + `<line x1="32" y1="16" x2="32" y2="48" stroke="${S}" stroke-width="2.5"/>`,
      w1: shape("diamond", 32, 32, 16, "none") + `<line x1="16" y1="32" x2="48" y2="32" stroke="${S}" stroke-width="2.5"/>`,
      w2: shape("square", 32, 32, 16, "none") + `<line x1="32" y1="16" x2="32" y2="48" stroke="${S}" stroke-width="2.5"/>`,
      w3: shape("diamond", 32, 32, 16, F),
      exp: "התא השלישי מאחד את המעטפת מהתא הראשון עם הקו האנכי מהתא השני."
    }
  ];
  unionCases.forEach((uc) => {
    bank.push({
      id: idCounter++,
      category: "מטריצות",
      prompt: "בכל שורה התא השלישי משלב את שני הראשונים. מה חסר?",
      visual: svgBox(
        cell(10, 10) + uc.a +
        cell(82, 10) + uc.b.replace(/41/g, "113") +
        cell(154, 10) + uc.c.replace(/41/g, "185").replace(/25/g, "169").replace(/57/g, "201").replace(/27/g, "171").replace(/55/g, "199") +
        cell(10, 82) + uc.d +
        cell(82, 82) + uc.e +
        cell(154, 82) + qMark(185, 113),
        226, 154
      ),
      options: [optSvg(uc.ans), optSvg(uc.w1), optSvg(uc.w2), optSvg(uc.w3)],
      correct: 0,
      explanation: uc.exp
    });
  });

  // Additional 5 matrices (size & inner dot rules)
  for (let i = 0; i < 5; i++) {
    const shapes = ["circle", "square", "triangle", "diamond", "hex"];
    const s1 = shapes[i % shapes.length];
    const s2 = shapes[(i + 1) % shapes.length];
    bank.push({
      id: idCounter++,
      category: "מטריצות",
      prompt: "השלימו את המטריצה לפי חוקיות הגודל והצורה:",
      visual: svgBox(
        cell(10, 10) + shape(s1, 41, 41, 18, "none") +
        cell(82, 10) + shape(s1, 113, 41, 9, F) +
        cell(10, 82) + shape(s2, 41, 113, 18, "none") +
        cell(82, 82) + qMark(113, 113),
        154, 154
      ),
      options: [
        optSvg(shape(s2, 32, 32, 10, F)),
        optSvg(shape(s2, 32, 32, 18, "none")),
        optSvg(shape(s1, 32, 32, 10, F)),
        optSvg(shape(s2, 32, 32, 18, F))
      ],
      correct: 0,
      explanation: "בכל שורה הצורה הגדולה הריקה הופכת לאותה צורה בקטן ומלא."
    });
  }

  // --- CATEGORY 3: אנלוגיות חזותיות (13 questions) ---
  const analogyPairs = [
    { a: "circle", b: "triangle", rule: "הגדולה הריקה הופכת לקטנה מלאה", r1: 19, f1: "none", r2: 10, f2: F },
    { a: "square", b: "hex", rule: "המלאה הופכת לריקה", r1: 17, f1: F, r2: 17, f2: "none" },
    { a: "diamond", b: "pentagon", rule: "הריקה הופכת למלאה", r1: 17, f1: "none", r2: 17, f2: F },
    { a: "hex", b: "square", rule: "הקטנה הופכת לגדולה", r1: 10, f1: F, r2: 19, f2: F }
  ];
  analogyPairs.forEach((ap) => {
    bank.push({
      id: idCounter++,
      category: "אנלוגיות חזותיות",
      prompt: "זהו את הקשר בין הזוג הראשון והחילו אותו על הזוג השני:",
      visual: svgBox(
        shape(ap.a, 40, 55, ap.r1, ap.f1) +
        `<text x="82" y="62" font-size="22" font-weight="800" fill="${S}">→</text>` +
        shape(ap.a, 124, 55, ap.r2, ap.f2) +
        `<text x="166" y="62" font-size="22" font-weight="800" fill="${M}">|</text>` +
        shape(ap.b, 208, 55, ap.r1, ap.f1) +
        `<text x="250" y="62" font-size="22" font-weight="800" fill="${S}">→</text>` +
        qMark(298, 55),
        340, 110
      ),
      options: [
        optSvg(shape(ap.b, 32, 32, ap.r2, ap.f2)),
        optSvg(shape(ap.b, 32, 32, ap.r1, ap.f1)),
        optSvg(shape(ap.a, 32, 32, ap.r2, ap.f2)),
        optSvg(shape(ap.b, 32, 32, ap.r2, ap.f2 === "none" ? F : "none"))
      ],
      correct: 0,
      explanation: `החוקיות היא: הצורה ${ap.rule}.`
    });
  });

  // Inner shape extraction analogies (3)
  const extractPairs = [
    { out1: "square", in1: "circle", out2: "circle", in2: "triangle" },
    { out1: "hex", in1: "diamond", out2: "triangle", in2: "square" },
    { out1: "diamond", in1: "square", out2: "pentagon", in2: "circle" }
  ];
  extractPairs.forEach((ep) => {
    bank.push({
      id: idCounter++,
      category: "אנלוגיות חזותיות",
      prompt: "הצורה החיצונית נעלמת והפנימית נשארת. מה התוצאה?",
      visual: svgBox(
        shape(ep.out1, 40, 55, 20, "none") + shape(ep.in1, 40, 55, 9, F) +
        `<text x="82" y="62" font-size="22" font-weight="800" fill="${S}">→</text>` +
        shape(ep.in1, 124, 55, 13, F) +
        `<text x="166" y="62" font-size="22" font-weight="800" fill="${M}">|</text>` +
        shape(ep.out2, 208, 55, 20, "none") + shape(ep.in2, 208, 55, 9, F) +
        `<text x="250" y="62" font-size="22" font-weight="800" fill="${S}">→</text>` +
        qMark(298, 55),
        340, 110
      ),
      options: [
        optSvg(shape(ep.in2, 32, 32, 14, F)),
        optSvg(shape(ep.out2, 32, 32, 18, "none")),
        optSvg(shape(ep.in2, 32, 32, 14, "none")),
        optSvg(shape(ep.out1, 32, 32, 14, F))
      ],
      correct: 0,
      explanation: "החוקיות מסירה את הצורה החיצונית ומשאירה רק את הצורה הפנימית המלאה."
    });
  });

  // Rotation & merging analogies (6)
  for (let i = 0; i < 6; i++) {
    const rotA = (i * 45) % 360;
    const rotB = (rotA + 90) % 360;
    const rotC = (rotA + 180) % 360;
    const rotD = (rotC + 90) % 360;
    bank.push({
      id: idCounter++,
      category: "אנלוגיות חזותיות",
      prompt: "החץ מסתובב ב-90° עם כיוון השעון. מהי התוצאה?",
      visual: svgBox(
        arrow(40, 55, rotA) +
        `<text x="82" y="62" font-size="22" font-weight="800" fill="${S}">→</text>` +
        arrow(124, 55, rotB) +
        `<text x="166" y="62" font-size="22" font-weight="800" fill="${M}">|</text>` +
        arrow(208, 55, rotC) +
        `<text x="250" y="62" font-size="22" font-weight="800" fill="${S}">→</text>` +
        qMark(298, 55),
        340, 110
      ),
      options: [
        optSvg(arrow(32, 32, rotD)),
        optSvg(arrow(32, 32, rotC)),
        optSvg(arrow(32, 32, rotA)),
        optSvg(arrow(32, 32, (rotD + 180) % 360))
      ],
      correct: 0,
      explanation: "סיבוב של 90° עם כיוון השעון מביא את החץ לכיוון זה."
    });
  }

  // --- CATEGORY 4: חשיבה מרחבית והיגיון (13 questions) ---
  // Odd one out (4)
  const oddSets = [
    { items: ["circle", "square", "triangle", "diamond"], ansIdx: 0, exp: "העיגול הוא הצורה היחידה ללא צלעות ישרות וזוויות." },
    { items: ["triangle", "square", "pentagon", "circle"], ansIdx: 3, exp: "העיגול הוא הצורה היחידה שאינה מצולע." },
    { items: ["hex", "square", "diamond", "triangle"], ansIdx: 3, exp: "המשולש הוא הצורה היחידה עם מספר אי-זוגי של צלעות (3)." },
    { items: ["pentagon", "circle", "square", "hex"], ansIdx: 1, exp: "העיגול הוא הצורה היחידה ללא קודקודים." }
  ];
  oddSets.forEach((os) => {
    const ansShape = os.items[os.ansIdx];
    const others = os.items.filter((_, idx) => idx !== os.ansIdx);
    bank.push({
      id: idCounter++,
      category: "חשיבה מרחבית והיגיון",
      prompt: "איזו צורה יוצאת דופן?",
      visual: svgBox(
        cell(12, 24) + shape(os.items[0], 43, 55, 15, "none") +
        cell(90, 24) + shape(os.items[1], 121, 55, 15, "none") +
        cell(168, 24) + shape(os.items[2], 199, 55, 15, "none") +
        cell(246, 24) + shape(os.items[3], 277, 55, 15, "none"),
        320, 110
      ),
      options: [
        optSvg(shape(ansShape, 32, 32, 16, "none")),
        optSvg(shape(others[0], 32, 32, 16, "none")),
        optSvg(shape(others[1], 32, 32, 16, "none")),
        optSvg(shape(others[2], 32, 32, 16, "none"))
      ],
      correct: 0,
      explanation: os.exp
    });
  });

  // Mirror reflections (3)
  bank.push({
    id: idCounter++,
    category: "חשיבה מרחבית והיגיון",
    prompt: "אם נשקף את המשולש ימינה (מראה אנכית), מה נקבל?",
    visual: svgBox(
      `<polygon points="40,25 40,85 75,85" fill="${F}" stroke="${S}" stroke-width="2.4"/>` +
      `<line x1="120" y1="18" x2="120" y2="92" stroke="${M}" stroke-width="2" stroke-dasharray="6 4"/>` +
      qMark(185, 55),
      240, 110
    ),
    options: [
      optSvg(`<polygon points="46,16 46,48 18,48" fill="${F}" stroke="${S}" stroke-width="2.4"/>`),
      optSvg(`<polygon points="18,16 18,48 46,48" fill="${F}" stroke="${S}" stroke-width="2.4"/>`),
      optSvg(`<polygon points="18,16 46,16 46,48" fill="${F}" stroke="${S}" stroke-width="2.4"/>`),
      optSvg(`<polygon points="18,16 46,16 18,48" fill="${F}" stroke="${S}" stroke-width="2.4"/>`)
    ],
    correct: 0,
    explanation: "שיקוף במראה אנכית הופך את צד ימין ושמאל, כך שהניצב האנכי עובר לצד ימין."
  });

  bank.push({
    id: idCounter++,
    category: "חשיבה מרחבית והיגיון",
    prompt: "שיקוף של האות L במראה אנכית ייראה כך:",
    visual: svgBox(
      `<polyline points="45,25 45,80 75,80" fill="none" stroke="${S}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<line x1="120" y1="18" x2="120" y2="92" stroke="${M}" stroke-width="2" stroke-dasharray="6 4"/>` +
      qMark(185, 55),
      240, 110
    ),
    options: [
      optSvg(`<polyline points="42,16 42,48 20,48" fill="none" stroke="${S}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`),
      optSvg(`<polyline points="20,16 20,48 42,48" fill="none" stroke="${S}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`),
      optSvg(`<polyline points="20,16 42,16 42,48" fill="none" stroke="${S}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`),
      optSvg(`<polyline points="42,16 20,16 20,48" fill="none" stroke="${S}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`)
    ],
    correct: 0,
    explanation: "בשיקוף אנכי הבסיס התחתון של ה-L פונה שמאלה במקום ימינה."
  });

  bank.push({
    id: idCounter++,
    category: "חשיבה מרחבית והיגיון",
    prompt: "כמה משולשים יש בצורה הבאה (כולל המשולש הגדול)?",
    visual: svgBox(
      `<polygon points="100,15 35,95 165,95" fill="none" stroke="${S}" stroke-width="2.4"/>` +
      `<line x1="100" y1="15" x2="100" y2="95" stroke="${S}" stroke-width="2.4"/>`,
      200, 110
    ),
    options: [textOpt(3), textOpt(2), textOpt(4), textOpt(1)],
    correct: 0,
    explanation: "יש משולש ימני, משולש שמאלי והמשולש הגדול המקיף את שניהם — סה\"כ 3."
  });

  // Number & Logic puzzles (6)
  const mathPuzzles = [
    { a: "2 + 4 = 6", b: "3 + 5 = 8", c: "4 + 7 = ?", ans: 11, d: [10, 12, 9], exp: "התוצאה היא סכום שני המספרים: 4 + 7 = 11." },
    { a: "2 × 3 = 6", b: "3 × 4 = 12", c: "4 × 5 = ?", ans: 20, d: [18, 24, 9], exp: "התוצאה היא מכפלת שני המספרים: 4 × 5 = 20." },
    { a: "5 - 2 = 3", b: "9 - 4 = 5", c: "12 - 5 = ?", ans: 7, d: [6, 8, 17], exp: "התוצאה היא ההפרש בין המספרים: 12 - 5 = 7." },
    { a: "3² = 9", b: "4² = 16", c: "5² = ?", ans: 25, d: [20, 10, 30], exp: "כל מספר מועלה בריבוע: 5 × 5 = 25." },
    { a: "10 → 5", b: "16 → 8", c: "24 → ?", ans: 12, d: [10, 14, 48], exp: "המספר הימני הוא חצי מהמספר השמאלי: 24 / 2 = 12." },
    { a: "1, 4, 9", b: "16, 25, ?", c: "ריבועים", ans: 36, d: [30, 32, 49], exp: "סדרת הריבועים השלמים: 1², 2², 3², 4², 5², 6² = 36." }
  ];
  mathPuzzles.forEach((mp) => {
    bank.push({
      id: idCounter++,
      category: "חשיבה מרחבית והיגיון",
      prompt: "זהו את החוקיות ומצאו את המספר החסר:",
      visual: svgBox(
        `<rect x="12" y="25" width="96" height="58" rx="10" fill="none" stroke="${S}" stroke-width="2"/>` +
        `<text x="60" y="60" text-anchor="middle" font-size="18" font-weight="800" fill="${S}">${mp.a}</text>` +
        `<rect x="122" y="25" width="96" height="58" rx="10" fill="none" stroke="${S}" stroke-width="2"/>` +
        `<text x="170" y="60" text-anchor="middle" font-size="18" font-weight="800" fill="${S}">${mp.b}</text>` +
        `<rect x="232" y="25" width="96" height="58" rx="10" fill="none" stroke="${F}" stroke-width="2.5"/>` +
        `<text x="280" y="60" text-anchor="middle" font-size="18" font-weight="800" fill="${F}">${mp.c}</text>`,
        340, 110
      ),
      options: [textOpt(mp.ans), textOpt(mp.d[0]), textOpt(mp.d[1]), textOpt(mp.d[2])],
      correct: 0,
      explanation: mp.exp
    });
  });

  window.IQ_QUESTION_BANK = bank;
})();
