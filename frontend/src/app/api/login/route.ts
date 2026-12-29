import { NextResponse } from "next/server";

function apiBase() {
  return process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";
}

export async function POST(request: Request) {
  const body = await request.json();
  const response = await fetch(`${apiBase()}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const payload = (await response.json()) as { token?: string; message?: string | string[] };
  if (!response.ok || !payload.token) {
    const message = Array.isArray(payload.message) ? payload.message.join(" ") : payload.message;
    return NextResponse.json({ message: message ?? "Username or password is incorrect" }, { status: response.status || 401 });
  }

  const result = NextResponse.json({ ok: true });
  result.cookies.set("store_session", payload.token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
    secure: process.env.COOKIE_SECURE === "true",
  });
  return result;
}
