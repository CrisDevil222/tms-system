import { NextResponse } from "next/server";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { extractClientIp } from "@/lib/accessMonitor";

export const dynamic = "force-dynamic";

const BOT_UA_PATTERN =
  /HeadlessChrome|vercel-screenshot|bot|crawler|spider|slurp|lighthouse|uptimerobot|pingdom|prerender|phantomjs|puppeteer|playwright/i;

/**
 * Lightweight, non-priority access logger.
 * Skips automated headless/preview bots on page_view so reports stay clean.
 * Never throws or blocks normal user workflows.
 */
export async function POST(req: Request) {
  try {
    const userAgent = req.headers.get("user-agent")?.slice(0, 300) ?? null;
    const body = await req.json().catch(() => ({}));
    const rawPath = typeof body?.path === "string" ? body.path.trim() : "/";
    const safePath = rawPath.startsWith("/") ? rawPath.slice(0, 200) : "/";
    const eventType = body?.eventType === "login" ? "login" : "page_view";

    // Ignore automated screenshot/crawler bots on normal page views
    if (eventType === "page_view" && userAgent && BOT_UA_PATTERN.test(userAgent)) {
      return new NextResponse(null, { status: 204 });
    }

    const ipAddress = extractClientIp(req.headers);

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
    console.warn("AccessLog track warning:", err);
  }

  return new NextResponse(null, { status: 204 });
}
