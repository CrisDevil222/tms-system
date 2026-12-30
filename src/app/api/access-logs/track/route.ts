import { NextResponse } from "next/server";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { extractClientIp } from "@/lib/accessMonitor";

export const dynamic = "force-dynamic";

/**
 * Lightweight, non-priority access logger.
 * Never throws or blocks normal user workflows.
 */
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const rawPath = typeof body?.path === "string" ? body.path.trim() : "/";
    const safePath = rawPath.startsWith("/") ? rawPath.slice(0, 200) : "/";
    const eventType = body?.eventType === "login" ? "login" : "page_view";

    const ipAddress = extractClientIp(req.headers);
    const userAgent = req.headers.get("user-agent")?.slice(0, 300) ?? null;

    const session = await auth().catch(() => null);
    const userIdRaw = session?.user?.id ? parseInt(session.user.id as string, 10) : null;
    const userId = userIdRaw && !isNaN(userIdRaw) ? userIdRaw : null;

    await prisma.accessLog.create({
      data: {
        userId,
        userEmail: session?.user?.email ?? null,
        userName: session?.user?.name ?? null,
        ipAddress,
        path: safePath,
        userAgent,
        method: "GET",
        eventType,
      },
    });
  } catch (err) {
    // Non-priority: swallow errors so app UX is never impacted
    console.warn("AccessLog track warning:", err);
  }

  return new NextResponse(null, { status: 204 });
}
