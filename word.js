// Builds the day-of sheet as a Word (.docx) file. Needs docx.umd.js loaded first.
window.cvWord = (function () {
  const D = () => window.docx;
  const RED = "E8262C";
  const fmtDate = d => { if (!d) return ""; const [y, m, dd] = d.split("-").map(Number); return new Date(y, m - 1, dd).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }); };
  const fmtTime = t => { if (!t) return ""; const [h, mm] = t.split(":").map(Number); return new Date(2000, 0, 1, h, mm).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }); };

  const EV0 = ["Wedding ceremony", "Guests arrive at reception", "Bridal party introductions", "Couple's entrance", "First dance", "Father/daughter dance", "Mother/son dance", "Dinner / prayer", "Toasts", "Cake cutting", "Bouquet toss", "Garter removal", "Garter toss", "Dancing", "Last dance"];
  const CER0 = ["Parents / grandparents walk", "Officiant / groom walk", "Bridal party entrance", "Bride entrance", "Recessional exit walk"];
  const ph = v => { let d = String(v || "").replace(/\D/g, ""); if (d.length === 11 && d[0] === "1") d = d.slice(1); return d.length === 10 ? `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}` : (v || ""); };
  const songsOf = w => (w.songs && !Array.isArray(w.songs)) ? w.songs : {};
  const role = (r, d) => (r === undefined || r === null) ? d : (r === "__other" ? "" : r);
  const filled = r => r.artist || r.title || r.link;

  // The "filled in" percentage. Each list counts up to a target (4 pairs, 10 reception moments, 10 dinner and 10 dance
  // songs, 5 ceremony songs if ceremony music is Yes). When a couple removes a row with the ×, the target drops by one,
  // because it means they aren't doing that one. "We're finished" sets it to 100%.
  function progress(w) {
    const i = w.info || {}, p = w.party || {}, ev = w.timeline, s = songsOf(w);
    if (i.finished) return 100;
    const simple = [i.time, i.endTime, i.location, i.venueAddress, i.coordinator,
      (i.dinnerGenres || []).length || i.dinnerOther, (i.partyGenres || []).length || i.partyOther,
      p.bParents || p.gParents,
      (p.bHonor || []).some(r => r.name) || (p.gHonor || []).some(r => r.name), p.announce];
    let need = simple.length, got = simple.filter(Boolean).length;
    const group = (target, list, ok) => { need += target; got += Math.min(target, (list || []).filter(ok).length); };
    group(Math.min(4, p.pairs ? p.pairs.length : 4), p.pairs, r => r.b || r.g);                          // wedding party pairs
    group(Math.min(10, ev ? ev.length : 15), ev, r => r.time && (/toast|dinner/i.test(r.name || "") || r.song || r.link));   // reception moments (toasts and dinner only need a time)
    group(Math.max(0, 10 - (i.cut_dinner || 0)), s.dinner, filled);                                       // dinner songs
    group(Math.max(0, 10 - (i.cut_dance || 0)), s.dance, filled);                                         // dance songs
    if (i.ceremony === "yes") group(Math.min(5, w.ceremony ? w.ceremony.length : 5), w.ceremony, r => r.song || r.link);   // ceremony songs
    return need ? Math.round(100 * got / need) : 100;
  }

  function build(w, logoBytes) {
    const { Document, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, ImageRun, BorderStyle, ShadingType, ExternalHyperlink, AlignmentType, TableLayoutType } = D();
    const PAGE = 10440;   // letter width minus 0.625in margins, in twips
    const i = w.info || {}, p = w.party || {}, ev = w.timeline || EV0.map(name => ({ name })), s = songsOf(w);
    const t = (text, o = {}) => new TextRun({ text: String(text ?? ""), size: 22, ...o });
    const para = (runs, o = {}) => new Paragraph({ children: Array.isArray(runs) ? runs : [runs], spacing: { after: 60 }, ...o });
    const link = url => /^https?:\/\//i.test(url || "") ? new ExternalHyperlink({ link: url, children: [new TextRun({ text: url, style: "Hyperlink", size: 18, color: "1155CC", underline: {} })] }) : t(url || "", { size: 18 });
    const h = (text, o = {}) => new Paragraph({ children: [new TextRun({ text, bold: true, size: 28, color: RED })], spacing: { before: 280, after: 100 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: RED, space: 2 } }, keepNext: true, ...o });
    // Cells are built by table() so each one gets an exact, fixed width.
    const cell = (content, o = {}) => ({ content, o });
    const head = text => cell(para(t(text, { bold: true })), { shading: { type: ShadingType.CLEAR, color: "auto", fill: "F1F1F1" } });
    const table = (rows, parts) => {
      const total = parts.reduce((a, b) => a + b, 0), widths = parts.map(x => Math.round(x * PAGE / total));
      return new Table({ width: { size: PAGE, type: WidthType.DXA }, columnWidths: widths, layout: TableLayoutType.FIXED,
        rows: rows.map((r, k) => { let col = 0;
          return new TableRow({ cantSplit: true, tableHeader: k === 0 && r.header, children: r.cells.map(c => {
            const span = c.o.columnSpan || 1, wd = widths.slice(col, col + span).reduce((a, b) => a + b, 0); col += span;
            return new TableCell({ children: (Array.isArray(c.content) ? c.content : [c.content]).map(x => x instanceof Paragraph ? x : para(t(x))),
              margins: { top: 60, bottom: 60, left: 100, right: 100 }, width: { size: wd, type: WidthType.DXA }, ...c.o });
          }) }); }) });
    };
    const person = (label, n, say) => para([t(label ? label + ": " : "", { bold: true }), t(n || ""), ...(say ? [t("  (say: " + say + ")", { italics: true, color: "555555" })] : [])]);
    const songCell = r => [para(t(r.song || "")), ...(r.link ? [para(short(r.link))] : []), ...(r.note ? [para(t(r.note, { italics: true, color: "555555" }))] : [])];
    const short = url => /^https?:\/\//i.test(url || "") ? new ExternalHyperlink({ link: url, children: [new TextRun({ text: "Link", style: "Hyperlink", size: 22, color: "1155CC", underline: {} })] }) : t(url || "");
    const songList = (key, links = true) => { const it = (s[key] || []).filter(filled);
      if (!it.length) return [para(t("None", { color: "777777" }))];
      if (!links) return [table([{ header: true, cells: [head("#"), head("Artist"), head("Song title")] },
        ...it.map((x, k) => ({ cells: [cell(String(k + 1)), cell(x.artist), cell(x.title)] }))], [5, 47, 48])];
      return [table([{ header: true, cells: [head("#"), head("Artist"), head("Song title"), head("YouTube")] },
        ...it.map((x, k) => ({ cells: [cell(String(k + 1)), cell(x.artist), cell(x.title), cell(para(x.link ? short(x.link) : t("")))] }))], [5, 40, 44, 11])]; };

    const fam = (list, b, g) => { if (b || g) return [{ b: b || "", g: g || "" }]; const L = (list || []).filter(r => r.b || r.g); return L.length ? L : [{ b: "", g: "" }]; };
    const noteFor = k => i[k] ? [para([t("Special notes: ", { bold: true }), t(i[k])])] : [];
    const kids = [];
    const C = AlignmentType.CENTER;
    // When both ceremony music and cocktail hour are filled in, page 1 gets crowded, so the logo shrinks to keep Introductions on page 2.
    const LOGO = i.ceremony === "yes" && i.cocktail === "yes" ? { width: 154, height: 144 } : { width: 220, height: 206 };
    if (logoBytes) kids.push(new Paragraph({ alignment: C, children: [new ImageRun({ data: logoBytes, transformation: LOGO })] }));
    kids.push(para(t("Wedding Day Sheet", { color: RED, bold: true, size: 46 }), { alignment: C }));
    kids.push(new Paragraph({ alignment: C, children: [new TextRun({ text: i.couple || "Wedding", bold: true, size: 44 })], spacing: { after: 160 } }));
    const times = [fmtTime(i.time), fmtTime(i.endTime)].filter(Boolean).join(" – ");
    kids.push(table([
      { cells: [head("Event date"), cell(fmtDate(i.date)), head("Start – end time"), cell(times)] },
      { cells: [head("Venue name"), cell(i.location), head("Venue address"), cell(i.venueAddress)] },
      { cells: [head("Event coordinator"), cell(i.coordinator), head("Coordinator phone"), cell(ph(i.coordPhone))] },
      { cells: [head("Expected guests"), cell(i.guests), head("Ceremony music"), cell(i.ceremony === "yes" ? "Yes" : "No")] },
    ], [20, 30, 21, 29]));

    if (i.ceremony === "yes") {
      kids.push(h("Ceremony music"));
      kids.push(table([{ header: true, cells: [head("#"), head("Moment"), head("Artist / song")] },
        ...(w.ceremony || CER0.map(name => ({ name }))).map((r, k) => ({ cells: [cell(String(k + 1)), cell(r.name), cell(songCell(r))] }))], [5, 40, 55]));
      kids.push(...noteFor("notesCer"));
    }

    if (i.cocktail === "yes") {
      kids.push(h("Cocktail hour"));
      kids.push(para([t("Music: ", { bold: true }), t([...(i.cocktailGenres || []), i.cocktailOther].filter(Boolean).join(", "))]));
      [i.cocktailPlaylist1, i.cocktailPlaylist2].forEach((u, k) => { if (u) kids.push(para([t(`Playlist ${k + 1}: `, { bold: true }), short(u)])); });
      if (i.cocktailSongs === "yes") kids.push(para(t("Song requests", { bold: true }), { spacing: { before: 120, after: 60 } }), ...songList("cocktail"));
      kids.push(...noteFor("notesCock"));
    }

    kids.push(h("Introductions (in order)", { pageBreakBefore: true }));   // always starts on a fresh page
    const pairs = (p.pairs || []).filter(r => r.b || r.g);
    const bh = (p.bHonor || []).filter(r => r.name), gh = (p.gHonor || []).filter(r => r.name);
    const hon = Math.max(bh.length, gh.length);
    kids.push(table([
      { header: true, cells: [head("Bride side"), head("Groom side")] },
      ...fam(p.grand, p.bGrand, p.gGrand).map(r => ({ cells: [cell(person("Grandparents", r.b)), cell(person("Grandparents", r.g))] })),
      ...fam(p.parents, p.bParents, p.gParents).map(r => ({ cells: [cell(person("Parents", r.b)), cell(person("Parents", r.g))] })),
      ...(p.family || []).filter(r => r.b || r.g).map(r => ({ cells: [cell(person("", r.b)), cell(person("", r.g))] })),
      ...pairs.map((r, k) => ({ cells: [cell(person(`${k + 1}. ${role(r.bRole, "Bridesmaid")}`, r.b, r.bs)), cell(person(role(r.gRole, "Groomsman"), r.g, r.gs))] })),
      ...Array.from({ length: hon }, (_, k) => ({ cells: [
        cell(bh[k] ? person(role(bh[k].role, "Maid of honor"), bh[k].name, bh[k].say) : ""),
        cell(gh[k] ? person(role(gh[k].role, "Best man"), gh[k].name, gh[k].say) : "")] })),
      { cells: [cell(para([t("Announce the couple as: ", { bold: true }), t(p.announce)]), { columnSpan: 2 })] },
    ], [50, 50]));
    kids.push(...noteFor("notesParty"));

    kids.push(h("Reception order of events"));
    kids.push(table([{ header: true, cells: [head("#"), head("Moment"), head("Time"), head("Artist / song")] },
      ...ev.map((r, k) => ({ cells: [cell(String(k + 1)), cell(r.name), cell(fmtTime(r.time)), cell(songCell(r))] }))], [5, 41, 15, 39]));
    kids.push(...noteFor("notesRec"));

    const toasts = (w.toasts || []).filter(r => r.name);
    if (toasts.length || i.toastOpen === "yes") {
      kids.push(h("Toasts"));
      if (toasts.length) kids.push(para([t("Toasts, in order: ", { bold: true }), t(toasts.map((r, k) => `${k + 1}. ${r.name}`).join("   "))]));
      if (i.toastOpen === "yes") kids.push(para([t("Open to guests: ", { bold: true }), t("Yes" + (i.toastBy === "guests" && i.toastGuests ? `, up to ${i.toastGuests} guests` : i.toastBy === "time" && i.toastMinutes ? `, about ${i.toastMinutes} minutes` : ""))]));
    }
    kids.push(h("Music vibe"));
    kids.push(para([t("Dinner: ", { bold: true }), t([...(i.dinnerGenres || []), i.dinnerOther].filter(Boolean).join(", "))]));
    kids.push(para([t("Party: ", { bold: true }), t([...(i.partyGenres || []), i.partyOther].filter(Boolean).join(", "))]));
    if (i.notes) kids.push(para([t("Special notes: ", { bold: true }), t(i.notes)]));

    kids.push(h("Reception song requests"));
    kids.push(para(t("Dinner list", { bold: true })), ...songList("dinner"));
    kids.push(para(t("Dance requests", { bold: true }), { spacing: { before: 160, after: 60 } }), ...songList("dance"), ...noteFor("notesSongs"));
    kids.push(h("Do not play"), ...songList("dnp", false), ...noteFor("notesDnp"));

    // Page is US Letter with 0.75in top and 0.9in bottom, so printers never clip the logo or the last line.
    return new Document({ creator: "Clean Vibes Entertainment", title: (i.couple || "Wedding") + " day sheet",
      styles: { default: { document: { run: { font: "Calibri", size: 22 } } } },
      sections: [{ properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1080, bottom: 1296, left: 900, right: 900, header: 540, footer: 540 } } }, children: kids }] });
  }

  async function download(w) {
    let logo = null;
    try { const r = await fetch("logo.png"); if (r.ok) logo = new Uint8Array(await r.arrayBuffer()); } catch { }
    const blob = await D().Packer.toBlob(build(w, logo));
    const name = ((w.info && w.info.couple) || "wedding").replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-") || "wedding";
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name + "-day-sheet.docx";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  return { build, download, progress };
})();
