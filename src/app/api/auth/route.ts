import { NextResponse, type NextRequest } from "next/server";
import { constantTimeEqual, createSessionToken } from "@/lib/auth";
import { CONFIG } from "@/lib/config";
import { AuthRequestSchema } from "@/lib/types";

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();
    const parsed = AuthRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid passcode." },
        { status: 400 }
      );
    }

    const expected = process.env.OFFICER_PASSCODE?.trim();
    if (!expected) {
      return NextResponse.json(
        { error: "Officer authentication is not configured on the server." },
        { status: 503 }
      );
    }

    const match = await constantTimeEqual(parsed.data.passcode.trim(), expected);
    if (!match) {
      return NextResponse.json(
        { error: "Incorrect passcode." },
        { status: 401 }
      );
    }

    const token = await createSessionToken(expected);
    const response = NextResponse.json({ ok: true });
    response.cookies.set(CONFIG.AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: CONFIG.AUTH_SESSION_MAX_AGE_S,
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(CONFIG.AUTH_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
