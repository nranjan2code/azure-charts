import { NextRequest, NextResponse } from "next/server";
import { spawn } from "node:child_process";
import { revalidatePath } from "next/cache";
import { getMeta } from "@/lib/data";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

function runRefresh(only?: string) {
  return new Promise<{ code: number; output: string }>((resolve) => {
    const args = ["scripts/refresh.mjs"];
    if (only) args.push(`--only=${only}`);
    const child = spawn(process.execPath, args, { cwd: process.cwd(), env: process.env });
    let output = "";
    child.stdout.on("data", (d) => (output += d));
    child.stderr.on("data", (d) => (output += d));
    child.on("close", (code) => resolve({ code: code ?? 1, output }));
    child.on("error", (e) => resolve({ code: 1, output: String(e) }));
  });
}

/** GET /api/refresh - current snapshot metadata (no side effects). */
export async function GET() {
  const meta = getMeta();
  return NextResponse.json({ generatedAt: meta.generatedAt, sources: meta.sources });
}

/**
 * POST /api/refresh[?only=updates,status]
 * Pulls fresh data from the public sources and revalidates the app.
 * Set REFRESH_TOKEN to require `Authorization: Bearer <token>`.
 */
export async function POST(req: NextRequest) {
  const token = process.env.REFRESH_TOKEN;
  if (process.env.NODE_ENV === "production" && !token) {
    return NextResponse.json({ error: "Refresh is disabled in production unless REFRESH_TOKEN is set." }, { status: 503 });
  }
  if (token && req.headers.get("authorization") !== `Bearer ${token}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  const only = req.nextUrl.searchParams.get("only") || undefined;
  const { code, output } = await runRefresh(only);
  if (code === 0) revalidatePath("/", "layout");
  return NextResponse.json(
    { ok: code === 0, only: only ?? "all", meta: getMeta().generatedAt, log: output.split("\n").slice(-25).join("\n") },
    { status: code === 0 ? 200 : 500 },
  );
}
