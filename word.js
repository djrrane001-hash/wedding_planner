// Builds the day-of sheet as a Word (.docx) file. Needs docx.umd.js loaded first.
window.cvWord = (function () {
  const D = () => window.docx;
  const RED = "E8262C";
  const fmtDate = d => { if (!d) return ""; const [y, m, dd] = d.split("-").map(Number); return new Date(y, m - 1, dd).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }); };
  const fmtTime = t => { if (!t) return ""; const [h, mm] = t.split(":").map(Number); return new Date(2000, 0, 1, h, mm).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }); };

  function build(w, logoBytes) {
    const { Document, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, HeadingLevel, ImageRun, BorderStyle, ShadingType, AlignmentType } = D();
    const i = w.info || {}, p = w.party || {}, ev = w.timeline || [], ce = (w.ceremony || []).filter(r => r.song), songs = w.songs || [];
    const t = (text, o = {}) => new TextRun({ text: String(text ?? ""), size: 22, ...o });
    const para = (runs, o = {}) => new Paragraph({ children: Array.isArray(runs) ? runs : [runs], spacing: { after: 60 }, ...o });
    const h = text => new Paragraph({ children: [new TextRun({ text, bold: true, size: 28, color: RED })], spacing: { before: 280, after: 100 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: RED, space: 2 } }, keepNext: true });
    const cell = (content, o = {}) => new TableCell({ children: (Array.isArray(content) ? content : [content]).map(c => c instanceof Paragraph ? c : para(t(c))),
      margins: { top: 60, bottom: 60, left: 100, right: 100 }, ...o });
    const head = text => cell(para(t(text, { bold: true })), { shading: { type: ShadingType.CLEAR, color: "auto", fill: "F1F1F1" } });
    const table = (rows, widths) => new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, columnWidths: widths,
      rows: rows.map((r, k) => new TableRow({ cantSplit: true, tableHeader: k === 0 && r.header, children: r.cells })) });
    const named = (n, say) => para([t(n || ""), ...(say ? [t("  (say: " + say + ")", { italics: true, color: "555555" })] : [])]);
    const songList = list => { const it = songs.filter(s => s.list === list);
      return it.length ? it.map((s, k) => para(t(`${k + 1}. ${s.artist || ""}${s.artist && s.title ? " – " : ""}${s.title || ""}`))) : [para(t("None", { color: "777777" }))]; };

    const kids = [];
    if (logoBytes) kids.push(new Paragraph({ children: [new ImageRun({ data: logoBytes, transformation: { width: 110, height: 110 } })] }));
    kids.push(para(t("Clean Vibes Entertainment · Wedding day sheet", { color: RED, bold: true })));
    kids.push(new Paragraph({ children: [new TextRun({ text: i.couple || "Wedding", bold: true, size: 44 })], spacing: { after: 160 } }));
    kids.push(table([
      { cells: [head("Date"), cell(fmtDate(i.date)), head("Start time"), cell(fmtTime(i.time))] },
      { cells: [head("Location"), cell(i.location, { columnSpan: 3 })] },
      { cells: [head("Coordinator"), cell([i.coordinator, i.coordPhone].filter(Boolean).join(" · "), { columnSpan: 3 })] },
      { cells: [head("Guests"), cell(i.guests, { columnSpan: 3 })] },
    ], [1800, 3000, 1600, 2600]));

    kids.push(h("Music"));
    kids.push(para([t("Dinner: ", { bold: true }), t([...(i.dinnerGenres || []), i.dinnerOther].filter(Boolean).join(", "))]));
    kids.push(para([t("Party: ", { bold: true }), t([...(i.partyGenres || []), i.partyOther].filter(Boolean).join(", "))]));
    if (i.notes) kids.push(para([t("Notes: ", { bold: true }), t(i.notes)]));

    kids.push(h("Introductions (in order)"));
    const pairs = (p.pairs || []).filter(r => r.b || r.g);
    kids.push(table([
      { header: true, cells: [head("Bride side"), head("Groom side")] },
      { cells: [cell("Grandparents: " + (p.bGrand || "")), cell("Grandparents: " + (p.gGrand || ""))] },
      { cells: [cell("Parents: " + (p.bParents || "")), cell("Parents: " + (p.gParents || ""))] },
      ...pairs.map((r, k) => ({ cells: [cell(named(`${k + 1}. ${r.b || ""}`, r.bs)), cell(named(r.g, r.gs))] })),
      { cells: [cell(named("Maid/matron of honor: " + (p.moh || ""), p.mohSay)), cell(named("Best man: " + (p.bestMan || ""), p.bestManSay))] },
      { cells: [cell(para([t("Announce the couple as: ", { bold: true }), t(p.announce)]), { columnSpan: 2 })] },
    ], [4500, 4500]));

    kids.push(h("Reception order of events"));
    kids.push(table([{ header: true, cells: [head("#"), head("Moment"), head("Time"), head("Artist / song")] },
      ...ev.map((r, k) => ({ cells: [cell(String(k + 1)), cell(r.name), cell(fmtTime(r.time)), cell(r.song)] }))], [500, 3200, 1300, 4000]));

    if (ce.length) {
      kids.push(h("Ceremony music"));
      kids.push(table([{ header: true, cells: [head("#"), head("Moment"), head("Artist / song")] },
        ...(w.ceremony || []).map((r, k) => ({ cells: [cell(String(k + 1)), cell(r.name), cell(r.song)] }))], [500, 3800, 4700]));
    }
    kids.push(h("Dinner & general songs"), ...songList("dinner"));
    kids.push(h("Dance requests"), ...songList("dance"));
    kids.push(h("Do not play"), ...songList("dnp"));

    return new Document({ creator: "Clean Vibes Entertainment", title: (i.couple || "Wedding") + " day sheet",
      styles: { default: { document: { run: { font: "Calibri", size: 22 } } } },
      sections: [{ properties: { page: { margin: { top: 720, bottom: 720, left: 900, right: 900 } } }, children: kids }] });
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
  return { build, download };
})();
