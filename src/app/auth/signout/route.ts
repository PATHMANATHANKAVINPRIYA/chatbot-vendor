import { NextResponse } from "next/server";
import { clearVendorSession } from "@/lib/vendor-auth";

export async function GET(req: Request) {
  await clearVendorSession();
  const url = new URL(req.url);
  const reason = url.searchParams.get("reason");
  const to = new URL("/login", url.origin);
  if (reason === "blocked") to.searchParams.set("blocked", "1");
  if (reason === "inactive") to.searchParams.set("inactive", "1");
  return NextResponse.redirect(to);
}
