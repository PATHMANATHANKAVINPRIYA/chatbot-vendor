"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { addDocument, type ActionState } from "@/lib/action";
import { useToast } from "@/components/ui/toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const MAX_TEXT_FILE_BYTES = 1_000_000; // md/txt
const MAX_CONVERT_FILE_BYTES = 10_000_000; // pdf/docx (converted to markdown before save)
const MAX_CHARS = 200_000;
const ACCEPT = ".md,.txt,.pdf,.docx,text/markdown,text/plain,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

type Tab = "upload" | "text";
type Step = 1 | 2 | 3;

function getExt(name: string) {
  const i = name.lastIndexOf(".");
  return i >= 0 ? name.slice(i).toLowerCase() : "";
}
function isDocExt(ext: string) {
  return [".md", ".txt", ".pdf", ".docx"].includes(ext);
}
function isDirectSaveExt(ext: string) {
  return ext === ".md" || ext === ".txt";
}

export default function DocumentForm() {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("upload");
  const [step, setStep] = useState<Step>(1);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [converting, setConverting] = useState(false);
  const [checking, setChecking] = useState(false);
  const [contentChecked, setContentChecked] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [state, formAction, pending] = useActionState<ActionState, FormData>(addDocument, {});
  const lastOkRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (state.ok && state.ok !== lastOkRef.current) {
      lastOkRef.current = state.ok;
      toast(state.ok, "success");
      resetAll();
      setOpen(false);
    }
    if (state.error) {
      toast(state.error, "error");
    }
  }, [state, toast]);

  const selectedExt = selectedFile ? getExt(selectedFile.name) : "";
  const needsConvert = !!selectedFile && !isDirectSaveExt(selectedExt);
  const canDirectSave = !!selectedFile && isDirectSaveExt(selectedExt);

  function markDirty() {
    if (!dirty) setDirty(true);
  }

  function resetAll() {
    setTitle("");
    setContent("");
    setSelectedFile(null);
    setLocalError(null);
    setStatusMsg(null);
    setStep(1);
    setTab("upload");
    setDirty(false);
    setContentChecked(false);
    setConfirmClose(false);
    setConverting(false);
    setChecking(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function requestClose() {
    if (pending || converting) return;
    if (dirty) {
      setConfirmClose(true);
      return;
    }
    setOpen(false);
    resetAll();
  }

  function forceClose() {
    setOpen(false);
    resetAll();
  }

  function validateFile(file: File | null): string | null {
    if (!file || file.size === 0) return "Choose a file.";
    const ext = getExt(file.name);
    if (!isDocExt(ext)) return "Unsupported file type. Use .md, .txt, .docx, or .pdf.";
    const isConvertible = ext === ".pdf" || ext === ".docx";
    const maxBytes = isConvertible ? MAX_CONVERT_FILE_BYTES : MAX_TEXT_FILE_BYTES;
    if (file.size > maxBytes) {
      return isConvertible
        ? "This file is too large (max 10 MB)."
        : "This file is too large (max 1 MB).";
    }
    return null;
  }

  function validateContentText(t: string, c: string): string | null {
    if (!t.trim()) return "Add a title.";
    if (t.trim().length > 120) return "Title is too long (max 120 characters).";
    if (!c.trim()) return "Add some content.";
    if (c.length > MAX_CHARS) return `Content is too long (max ${MAX_CHARS.toLocaleString()} characters).`;
    return null;
  }

  function handleFileChange(file: File | null) {
    setSelectedFile(file);
    setLocalError(null);
    setStatusMsg(null);
    setContentChecked(false);
    if (file) {
      markDirty();
      if (!title.trim()) setTitle(file.name.replace(/\.(md|txt|pdf|docx)$/i, ""));
      const err = validateFile(file);
      if (err) setLocalError(err);
      else {
        const ext = getExt(file.name);
        setStatusMsg(
          isDirectSaveExt(ext)
            ? "File checked: .md/.txt can be saved directly, or load into editor for review."
            : "File checked: PDF/DOCX must be converted to Markdown before saving."
        );
      }
    }
  }

  async function handleConvert() {
    const err = validateFile(selectedFile);
    if (err) { setLocalError(err); toast(err, "error"); return; }
    if (!selectedFile) return;
    setLocalError(null);
    setStatusMsg(null);
    setConverting(true);
    try {
      const fd = new FormData();
      fd.append("file", selectedFile);
      const res = await fetch("/api/convert", { method: "POST", body: fd });
      const data = (await res.json()) as { ok?: boolean; error?: string; title?: string; markdown?: string; charCount?: number };
      if (!res.ok || !data.ok || !data.markdown) {
        const msg = data.error || "Could not convert this file.";
        setLocalError(msg); toast(msg, "error"); return;
      }
      if (!title.trim() && data.title) setTitle(data.title);
      setContent(data.markdown);
      setContentChecked(false);
      setDirty(true);
      setStep(2);
      setStatusMsg(`Converted "${selectedFile.name}" to Markdown (${(data.charCount ?? data.markdown.length).toLocaleString()} chars). Review/edit, then check & save.`);
      toast("Converted to Markdown. Review before saving.", "success");
    } catch {
      const msg = "Could not convert this file. Check your connection and try again.";
      setLocalError(msg); toast(msg, "error");
    } finally {
      setConverting(false);
    }
  }

  async function loadFileIntoEditor() {
    const err = validateFile(selectedFile);
    if (err) { setLocalError(err); toast(err, "error"); return; }
    if (!selectedFile) return;
    setConverting(true);
    setLocalError(null);
    try {
      const fd = new FormData();
      fd.append("file", selectedFile);
      const res = await fetch("/api/convert", { method: "POST", body: fd });
      const data = (await res.json()) as { ok?: boolean; error?: string; title?: string; markdown?: string; charCount?: number };
      if (!res.ok || !data.ok || !data.markdown) {
        const msg = data.error || "Could not load this file.";
        setLocalError(msg); toast(msg, "error"); return;
      }
      if (!title.trim() && data.title) setTitle(data.title);
      setContent(data.markdown);
      setContentChecked(false);
      setDirty(true);
      setStep(2);
      setStatusMsg(`Loaded "${selectedFile.name}" into editor. Review/edit, then check & save.`);
      toast("File loaded into editor.", "info");
    } catch {
      const msg = "Could not load file.";
      setLocalError(msg); toast(msg, "error");
    } finally {
      setConverting(false);
    }
  }

  function handleCheckContent() {
    setChecking(true);
    setLocalError(null);
    const err = validateContentText(title, content);
    window.setTimeout(() => {
      setChecking(false);
      if (err) { setContentChecked(false); setLocalError(err); toast(err, "error"); return; }
      setContentChecked(true);
      setStatusMsg("Content check passed. You can save the document now.");
      toast("Content looks good. Ready to save.", "success");
    }, 250);
  }

  function handleNextFromUpload() {
    setLocalError(null);
    const err = validateFile(selectedFile);
    if (err) { setLocalError(err); toast(err, "error"); return; }
    if (needsConvert) void handleConvert();
    else void loadFileIntoEditor();
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    setLocalError(null);
    if (tab === "text") {
      const err = validateContentText(title, content);
      if (err) { e.preventDefault(); setLocalError(err); toast(err, "error"); return; }
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    if (step === 1) {
      const err = validateFile(selectedFile);
      if (err) { e.preventDefault(); setLocalError(err); toast(err, "error"); return; }
      if (!canDirectSave) {
        e.preventDefault();
        const msg = "PDF/DOCX must be converted to Markdown first. Click Next / Convert.";
        setLocalError(msg); toast(msg, "error"); return;
      }
      if (fileInputRef.current && !fileInputRef.current.files?.length) {
        e.preventDefault();
        const msg = "Please choose the file again, or click “Next: Review & edit” to save the reviewed content.";
        setLocalError(msg); toast(msg, "error"); return;
      }
      return;
    }
    const err = validateContentText(title, content);
    if (err) { e.preventDefault(); setLocalError(err); toast(err, "error"); return; }
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  const progress = tab === "text" ? (contentChecked ? 100 : 50) : step === 1 ? 33 : step === 2 ? (contentChecked ? 90 : 66) : 100;
  const steps = tab === "text" ? ["Write content", "Check & save"] : ["Select file", "Convert / review", "Save"];
  const activeStepIndex = tab === "text" ? (contentChecked ? 1 : 0) : step - 1;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) { setOpen(true); setConfirmClose(false); }
        else requestClose();
      }}
    >
      <DialogTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm hover:opacity-95"
        >
          Add document
        </button>
      </DialogTrigger>

      <DialogContent
        showCloseButton
        className="max-h-[92vh] overflow-hidden p-0 sm:max-w-3xl"
        onInteractOutside={(e) => {
          if (dirty || pending || converting) {
            e.preventDefault();
            if (dirty) setConfirmClose(true);
          }
        }}
        onEscapeKeyDown={(e) => {
          if (dirty || pending || converting) {
            e.preventDefault();
            if (dirty) setConfirmClose(true);
          }
        }}
      >
        <div className="flex max-h-[92vh] flex-col overflow-hidden bg-card">
          <DialogHeader className="border-b border-border px-6 py-4 pr-12">
            <DialogTitle>Add a document</DialogTitle>
            <DialogDescription>Upload or write training content for the chatbot.</DialogDescription>
          </DialogHeader>

          {/* Progress */}
          <div className="border-b border-border bg-card px-6 py-3">
            <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
              <span>Progress</span>
              <span>{progress}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {steps.map((s, i) => (
                <span
                  key={s}
                  className={[
                    "rounded-full px-2.5 py-1 text-xs font-medium",
                    i === activeStepIndex ? "bg-primary text-primary-foreground" : i < activeStepIndex ? "bg-secondary text-secondary-foreground" : "bg-muted text-muted-foreground",
                  ].join(" ")}
                >
                  {i + 1}. {s}
                </span>
              ))}
            </div>
          </div>

          <form action={formAction} onSubmit={handleSubmit} className="overflow-y-auto bg-card px-6 py-5">
            <Tabs value={tab} onValueChange={(v) => { setTab(v as Tab); setLocalError(null); setStatusMsg(null); setContentChecked(false); setStep(1); }}>
              <TabsList>
                <TabsTrigger value="upload">Upload file</TabsTrigger>
                <TabsTrigger value="text">Write text</TabsTrigger>
              </TabsList>

              <div className="mt-4 space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-foreground">Title</label>
                  <input
                    name="title"
                    value={title}
                    onChange={(e) => { setTitle(e.target.value); markDirty(); setContentChecked(false); }}
                    placeholder="Title, e.g. Delivery and returns"
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none ring-ring focus:ring-2"
                    maxLength={120}
                  />
                </div>

                <TabsContent value="upload" className="mt-0 space-y-4">
                  {/* Keep file input mounted so selected file is preserved across steps */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    name="file"
                    accept={ACCEPT}
                    onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
                    className="hidden"
                  />

                  {step === 1 && (
                    <div className="space-y-3">
                      <div>
                        <label className="mb-1 block text-sm font-medium text-foreground">Document file</label>
                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="rounded-lg border border-input bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
                          >
                            Choose file
                          </button>
                          <span className="text-sm text-muted-foreground">{selectedFile ? selectedFile.name : "No file selected"}</span>
                        </div>
                        <p className="mt-2 text-xs text-muted-foreground">
                          Supported: <span className="font-medium text-foreground">.md, .txt, .docx, .pdf</span>. PDF/DOCX are converted to Markdown before saving (original file size is not the saved size).
                        </p>
                      </div>

                      {selectedFile && (
                        <div className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm">
                          <div className="font-medium text-foreground">{selectedFile.name}</div>
                          <div className="text-xs text-muted-foreground">
                            {(selectedFile.size / 1024).toFixed(1)} KB • {selectedExt || "unknown"} • {isDirectSaveExt(selectedExt) ? "Can save directly" : "Needs conversion to Markdown"}
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2">
                        {canDirectSave && (
                          <button type="submit" disabled={pending || converting} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-95 disabled:opacity-50">
                            {pending ? "Saving..." : "Save directly"}
                          </button>
                        )}
                        {selectedFile && (
                          <button type="button" onClick={handleNextFromUpload} disabled={converting || pending} className="rounded-lg border border-primary/30 bg-secondary px-4 py-2 text-sm font-medium text-secondary-foreground hover:bg-accent disabled:opacity-50">
                            {converting ? "Processing..." : needsConvert ? "Next: Convert to Markdown" : "Next: Review & edit"}
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {step === 2 && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <label className="block text-sm font-medium text-foreground">Review / edit Markdown content</label>
                        <button type="button" onClick={() => { setStep(1); setContentChecked(false); setStatusMsg(null); }} className="text-xs font-medium text-primary hover:underline">
                          Back to file
                        </button>
                      </div>
                      <textarea
                        name="content"
                        value={content}
                        onChange={(e) => { setContent(e.target.value); markDirty(); setContentChecked(false); }}
                        rows={14}
                        placeholder="Converted markdown will appear here..."
                        className="w-full rounded-lg border border-input bg-background px-3 py-2 font-mono text-sm text-foreground outline-none ring-ring focus:ring-2"
                      />
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>Use ## headings to split topics for better chatbot matching.</span>
                        <span className={content.length > MAX_CHARS ? "text-destructive" : ""}>{content.length.toLocaleString()} / {MAX_CHARS.toLocaleString()}</span>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={handleCheckContent} disabled={checking || pending} className="rounded-lg border border-input bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50">
                          {checking ? "Checking..." : "Check content"}
                        </button>
                        <button type="button" onClick={handleConvert} disabled={converting || !selectedFile || pending} className="rounded-lg border border-input bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50">
                          {converting ? "Converting..." : "Re-convert file"}
                        </button>
                        <button type="submit" disabled={pending || converting} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-95 disabled:opacity-50">
                          {pending ? "Saving..." : "Save document"}
                        </button>
                      </div>
                      {!contentChecked && content.trim() && <p className="text-xs text-muted-foreground">Tip: click “Check content” to validate before saving (or save directly).</p>}
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="text" className="mt-0 space-y-3">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-foreground">Content (Markdown/text)</label>
                    <textarea
                      name="content"
                      value={content}
                      onChange={(e) => { setContent(e.target.value); markDirty(); setContentChecked(false); }}
                      rows={14}
                      placeholder={"## Delivery time\nOrders ship within 2 days.\n\n## Return policy\nReturns are accepted within 7 days."}
                      className="w-full rounded-lg border border-input bg-background px-3 py-2 font-mono text-sm text-foreground outline-none ring-ring focus:ring-2"
                    />
                    <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
                      <span>Use ## headings to split topics for better chatbot matching.</span>
                      <span className={content.length > MAX_CHARS ? "text-destructive" : ""}>{content.length.toLocaleString()} / {MAX_CHARS.toLocaleString()}</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={handleCheckContent} disabled={checking || pending} className="rounded-lg border border-input bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50">
                      {checking ? "Checking..." : "Check content"}
                    </button>
                    <button type="submit" disabled={pending} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-95 disabled:opacity-50">
                      {pending ? "Saving..." : "Save document"}
                    </button>
                  </div>
                </TabsContent>

                {statusMsg && <p className="rounded-lg bg-secondary px-3 py-2 text-sm text-secondary-foreground">{statusMsg}</p>}
              </div>
            </Tabs>
          </form>

          {confirmClose && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/20 p-4">
              <div className="w-full max-w-md rounded-xl border border-border bg-card p-5 shadow-lg">
                <h3 className="text-base font-semibold text-foreground">Discard changes?</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  You have unsaved changes. If you close now, your document changes will be lost.
                </p>
                <div className="mt-4 flex justify-end gap-2">
                  <button type="button" onClick={() => setConfirmClose(false)} className="rounded-lg border border-input bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-muted">
                    Cancel
                  </button>
                  <button type="button" onClick={forceClose} className="rounded-lg bg-destructive px-4 py-2 text-sm font-medium text-white hover:opacity-95">
                    Discard changes
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
