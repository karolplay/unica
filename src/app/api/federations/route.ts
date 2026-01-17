import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { federations } from '@/db/schema';
import { eq, like, or, and } from 'drizzle-orm';

// Email validation regex
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const search = searchParams.get('search');

    // Single record by ID
    if (id) {
      if (!id || isNaN(parseInt(id))) {
        return NextResponse.json(
          { error: 'Valid ID is required', code: 'INVALID_ID' },
          { status: 400 }
        );
      }

      const record = await db
        .select()
        .from(federations)
        .where(eq(federations.id, parseInt(id)))
        .limit(1);

      if (record.length === 0) {
        return NextResponse.json(
          { error: 'Federation not found', code: 'FEDERATION_NOT_FOUND' },
          { status: 404 }
        );
      }

      return NextResponse.json(record[0], { status: 200 });
    }

    // List with pagination and search
    let query = db.select().from(federations);

    if (search) {
      const searchTerm = `%${search}%`;
      query = query.where(
        or(
          like(federations.name, searchTerm),
          like(federations.country, searchTerm)
        )
      );
    }

    const results = await query.limit(limit).offset(offset);

    return NextResponse.json(results, { status: 200 });
  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, country, email, status } = body;

    // Validate required fields
    if (!name || !name.trim()) {
      return NextResponse.json(
        { error: 'Name is required', code: 'MISSING_NAME' },
        { status: 400 }
      );
    }

    if (!country || !country.trim()) {
      return NextResponse.json(
        { error: 'Country is required', code: 'MISSING_COUNTRY' },
        { status: 400 }
      );
    }

    if (!email || !email.trim()) {
      return NextResponse.json(
        { error: 'Email is required', code: 'MISSING_EMAIL' },
        { status: 400 }
      );
    }

    // Sanitize inputs
    const sanitizedName = name.trim();
    const sanitizedCountry = country.trim();
    const sanitizedEmail = email.trim().toLowerCase();

    // Validate email format
    if (!EMAIL_REGEX.test(sanitizedEmail)) {
      return NextResponse.json(
        { error: 'Invalid email format', code: 'INVALID_EMAIL' },
        { status: 400 }
      );
    }

    // Check for unique name
    const existingName = await db
      .select()
      .from(federations)
      .where(eq(federations.name, sanitizedName))
      .limit(1);

    if (existingName.length > 0) {
      return NextResponse.json(
        { error: 'Federation name already exists', code: 'DUPLICATE_NAME' },
        { status: 400 }
      );
    }

    // Check for unique email
    const existingEmail = await db
      .select()
      .from(federations)
      .where(eq(federations.email, sanitizedEmail))
      .limit(1);

    if (existingEmail.length > 0) {
      return NextResponse.json(
        { error: 'Email already exists', code: 'DUPLICATE_EMAIL' },
        { status: 400 }
      );
    }

    // Create new federation
    const now = new Date().toISOString();
    const newFederation = await db
      .insert(federations)
      .values({
        name: sanitizedName,
        country: sanitizedCountry,
        email: sanitizedEmail,
        status: status?.trim() || 'active',
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    return NextResponse.json(newFederation[0], { status: 201 });
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}