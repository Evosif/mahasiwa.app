import PptxGenJS from "pptxgenjs";
import { withAuth, jsonError } from "@/lib/api";
import { SLIDE_THEMES, isTheme } from "@/lib/themes";
import { Presentation } from "@/models/Presentation";

export const GET = withAuth<{ id: string }>(async (_req, session, { id }) => {
  const p = await Presentation.findOne({ _id: id, userId: session.userId }).lean();
  if (!p) return jsonError("Presentasi tidak ditemukan", 404);
  const t = SLIDE_THEMES[isTheme(p.theme) ? p.theme : "biru"];

  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE"; // 13.33 x 7.5 in
  pptx.title = p.title ?? "Presentasi";
  pptx.author = session.name;

  p.slides.forEach((s, i) => {
    const slide = pptx.addSlide();
    const isCover = i === 0;
    if (isCover) {
      slide.background = { color: t.coverBg };
      slide.addShape(pptx.ShapeType.rect, { x: 0.8, y: 3.05, w: 1.2, h: 0.08, fill: { color: t.accent } });
      slide.addText(s.title ?? "", {
        x: 0.8, y: 1.3, w: 11.7, h: 1.7, fontSize: 40, bold: true, color: t.coverText, fontFace: "Calibri", valign: "bottom",
      });
      const sub = s.bullets.join(" • ") || session.name;
      if (sub) slide.addText(sub, { x: 0.8, y: 3.3, w: 11.7, h: 1.2, fontSize: 20, color: t.coverText, fontFace: "Calibri", valign: "top" });
    } else {
      slide.background = { color: t.bg };
      slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 0.18, h: 7.5, fill: { color: t.accent } });
      slide.addText(s.title ?? "", {
        x: 0.7, y: 0.4, w: 11.9, h: 1.0, fontSize: 30, bold: true, color: t.title, fontFace: "Calibri",
      });
      slide.addText(
        s.bullets.map((b) => ({ text: b, options: { bullet: { indent: 22 }, paraSpaceAfter: 10 } })),
        { x: 0.9, y: 1.6, w: 11.5, h: 5.2, fontSize: 20, color: t.text, fontFace: "Calibri", valign: "top" },
      );
      slide.addText(`${i + 1}`, { x: 12.3, y: 6.9, w: 0.7, h: 0.4, fontSize: 11, color: t.accent, align: "right" });
    }
    if (s.notes) slide.addNotes(s.notes);
  });

  const buffer = (await pptx.write({ outputType: "nodebuffer" })) as Buffer;
  const name = (p.title ?? "presentasi").replace(/[^\p{L}\p{N} _-]/gu, "").slice(0, 80) || "presentasi";
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(name)}.pptx`,
    },
  });
});
