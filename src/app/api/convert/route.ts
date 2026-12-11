import { NextResponse } from "next/server";
import { getVendorSession } from "@/lib/vendor-auth";

const MAX_TEXT_BYTES = 1_000_000; // .md/.txt
const MAX_CONVERT_BYTES = 10_000_000; // .pdf/.docx (converted markdown is saved, not original file)
const ALLOWED = new Set([".md", ".txt", ".pdf", ".docx"]);

function getExt(name: string) {
  const i = name.lastIndexOf(".");
  return i >= 0 ? name.slice(i).toLowerCase() : "";
}

function normalizeText(text: string) {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/\u0000/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function textToMarkdown(text: string, title: string) {
  const clean = normalizeText(text);
  if (!clean) return "";
  // If it already looks like markdown, keep it as-is.
  if (/^#{1,6}\s/m.test(clean)) return clean;
  return `# ${title}\n\n${clean}`;
}

export async function POST(req: Request) {
  try {
    const session = await getVendorSession();
    if (!session?.vid) {
      return NextResponse.json({ error: "Unauthorized. Please sign in again." }, { status: 401 });
    }

    const form = await req.formData();
    const file = form.get("file");

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "Choose a file to convert." }, { status: 400 });
    }

    const ext = getExt(file.name);
    if (!ALLOWED.has(ext)) {
      return NextResponse.json(
        { error: "Unsupported file type. Use .md, .txt, .docx, or .pdf." },
        { status: 400 }
      );
    }

    const isConvertible = ext === ".pdf" || ext === ".docx";
    const maxBytes = isConvertible ? MAX_CONVERT_BYTES : MAX_TEXT_BYTES;
    if (file.size > maxBytes) {
      return NextResponse.json(
        { error: isConvertible ? "PDF/DOCX file is too large (max 10 MB)." : "File is too large (max 1 MB)." },
        { status: 400 }
      );
    }

    const title = file.name.replace(/\.(md|txt|pdf|docx)$/i, "").trim() || "Document";
    const bytes = Buffer.from(await file.arrayBuffer());

    let markdown = "";

    if (ext === ".md" || ext === ".txt") {
      markdown = textToMarkdown(bytes.toString("utf8"), title);
    } else if (ext === ".docx") {
      const mammothMod = await import("mammoth");
      const mammoth = (mammothMod.default ?? mammothMod) as any;
      const result = await mammoth.convertToMarkdown({ buffer: bytes });
      markdown = normalizeText(result?.value || "");
      if (!markdown) markdown = textToMarkdown("", title);
    } else if (ext === ".pdf") {
      const pdfMod = await import("pdf-parse");
      const pdfParse = (pdfMod.default ?? pdfMod) as any;
      const result = await pdfParse(bytes);
      markdown = textToMarkdown(result?.text || "", title);
    }

    if (!markdown.trim()) {
      return NextResponse.json(
        { error: "No readable text was found in this file. Try another file or paste the text manually." },
        { status: 400 }
      );
    }

    if (markdown.length > 200_000) {
      return NextResponse.json(
        { error: "The converted document is too long (max 200,000 characters). Split it into smaller files." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      title,
      markdown,
      charCount: markdown.length,
      fileName: file.name,
    });
  } catch (err) {
    console.error("convert error", err);
    return NextResponse.json(
      { error: "Could not convert this file. Try a different file or paste the text manually." },
      { status: 500 }
    );
  }
}
