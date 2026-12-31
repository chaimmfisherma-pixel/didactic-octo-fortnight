// Real Cognitive IQ Question Bank — 30 verified questions across 5 categories
// Graded strictly: easy (10) -> medium (10) -> hard (5) -> very_hard (5)
// Zero trivia or general knowledge.
(function (root) {
  const S = "var(--svg-stroke)";
  const F = "var(--svg-fill)";
  const M = "var(--svg-muted)";

  function svgBox(inner, w = 320, h = 110) {
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
  }

  function optSvg(inner) {
    return `<svg width="64" height="64" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
  }

  function textOpt(txt) {
    return optSvg(`<text x="32" y="38" text-anchor="middle" font-size="18" font-weight="800" fill="${S}">${txt}</text>`);
  }

  function longTextOpt(txt) {
    return `<div style="font-size:0.95rem;font-weight:700;padding:4px 8px;text-align:center;">${txt}</div>`;
  }

  function cell(x, y, w = 62, h = 62) {
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="none" stroke="${M}" stroke-width="1.5"/>`;
  }

  function qMark(cx, cy) {
    return `<rect x="${cx - 26}" y="${cy - 26}" width="52" height="52" rx="10" fill="none" stroke="${M}" stroke-width="2" stroke-dasharray="5 4"/>
      <text x="${cx}" y="${cy + 8}" text-anchor="middle" font-size="22" font-weight="800" fill="${F}">?</text>`;
  }

  function shape(type, cx, cy, r, fill = "none", rot = 0) {
    const tr = rot ? ` transform="rotate(${rot} ${cx} ${cy})"` : "";
    if (type === "circle") return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${S}" stroke-width="2.4"${tr}/>`;
    if (type === "square") return `<rect x="${cx - r}" y="${cy - r}" width="${r * 2}" height="${r * 2}" rx="2" fill="${fill}" stroke="${S}" stroke-width="2.4"${tr}/>`;
    if (type === "triangle") return `<polygon points="${cx},${cy - r} ${cx + r * 0.9},${cy + r * 0.8} ${cx - r * 0.9},${cy + r * 0.8}" fill="${fill}" stroke="${S}" stroke-width="2.4"${tr}/>`;
    if (type === "diamond") return `<polygon points="${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}" fill="${fill}" stroke="${S}" stroke-width="2.4"${tr}/>`;
    return "";
  }

  function arrow(cx, cy, rot) {
    return `<g transform="rotate(${rot} ${cx} ${cy})">
      <line x1="${cx}" y1="${cy + 14}" x2="${cx}" y2="${cy - 12}" stroke="${S}" stroke-width="3" stroke-linecap="round"/>
      <polyline points="${cx - 8},${cy - 4} ${cx},${cy - 14} ${cx + 8},${cy - 4}" fill="none" stroke="${S}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    </g>`;
  }

  const BANK = [
    // === 1. VISUAL MATRICES & PATTERN REASONING (6) ===
    {
      id: 1, category: "מטריצות ותבניות", difficulty: "easy",
      prompt: "השלימו את המשבצת החסרה במטריצה (2x2):",
      visual: svgBox(cell(10,10)+shape("circle",41,41,14,"none")+cell(82,10)+shape("square",113,41,14,"none")+cell(10,82)+shape("circle",41,113,14,F)+cell(82,82)+qMark(113,113),154,154),
      options: [optSvg(shape("square",32,32,15,F)), optSvg(shape("square",32,32,15,"none")), optSvg(shape("circle",32,32,15,F)), optSvg(shape("triangle",32,32,15,F))],
      correct: 0, explanation: "השורה הראשונה ריקה והשנייה מלאה, ולכן בעמודה השנייה נדרש ריבוע מלא."
    },
    {
      id: 2, category: "מטריצות ותבניות", difficulty: "easy",
      prompt: "איזו צורה ממשיכה את המטריצה?",
      visual: svgBox(cell(10,10)+shape("triangle",41,43,15,"none")+cell(82,10)+shape("triangle",113,43,15,F)+cell(10,82)+shape("diamond",41,113,15,"none")+cell(82,82)+qMark(113,113),154,154),
      options: [optSvg(shape("diamond",32,32,16,F)), optSvg(shape("diamond",32,32,16,"none")), optSvg(shape("triangle",32,34,15,F)), optSvg(shape("circle",32,32,15,F))],
      correct: 0, explanation: "בכל שורה הצורה השמאלית ריקה והימנית מלאה באותה צורה."
    },
    {
      id: 3, category: "מטריצות ותבניות", difficulty: "medium",
      prompt: "התא השלישי בכל שורה הוא איחוד של השניים הראשונים. מה חסר?",
      visual: svgBox(
        cell(10,10)+`<line x1="25" y1="41" x2="57" y2="41" stroke="${S}" stroke-width="3"/>`+
        cell(82,10)+`<line x1="113" y1="25" x2="113" y2="57" stroke="${S}" stroke-width="3"/>`+
        cell(154,10)+`<line x1="169" y1="41" x2="201" y2="41" stroke="${S}" stroke-width="3"/><line x1="185" y1="25" x2="185" y2="57" stroke="${S}" stroke-width="3"/>`+
        cell(10,82)+shape("circle",41,113,15,"none")+
        cell(82,82)+`<circle cx="113" cy="113" r="5" fill="${F}"/>`+
        cell(154,82)+qMark(185,113), 226, 154),
      options: [optSvg(shape("circle",32,32,16,"none")+`<circle cx="32" cy="32" r="5" fill="${F}"/>`), optSvg(shape("square",32,32,16,"none")+`<circle cx="32" cy="32" r="5" fill="${F}"/>`), optSvg(shape("circle",32,32,16,F)), optSvg(`<circle cx="32" cy="32" r="6" fill="${F}"/>`)],
      correct: 0, explanation: "איחוד של עיגול חיצוני ונקודה מרכזית."
    },
    {
      id: 4, category: "מטריצות ותבניות", difficulty: "medium",
      prompt: "זהו את חוקיות ההיפוך בכל שורה:",
      visual: svgBox(cell(10,10)+arrow(41,41,0)+cell(82,10)+arrow(113,41,180)+cell(10,82)+arrow(41,113,90)+cell(82,82)+qMark(113,113),154,154),
      options: [optSvg(arrow(32,32,270)), optSvg(arrow(32,32,90)), optSvg(arrow(32,32,0)), optSvg(arrow(32,32,180))],
      correct: 0, explanation: "בכל שורה החץ הימני פונה לכיוון ההפוך (180°) מהשמאלי."
    },
    {
      id: 5, category: "מטריצות ותבניות", difficulty: "hard",
      prompt: "כלל XOR במטריצה: קו שמופיע בשני התאים הראשונים נמחק בתא השלישי. מה התוצאה?",
      visual: svgBox(
        cell(10,10)+`<line x1="25" y1="41" x2="57" y2="41" stroke="${S}" stroke-width="3"/><line x1="41" y1="25" x2="41" y2="57" stroke="${S}" stroke-width="3"/>`+
        cell(82,10)+`<line x1="97" y1="41" x2="129" y2="41" stroke="${S}" stroke-width="3"/>`+
        cell(154,10)+`<line x1="185" y1="25" x2="185" y2="57" stroke="${S}" stroke-width="3"/>`+
        cell(10,82)+shape("square",41,113,14,"none")+`<circle cx="41" cy="113" r="4" fill="${F}"/>`+
        cell(82,82)+shape("square",113,113,14,"none")+
        cell(154,82)+qMark(185,113), 226, 154),
      options: [optSvg(`<circle cx="32" cy="32" r="5" fill="${F}"/>`), optSvg(shape("square",32,32,14,"none")), optSvg(shape("square",32,32,14,"none")+`<circle cx="32" cy="32" r="5" fill="${F}"/>`), optSvg(shape("circle",32,32,14,"none"))],
      correct: 0, explanation: "הריבוע מופיע בשני התאים הראשונים ולכן נמחק; נשארת רק הנקודה המרכזית."
    },
    {
      id: 6, category: "מטריצות ותבניות", difficulty: "very_hard",
      prompt: "בכל שורה מספר הצלעות של התא השלישי הוא סכום הצלעות של שני הראשונים (במגבלת צורות). מה חסר?",
      visual: svgBox(
        cell(10,10)+textOpt("3").replace('width="64" height="64"','x="10" y="10" width="62" height="62"')+
        cell(82,10)+textOpt("4").replace('width="64" height="64"','x="82" y="10" width="62" height="62"')+
        cell(154,10)+textOpt("7").replace('width="64" height="64"','x="154" y="10" width="62" height="62"')+
        cell(10,82)+textOpt("5").replace('width="64" height="64"','x="10" y="82" width="62" height="62"')+
        cell(82,82)+textOpt("6").replace('width="64" height="64"','x="82" y="82" width="62" height="62"')+
        cell(154,82)+qMark(185,113), 226, 154),
      options: [textOpt("11"), textOpt("10"), textOpt("12"), textOpt("9")],
      correct: 0, explanation: "בכל שורה התא השלישי הוא סכום שני הראשונים: 5 + 6 = 11."
    },

    // === 2. NUMBER & LOGIC SEQUENCES (6) ===
    {
      id: 7, category: "סדרות מספרים", difficulty: "easy",
      prompt: "מהו המספר הבא בסדרה?",
      visual: svgBox(`<text x="160" y="62" text-anchor="middle" font-size="24" font-weight="800" fill="${S}">3 , 7 , 11 , 15 , ?</text>`),
      options: [textOpt("19"), textOpt("18"), textOpt("20"), textOpt("21")],
      correct: 0, explanation: "סדרה חשבונית: בכל צעד מוסיפים 4."
    },
    {
      id: 8, category: "סדרות מספרים", difficulty: "easy",
      prompt: "מהו המספר הבא בסדרה?",
      visual: svgBox(`<text x="160" y="62" text-anchor="middle" font-size="24" font-weight="800" fill="${S}">2 , 4 , 8 , 16 , ?</text>`),
      options: [textOpt("32"), textOpt("24"), textOpt("30"), textOpt("28")],
      correct: 0, explanation: "בכל צעד מכפילים ב-2."
    },
    {
      id: 9, category: "סדרות מספרים", difficulty: "medium",
      prompt: "זהו את חוקיות ההפרשים הגדלים:",
      visual: svgBox(`<text x="160" y="62" text-anchor="middle" font-size="24" font-weight="800" fill="${S}">2 , 4 , 7 , 11 , 16 , ?</text>`),
      options: [textOpt("22"), textOpt("21"), textOpt("23"), textOpt("20")],
      correct: 0, explanation: "ההפרשים הם +2, +3, +4, +5, ולכן ההפרש הבא הוא +6: 16+6=22."
    },
    {
      id: 10, category: "סדרות מספרים", difficulty: "medium",
      prompt: "סדרת פיבונאצ׳י: כל איבר הוא סכום שני הקודמים. מה הבא?",
      visual: svgBox(`<text x="160" y="62" text-anchor="middle" font-size="24" font-weight="800" fill="${S}">1 , 1 , 2 , 3 , 5 , 8 , ?</text>`),
      options: [textOpt("13"), textOpt("11"), textOpt("12"), textOpt("14")],
      correct: 0, explanation: "5 + 8 = 13."
    },
    {
      id: 11, category: "סדרות מספרים", difficulty: "hard",
      prompt: "שתי סדרות משולבות זו בזו. מהו המספר הבא?",
      visual: svgBox(`<text x="160" y="62" text-anchor="middle" font-size="22" font-weight="800" fill="${S}">10 , 2 , 8 , 4 , 6 , 8 , ?</text>`),
      options: [textOpt("4"), textOpt("16"), textOpt("5"), textOpt("2")],
      correct: 0, explanation: "המקומות האי-זוגיים יורדים ב-2 (10, 8, 6, 4), ולכן האיבר ה-7 הוא 4."
    },
    {
      id: 12, category: "סדרות מספרים", difficulty: "very_hard",
      prompt: "מהו המספר הבא בסדרת הקוביות?",
      visual: svgBox(`<text x="160" y="62" text-anchor="middle" font-size="22" font-weight="800" fill="${S}">1 , 8 , 27 , 64 , ?</text>`),
      options: [textOpt("125"), textOpt("100"), textOpt("96"), textOpt("128")],
      correct: 0, explanation: "חזקות שלישיות: 1³, 2³, 3³, 4³, 5³ = 125."
    },

    // === 3. SPATIAL & MENTAL ROTATION (6) ===
    {
      id: 13, category: "רוטציה מרחבית", difficulty: "easy",
      prompt: "סובבו את החץ 90° עם כיוון השעון. מה יתקבל?",
      visual: svgBox(arrow(160, 55, 0)),
      options: [optSvg(arrow(32,32,90)), optSvg(arrow(32,32,270)), optSvg(arrow(32,32,180)), optSvg(arrow(32,32,0))],
      correct: 0, explanation: "חץ למעלה מסובב ב-90° עם השעון פונה ימינה."
    },
    {
      id: 14, category: "רוטציה מרחבית", difficulty: "easy",
      prompt: "שקפו את המשולש במראה אנכית (ימין↔שמאל):",
      visual: svgBox(`<polygon points="100,25 100,85 135,85" fill="${F}" stroke="${S}" stroke-width="2.4"/><line x1="160" y1="20" x2="160" y2="90" stroke="${M}" stroke-dasharray="5 4"/>`),
      options: [optSvg(`<polygon points="46,16 46,48 18,48" fill="${F}" stroke="${S}" stroke-width="2.4"/>`), optSvg(`<polygon points="18,16 18,48 46,48" fill="${F}" stroke="${S}" stroke-width="2.4"/>`), optSvg(`<polygon points="18,16 46,16 46,48" fill="${F}" stroke="${S}" stroke-width="2.4"/>`), optSvg(`<polygon points="18,16 46,16 18,48" fill="${F}" stroke="${S}" stroke-width="2.4"/>`)],
      correct: 0, explanation: "בשיקוף אנכי הצלע האנכית עוברת לצד ימין."
    },
    {
      id: 15, category: "רוטציה מרחבית", difficulty: "medium",
      prompt: "סובבו את הצורה ב-180°:",
      visual: svgBox(`<polyline points="140,30 140,80 180,80" fill="none" stroke="${S}" stroke-width="5" stroke-linecap="round"/>`),
      options: [optSvg(`<polyline points="42,48 42,16 18,16" fill="none" stroke="${S}" stroke-width="5" stroke-linecap="round"/>`), optSvg(`<polyline points="18,16 18,48 42,48" fill="none" stroke="${S}" stroke-width="5" stroke-linecap="round"/>`), optSvg(`<polyline points="18,48 18,16 42,16" fill="none" stroke="${S}" stroke-width="5" stroke-linecap="round"/>`), optSvg(`<polyline points="42,16 42,48 18,48" fill="none" stroke="${S}" stroke-width="5" stroke-linecap="round"/>`)],
      correct: 0, explanation: "סיבוב 180° הופך את הפינה משמאל-למטה לימין-למעלה."
    },
    {
      id: 16, category: "רוטציה מרחבית", difficulty: "medium",
      prompt: "כמה משולשים יש בצורה (כולל הגדול)?",
      visual: svgBox(`<polygon points="160,15 95,95 225,95" fill="none" stroke="${S}" stroke-width="2.4"/><line x1="160" y1="15" x2="160" y2="95" stroke="${S}" stroke-width="2.4"/>`),
      options: [textOpt("3"), textOpt("2"), textOpt("4"), textOpt("1")],
      correct: 0, explanation: "משולש ימני, משולש שמאלי והמשולש הגדול — סה\"כ 3."
    },
    {
      id: 17, category: "רוטציה מרחבית", difficulty: "hard",
      prompt: "לאיזו קובייה מתקפלת הפריסה (שתי הפאות הכחולות נגדיות)?",
      visual: svgBox(cell(60,35,30,30)+`<rect x="62" y="37" width="26" height="26" fill="${F}"/>`+cell(92,35,30,30)+cell(124,35,30,30)+`<rect x="126" y="37" width="26" height="26" fill="${F}"/>`+cell(156,35,30,30)+cell(92,3,30,30)+cell(92,67,30,30),240,104),
      options: [
        optSvg(`<polygon points="16,22 32,12 48,22 32,32" fill="none" stroke="${S}" stroke-width="2"/><polygon points="16,22 32,32 32,52 16,42" fill="${F}" stroke="${S}" stroke-width="2"/><polygon points="32,32 48,22 48,42 32,52" fill="none" stroke="${S}" stroke-width="2"/>`),
        optSvg(`<polygon points="16,22 32,12 48,22 32,32" fill="${F}" stroke="${S}" stroke-width="2"/><polygon points="16,22 32,32 32,52 16,42" fill="${F}" stroke="${S}" stroke-width="2"/><polygon points="32,32 48,22 48,42 32,52" fill="none" stroke="${S}" stroke-width="2"/>`),
        optSvg(`<polygon points="16,22 32,12 48,22 32,32" fill="${F}" stroke="${S}" stroke-width="2"/><polygon points="16,22 32,32 32,52 16,42" fill="${F}" stroke="${S}" stroke-width="2"/><polygon points="32,32 48,22 48,42 32,52" fill="${F}" stroke="${S}" stroke-width="2"/>`),
        optSvg(`<polygon points="16,22 32,12 48,22 32,32" fill="none" stroke="${S}" stroke-width="2"/><polygon points="16,22 32,32 32,52 16,42" fill="${F}" stroke="${S}" stroke-width="2"/><polygon points="32,32 48,22 48,42 32,52" fill="${F}" stroke="${S}" stroke-width="2"/>`)
      ],
      correct: 0, explanation: "פאות נגדיות לעולם אינן נוגעות זו בזו באותה זווית ראייה."
    },
    {
      id: 18, category: "רוטציה מרחבית", difficulty: "very_hard",
      prompt: "סיבוב 270° עם כיוון השעון שווה לסיבוב של:",
      visual: svgBox(arrow(160, 55, 0)),
      options: [longTextOpt("90° נגד כיוון השעון"), longTextOpt("90° עם כיוון השעון"), longTextOpt("180°"), longTextOpt("45° נגד כיוון השעון")],
      correct: 0, explanation: "360° - 270° = 90° בכיוון ההפוך."
    },

    // === 4. FORMAL LOGIC & SYLLOGISMS (6) ===
    {
      id: 19, category: "לוגיקה פורמלית", difficulty: "easy",
      prompt: "כל האלפים הם בתים. כל הבתים הם גימלים. מה נובע בהכרח?",
      visual: svgBox(`<text x="160" y="60" text-anchor="middle" font-size="18" font-weight="700" fill="${S}">א ⊂ ב ⊂ ג</text>`),
      options: [longTextOpt("כל האלפים הם גימלים"), longTextOpt("כל הגימלים הם אלפים"), longTextOpt("אין אלפים שהם גימלים"), longTextOpt("חלק מהגימלים אינם בתים")],
      correct: 0, explanation: "טרנזיטיביות פשוטה: אם א' בתוך ב' וב' בתוך ג', אז א' בתוך ג'."
    },
    {
      id: 20, category: "לוגיקה פורמלית", difficulty: "easy",
      prompt: "דן גבוה מרון. רון גבוה מגיל. מי הנמוך ביותר?",
      visual: svgBox(`<text x="160" y="60" text-anchor="middle" font-size="18" font-weight="700" fill="${S}">דן &gt; רון &gt; גיל</text>`),
      options: [longTextOpt("גיל"), longTextOpt("רון"), longTextOpt("דן"), longTextOpt("אי אפשר לדעת")],
      correct: 0, explanation: "מהסדר הנתון גיל הוא הנמוך ביותר."
    },
    {
      id: 21, category: "לוגיקה פורמלית", difficulty: "medium",
      prompt: "אם יורד גשם אז הכביש רטוב. הכביש אינו רטוב. מה נובע?",
      visual: svgBox(`<text x="160" y="60" text-anchor="middle" font-size="18" font-weight="700" fill="${S}">P → Q , ¬Q</text>`),
      options: [longTextOpt("לא יורד גשם"), longTextOpt("יורד גשם"), longTextOpt("ייתכן שיורד גשם"), longTextOpt("אין קשר לוגי")],
      correct: 0, explanation: "חוק המודוס טולנס (Modus Tollens): משלילת התוצאה נובעת שלילת הסיבה."
    },
    {
      id: 22, category: "לוגיקה פורמלית", difficulty: "medium",
      prompt: "אף ריבוע אינו עיגול. כל הכחולים הם ריבועים. מה נובע?",
      visual: svgBox(`<text x="160" y="60" text-anchor="middle" font-size="18" font-weight="700" fill="${S}">כחול ⊂ ריבוע , ריבוע ∩ עיגול = ∅</text>`),
      options: [longTextOpt("אף כחול אינו עיגול"), longTextOpt("חלק מהכחולים עיגולים"), longTextOpt("כל העיגולים כחולים"), longTextOpt("אף ריבוע אינו כחול")],
      correct: 0, explanation: "אם הכחולים בתוך הריבועים ולריבועים אין חפיפה עם עיגולים, אף כחול אינו עיגול."
    },
    {
      id: 23, category: "לוגיקה פורמלית", difficulty: "hard",
      prompt: "רק מנויים רשאים להיכנס. יוסי נכנס. מה נכון בהכרח?",
      visual: svgBox(`<text x="160" y="60" text-anchor="middle" font-size="18" font-weight="700" fill="${S}">כניסה → מנוי</text>`),
      options: [longTextOpt("יוסי הוא מנוי"), longTextOpt("כל המנויים נכנסו"), longTextOpt("יוסי אינו מנוי"), longTextOpt("אי אפשר לדעת")],
      correct: 0, explanation: "המילה 'רק' מגדירה תנאי הכרחי: כניסה מחייבת מנוי."
    },
    {
      id: 24, category: "לוגיקה פורמלית", difficulty: "very_hard",
      prompt: "אם הטענה 'כל המפתחות פותחים את הדלת' שקרית, מה נכון בהכרח?",
      visual: svgBox(`<text x="160" y="60" text-anchor="middle" font-size="18" font-weight="700" fill="${S}">¬(∀x P(x))</text>`),
      options: [longTextOpt("קיים לפחות מפתח אחד שאינו פותח"), longTextOpt("אף מפתח אינו פותח"), longTextOpt("חלק מהמפתחות פותחים"), longTextOpt("כל הדלתות נעולות")],
      correct: 0, explanation: "שלילה לוגית של 'לכל' היא 'קיים לפחות אחד שלא'."
    },

    // === 5. VERBAL / STRUCTURAL ANALOGIES (6) ===
    {
      id: 25, category: "אנלוגיות מבניות", difficulty: "easy",
      prompt: "פרק : ספר  כמו  _____ : _____",
      visual: svgBox(`<text x="160" y="60" text-anchor="middle" font-size="20" font-weight="800" fill="${S}">פרק : ספר</text>`),
      options: [longTextOpt("חדר : דירה"), longTextOpt("מכונית : כביש"), longTextOpt("עץ : עלה"), longTextOpt("מים : שתייה")],
      correct: 0, explanation: "יחס של חלק משלם: פרק הוא חלק מספר, כמו שחדר הוא חלק מדירה."
    },
    {
      id: 26, category: "אנלוגיות מבניות", difficulty: "easy",
      prompt: "חום : קור  כמו  _____ : _____",
      visual: svgBox(`<text x="160" y="60" text-anchor="middle" font-size="20" font-weight="800" fill="${S}">חום : קור</text>`),
      options: [longTextOpt("אור : חושך"), longTextOpt("שמש : יום"), longTextOpt("גשם : מטרייה"), longTextOpt("ספר : קריאה")],
      correct: 0, explanation: "יחס של הפכים."
    },
    {
      id: 27, category: "אנלוגיות מבניות", difficulty: "medium",
      prompt: "סיבה : תוצאה  כמו  _____ : _____",
      visual: svgBox(`<text x="160" y="60" text-anchor="middle" font-size="20" font-weight="800" fill="${S}">יובש : סדק</text>`),
      options: [longTextOpt("רשלנות : טעות"), longTextOpt("שולחן : כיסא"), longTextOpt("גדול : ענק"), longTextOpt("עט : כתיבה")],
      correct: 0, explanation: "יחס של גורם ותוצאה: רשלנות גורמת לטעות."
    },
    {
      id: 28, category: "אנלוגיות מבניות", difficulty: "medium",
      prompt: "טפטוף : מבול  כמו  _____ : _____",
      visual: svgBox(`<text x="160" y="60" text-anchor="middle" font-size="20" font-weight="800" fill="${S}">טפטוף : מבול</text>`),
      options: [longTextOpt("לחישה : צעקה"), longTextOpt("לילה : חושך"), longTextOpt("מהר : ריצה"), longTextOpt("עין : ראייה")],
      correct: 0, explanation: "יחס של עוצמה/דרגה: מבול הוא עוצמה גבוהה של טפטוף, וצעקה היא עוצמה גבוהה של לחישה."
    },
    {
      id: 29, category: "אנלוגיות מבניות", difficulty: "hard",
      prompt: "סקיצה : ציור  כמו  _____ : _____",
      visual: svgBox(`<text x="160" y="60" text-anchor="middle" font-size="20" font-weight="800" fill="${S}">סקיצה : ציור</text>`),
      options: [longTextOpt("טיוטה : מאמר"), longTextOpt("מכחול : צבע"), longTextOpt("מסגרת : תמונה"), longTextOpt("תו : כינור")],
      correct: 0, explanation: "שלב הכנה מוקדם לגרסה הסופית."
    },
    {
      id: 30, category: "אנלוגיות מבניות", difficulty: "very_hard",
      prompt: "מצפן : ניווט  כמו  _____ : _____",
      visual: svgBox(`<text x="160" y="60" text-anchor="middle" font-size="20" font-weight="800" fill="${S}">מצפן : ניווט</text>`),
      options: [longTextOpt("מדחום : מדידת חום"), longTextOpt("כביש : נסיעה"), longTextOpt("מפה : מדינה"), longTextOpt("שעון : דקה")],
      correct: 0, explanation: "כלי שייעודו המדויק הוא ביצוע הפעולה."
    }
  ];

  root.IQ_QUESTION_BANK = BANK;
})(typeof window !== "undefined" ? window : global);
