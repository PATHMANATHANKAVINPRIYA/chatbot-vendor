import { requireVendor } from "@/lib/supabase/server";
import DocumentsTable, { type TrainingDoc } from "./DocumentsTable";

export default async function DocumentList() {
  const { supabase } = await requireVendor();
  const { data: docs, error } = await supabase
    .from("training_documents")
    .select("id, title, source, file_name, char_count, created_at, content")
    .order("created_at", { ascending: false });

  if (error) return <p className="text-red-600">{error.message}</p>;
  if (!docs?.length) return <p className="text-muted-foreground">No documents yet. Add your first one above.</p>;

  return <DocumentsTable docs={docs as TrainingDoc[]} />;
}
