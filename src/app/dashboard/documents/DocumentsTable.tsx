"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { Pencil, Trash2 } from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/components/ui/data-table";
import { deleteDocument, updateDocument, type ActionState } from "@/lib/action";
import { useToast } from "@/components/ui/toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export type TrainingDoc = {
  id: string | number;
  title: string;
  source: string;
  file_name: string | null;
  char_count: number;
  created_at: string;
  content: string;
};

export default function DocumentsTable({ docs }: { docs: TrainingDoc[] }) {
  const { toast } = useToast();
  const [editDoc, setEditDoc] = useState<TrainingDoc | null>(null);
  const [deleteDoc, setDeleteDoc] = useState<TrainingDoc | null>(null);
  const [isDeleting, startDelete] = useTransition();

  const [editState, editAction, editPending] = useActionState<ActionState, FormData>(updateDocument, {});
  const lastEditOk = useRef<string | undefined>(undefined);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editError, setEditError] = useState<string | null>(null);

  useEffect(() => {
    if (editState.ok && editState.ok !== lastEditOk.current) {
      lastEditOk.current = editState.ok;
      toast(editState.ok, "success");
      setEditDoc(null);
    }
    if (editState.error) toast(editState.error, "error");
  }, [editState, toast]);

  function openEdit(doc: TrainingDoc) {
    setEditDoc(doc);
    setEditTitle(doc.title);
    setEditContent(doc.content || "");
    setEditError(null);
    lastEditOk.current = undefined;
  }

  function confirmDelete() {
    if (!deleteDoc) return;
    const fd = new FormData();
    fd.append("id", String(deleteDoc.id));
    startDelete(async () => {
      await deleteDocument(fd);
      toast(`"${deleteDoc.title}" was deleted.`, "success");
      setDeleteDoc(null);
    });
  }

  function onEditSubmit(e: React.FormEvent<HTMLFormElement>) {
    setEditError(null);
    const t = editTitle.trim();
    const c = editContent.trim();
    if (!t) { e.preventDefault(); setEditError("Add a title."); return; }
    if (t.length > 120) { e.preventDefault(); setEditError("Title is too long (max 120 characters)."); return; }
    if (!c) { e.preventDefault(); setEditError("Add some content."); return; }
    if (c.length > 200000) { e.preventDefault(); setEditError("Content is too long (max 200,000 characters)."); return; }
  }

  const columns: ColumnDef<TrainingDoc>[] = [
    {
      accessorKey: "title",
      header: "Title",
      cell: ({ row }) => <span className="font-medium text-foreground">{row.original.title}</span>,
    },
    {
      accessorKey: "source",
      header: "Source",
      cell: ({ row }) => (
        <span className="text-muted-foreground">
          {row.original.source === "upload" ? row.original.file_name || "Upload" : "Written"}
        </span>
      ),
    },
    {
      accessorKey: "char_count",
      header: "Size",
      cell: ({ row }) => (
        <span className="text-muted-foreground">{Number(row.original.char_count || 0).toLocaleString()} chars</span>
      ),
    },
    {
      accessorKey: "created_at",
      header: "Added",
      cell: ({ row }) => (
        <span className="text-muted-foreground">{new Date(row.original.created_at).toLocaleDateString()}</span>
      ),
    },
    {
      id: "actions",
      header: () => <div className="text-right">Actions</div>,
      cell: ({ row }) => {
        const doc = row.original;
        return (
          <div className="flex items-center justify-end gap-1">
            <button
              type="button"
              onClick={() => openEdit(doc)}
              className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label={`Edit ${doc.title}`}
              title="Edit"
            >
              <Pencil className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setDeleteDoc(doc)}
              className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-red-50 hover:text-red-600"
              aria-label={`Delete ${doc.title}`}
              title="Delete"
            >
              <Trash2 className="size-4" />
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <>
      <DataTable columns={columns} data={docs} emptyMessage="No documents yet. Add your first one above." />

      <Dialog open={!!editDoc} onOpenChange={(next) => { if (!next && !editPending) setEditDoc(null); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit document</DialogTitle>
            <DialogDescription>Update the title or content. Changes are used by the chatbot after refresh.</DialogDescription>
          </DialogHeader>
          <form action={editAction} onSubmit={onEditSubmit} className="space-y-4">
            <input type="hidden" name="id" value={editDoc ? String(editDoc.id) : ""} />
            <div>
              <label className="mb-1 block text-sm font-medium text-foreground">Title</label>
              <input
                name="title"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none ring-ring focus:ring-2"
                maxLength={120}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-foreground">Content</label>
              <textarea
                name="content"
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                rows={14}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 font-mono text-sm text-foreground outline-none ring-ring focus:ring-2"
              />
              <div className="mt-1 flex justify-end text-xs text-muted-foreground">
                <span className={editContent.length > 200000 ? "text-destructive" : ""}>
                  {editContent.length.toLocaleString()} / 200,000
                </span>
              </div>
            </div>
            {(editError || editState.error) && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{editError || editState.error}</p>
            )}
            <DialogFooter>
              <button type="button" onClick={() => setEditDoc(null)} disabled={editPending} className="rounded-lg border border-input bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50">
                Cancel
              </button>
              <button type="submit" disabled={editPending} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-95 disabled:opacity-50">
                {editPending ? "Saving..." : "Save changes"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteDoc} onOpenChange={(next) => { if (!next && !isDeleting) setDeleteDoc(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete document</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete <span className="font-medium text-foreground">“{deleteDoc?.title}”</span>? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <button type="button" onClick={() => setDeleteDoc(null)} disabled={isDeleting} className="rounded-lg border border-input bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50">
              Cancel
            </button>
            <button type="button" onClick={confirmDelete} disabled={isDeleting} className="rounded-lg bg-destructive px-4 py-2 text-sm font-medium text-white hover:opacity-95 disabled:opacity-50">
              {isDeleting ? "Deleting..." : "Delete"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
