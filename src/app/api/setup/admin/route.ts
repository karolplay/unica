import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { user, account, users } from '@/db/schema';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, name, password, role, secret } = body;

    // Validate secret key
    if (secret !== 'unica-setup-2024') {
      return NextResponse.json(
        { 
          error: 'Invalid setup secret key',
          code: 'INVALID_SECRET'
        },
        { status: 400 }
      );
    }

    // Validate required fields
    if (!email || !name || !password || !role) {
      return NextResponse.json(
        {
          error: 'Missing required fields: email, name, password, and role are required',
          code: 'MISSING_REQUIRED_FIELDS'
        },
        { status: 400 }
      );
    }

    // Normalize email to lowercase
    const normalizedEmail = email.toLowerCase().trim();

    // Check if user already exists in better-auth user table
    const existingUser = await db
      .select()
      .from(user)
      .where(eq(user.email, normalizedEmail))
      .limit(1);

    if (existingUser.length > 0) {
      return NextResponse.json(
        {
          error: 'User already exists',
          code: 'USER_EXISTS'
        },
        { status: 400 }
      );
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Generate UUID for better-auth user
    const userId = crypto.randomUUID();

    // Get current timestamp
    const now = new Date();

    // Insert into better-auth "user" table
    const betterAuthUser = await db
      .insert(user)
      .values({
        id: userId,
        name: name.trim(),
        email: normalizedEmail,
        emailVerified: false,
        image: null,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    // Insert into better-auth "account" table
    await db
      .insert(account)
      .values({
        id: crypto.randomUUID(),
        accountId: userId,
        providerId: 'credential',
        userId: userId,
        password: hashedPassword,
        accessToken: null,
        refreshToken: null,
        idToken: null,
        accessTokenExpiresAt: null,
        refreshTokenExpiresAt: null,
        scope: null,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    // Insert into application "users" table
    const applicationUser = await db
      .insert(users)
      .values({
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        role: role,
        status: 'active',
        federationId: null,
        clubId: null,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      })
      .returning();

    // Return success response without password
    const { password: _, ...userWithoutPassword } = betterAuthUser[0];
    const { password: __, ...appUserWithoutPassword } = applicationUser[0];

    return NextResponse.json(
      {
        success: true,
        message: 'Admin user created successfully',
        betterAuthUser: userWithoutPassword,
        applicationUser: appUserWithoutPassword,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error'),
        code: 'INTERNAL_ERROR'
      },
      { status: 500 }
    );
  }
}