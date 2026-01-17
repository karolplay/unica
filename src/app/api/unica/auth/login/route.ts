import { NextRequest, NextResponse } from 'next/server';
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { username, password } = body;

    if (!username || !password) {
      return NextResponse.json({ error: "Missing username or password" }, { status: 400 });
    }

    const result = await auth.api.signInEmail({
      body: {
        email: username,
        password: password,
      },
      asResponse: true,
    });

    if (!result.ok) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const bearerToken = result.headers.get('set-auth-token');
    const responseData = await result.json();

    if (!responseData || !responseData.session) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const appUser = await db
      .select()
      .from(users)
      .where(eq(users.email, username.toLowerCase().trim()))
      .limit(1);

    if (appUser.length === 0) {
       return NextResponse.json({ error: "User profile not found" }, { status: 404 });
    }

    const userProfile = appUser[0];

    return NextResponse.json({
      token: bearerToken || responseData.session.token,
      operatorId: userProfile.id.toString(),
      name: userProfile.name,
      role: userProfile.role,
    });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
