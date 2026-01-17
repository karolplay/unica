import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { clubs } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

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
  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { error: 'Valid ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { federationId, name, city, status } = body;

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

    // Build update object with only provided fields
    const updates: any = {
      updatedAt: new Date().toISOString(),
    };

    if (federationId !== undefined) {
      if (!federationId || isNaN(parseInt(federationId.toString()))) {
        return NextResponse.json(
          { error: 'Valid federation ID is required', code: 'INVALID_FEDERATION_ID' },
          { status: 400 }
        );
      }
      updates.federationId = parseInt(federationId.toString());
    }

    if (name !== undefined) {
      if (!name || typeof name !== 'string' || name.trim().length === 0) {
        return NextResponse.json(
          { error: 'Valid name is required', code: 'INVALID_NAME' },
          { status: 400 }
        );
      }
      updates.name = name.trim();
    }

    if (city !== undefined) {
      if (!city || typeof city !== 'string' || city.trim().length === 0) {
        return NextResponse.json(
          { error: 'Valid city is required', code: 'INVALID_CITY' },
          { status: 400 }
        );
      }
      updates.city = city.trim();
    }

    if (status !== undefined) {
      if (typeof status !== 'string' || status.trim().length === 0) {
        return NextResponse.json(
          { error: 'Valid status is required', code: 'INVALID_STATUS' },
          { status: 400 }
        );
      }
      updates.status = status.trim();
    }

    const updatedClub = await db
      .update(clubs)
      .set(updates)
      .where(eq(clubs.id, parseInt(id)))
      .returning();

    if (updatedClub.length === 0) {
      return NextResponse.json(
        { error: 'Club not found', code: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    return NextResponse.json(updatedClub[0], { status: 200 });
  } catch (error) {
    console.error('PUT error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { error: 'Valid ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    // Check if club exists before deleting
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

    const deleted = await db
      .delete(clubs)
      .where(eq(clubs.id, parseInt(id)))
      .returning();

    if (deleted.length === 0) {
      return NextResponse.json(
        { error: 'Club not found', code: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Club deleted successfully',
        club: deleted[0],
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