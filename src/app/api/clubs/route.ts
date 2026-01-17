import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { clubs, federations } from '@/db/schema';
import { eq, like, and, or, desc } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');

    // Single record fetch by ID
    if (id) {
      if (!id || isNaN(parseInt(id))) {
        return NextResponse.json(
          { error: 'Valid ID is required', code: 'INVALID_ID' },
          { status: 400 }
        );
      }

      const club = await db
        .select()
        .from(clubs)
        .where(eq(clubs.id, parseInt(id)))
        .limit(1);

      if (club.length === 0) {
        return NextResponse.json(
          { error: 'Club not found', code: 'NOT_FOUND' },
          { status: 404 }
        );
      }

      return NextResponse.json(club[0], { status: 200 });
    }

    // List with pagination, filtering, and search
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const search = searchParams.get('search');
    const federationId = searchParams.get('federationId');

    let query = db.select().from(clubs);

    // Build where conditions
    const conditions = [];

    if (federationId) {
      if (isNaN(parseInt(federationId))) {
        return NextResponse.json(
          { error: 'Valid federation ID is required', code: 'INVALID_FEDERATION_ID' },
          { status: 400 }
        );
      }
      conditions.push(eq(clubs.federationId, parseInt(federationId)));
    }

    if (search) {
      const searchCondition = or(
        like(clubs.name, `%${search}%`),
        like(clubs.city, `%${search}%`)
      );
      conditions.push(searchCondition);
    }

    if (conditions.length > 0) {
      query = query.where(conditions.length === 1 ? conditions[0] : and(...conditions));
    }

    const results = await query
      .orderBy(desc(clubs.createdAt))
      .limit(limit)
      .offset(offset);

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
    const { federationId, name, city, status } = body;

    // Validate required fields
    if (!federationId) {
      return NextResponse.json(
        { error: 'Federation ID is required', code: 'MISSING_FEDERATION_ID' },
        { status: 400 }
      );
    }

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return NextResponse.json(
        { error: 'Club name is required', code: 'MISSING_NAME' },
        { status: 400 }
      );
    }

    if (!city || typeof city !== 'string' || city.trim().length === 0) {
      return NextResponse.json(
        { error: 'City is required', code: 'MISSING_CITY' },
        { status: 400 }
      );
    }

    // Validate federationId is a valid integer
    if (isNaN(parseInt(federationId))) {
      return NextResponse.json(
        { error: 'Valid federation ID is required', code: 'INVALID_FEDERATION_ID' },
        { status: 400 }
      );
    }

    // Verify federation exists
    const federation = await db
      .select()
      .from(federations)
      .where(eq(federations.id, parseInt(federationId)))
      .limit(1);

    if (federation.length === 0) {
      return NextResponse.json(
        { error: 'Federation not found', code: 'FEDERATION_NOT_FOUND' },
        { status: 400 }
      );
    }

    // Sanitize inputs
    const sanitizedName = name.trim();
    const sanitizedCity = city.trim();
    const clubStatus = status && typeof status === 'string' ? status.trim() : 'active';

    // Prepare club data
    const now = new Date().toISOString();
    const clubData = {
      federationId: parseInt(federationId),
      name: sanitizedName,
      city: sanitizedCity,
      status: clubStatus,
      createdAt: now,
      updatedAt: now,
    };

    // Insert club
    const newClub = await db.insert(clubs).values(clubData).returning();

    return NextResponse.json(newClub[0], { status: 201 });
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');

    // Validate ID
    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { error: 'Valid ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    // Check if club exists
    const existingClub = await db
      .select()
      .from(clubs)
      .where(eq(clubs.id, parseInt(id)))
      .limit(1);

    if (existingClub.length === 0) {
      return NextResponse.json(
        { error: 'Club not found', code: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { federationId, name, city, status } = body;

    // Build update object
    const updates: any = {
      updatedAt: new Date().toISOString(),
    };

    // Validate and add federationId if provided
    if (federationId !== undefined) {
      if (isNaN(parseInt(federationId))) {
        return NextResponse.json(
          { error: 'Valid federation ID is required', code: 'INVALID_FEDERATION_ID' },
          { status: 400 }
        );
      }

      // Verify federation exists
      const federation = await db
        .select()
        .from(federations)
        .where(eq(federations.id, parseInt(federationId)))
        .limit(1);

      if (federation.length === 0) {
        return NextResponse.json(
          { error: 'Federation not found', code: 'FEDERATION_NOT_FOUND' },
          { status: 400 }
        );
      }

      updates.federationId = parseInt(federationId);
    }

    // Validate and add name if provided
    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length === 0) {
        return NextResponse.json(
          { error: 'Valid club name is required', code: 'INVALID_NAME' },
          { status: 400 }
        );
      }
      updates.name = name.trim();
    }

    // Validate and add city if provided
    if (city !== undefined) {
      if (typeof city !== 'string' || city.trim().length === 0) {
        return NextResponse.json(
          { error: 'Valid city is required', code: 'INVALID_CITY' },
          { status: 400 }
        );
      }
      updates.city = city.trim();
    }

    // Add status if provided
    if (status !== undefined) {
      if (typeof status !== 'string' || status.trim().length === 0) {
        return NextResponse.json(
          { error: 'Valid status is required', code: 'INVALID_STATUS' },
          { status: 400 }
        );
      }
      updates.status = status.trim();
    }

    // Update club
    const updatedClub = await db
      .update(clubs)
      .set(updates)
      .where(eq(clubs.id, parseInt(id)))
      .returning();

    return NextResponse.json(updatedClub[0], { status: 200 });
  } catch (error) {
    console.error('PUT error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');

    // Validate ID
    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { error: 'Valid ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    // Check if club exists
    const existingClub = await db
      .select()
      .from(clubs)
      .where(eq(clubs.id, parseInt(id)))
      .limit(1);

    if (existingClub.length === 0) {
      return NextResponse.json(
        { error: 'Club not found', code: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    // Delete club
    const deletedClub = await db
      .delete(clubs)
      .where(eq(clubs.id, parseInt(id)))
      .returning();

    return NextResponse.json(
      {
        message: 'Club deleted successfully',
        club: deletedClub[0],
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('DELETE error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}