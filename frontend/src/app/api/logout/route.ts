import { NextResponse } from "next/server";

export async function POST() {
  const result = NextResponse.json({ ok: true });
  result.cookies.set("store_session", "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    secure: process.env.COOKIE_SECURE === "true",
  });
  return result;
}
