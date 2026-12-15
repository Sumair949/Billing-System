import { createSupabaseAdminClient } from "@/lib/supabase/admin";

// Keep-alive endpoint hit by Vercel Cron (see vercel.json).
// Supabase pauses Free-plan projects after ~7 days without activity; one tiny
// query a day keeps the project counted as active.
//
// Vercel automatically sends `Authorization: Bearer <CRON_SECRET>` on cron
// requests when the CRON_SECRET env var is set, so nobody else can trigger it.
// The proxy matcher excludes this path, so it is reachable without a session.
export async function GET(request: Request) {
    const secret = process.env.CRON_SECRET;
    if (!secret) {
        return Response.json({ ok: false, error: "CRON_SECRET is not set" }, { status: 500 });
    }
    if (request.headers.get("authorization") !== `Bearer ${secret}`) {
        return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const admin = createSupabaseAdminClient();
    // Head-only count: goes through the Data API to Postgres but returns no rows.
    const { error } = await admin
        .from("bill_counters")
        .select("user_id", { count: "exact", head: true });

    if (error) {
        console.error("[keep-alive] query failed:", error);
        return Response.json({ ok: false, error: "Database query failed" }, { status: 500 });
    }

    return Response.json({ ok: true, at: new Date().toISOString() });
}
