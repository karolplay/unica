import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { players } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

    // Validate ID
    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { error: 'Valid ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    // Fetch player by ID
    const player = await db
      .select()
      .from(players)
      .where(eq(players.id, parseInt(id)))
      .limit(1);

    if (player.length === 0) {
      return NextResponse.json(
        { error: 'Player not found', code: 'PLAYER_NOT_FOUND' },
        { status: 404 }
      );
    }

    return NextResponse.json(player[0], { status: 200 });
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

    // Validate ID
    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { error: 'Valid ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    // Parse request body
    const body = await request.json();
    const { userId, clubId, name, jerseyNumber, position, status } = body;

    // Check if player exists
    const existingPlayer = await db
      .select()
      .from(players)
      .where(eq(players.id, parseInt(id)))
      .limit(1);

    if (existingPlayer.length === 0) {
      return NextResponse.json(
        { error: 'Player not found', code: 'PLAYER_NOT_FOUND' },
        { status: 404 }
      );
    }

    // Build update object with only provided fields
    const updates: any = {
      updatedAt: new Date().toISOString(),
    };

    if (userId !== undefined) updates.userId = userId;
    if (clubId !== undefined) updates.clubId = clubId;
    if (name !== undefined) updates.name = name.trim();
    if (jerseyNumber !== undefined) updates.jerseyNumber = jerseyNumber;
    if (position !== undefined) updates.position = position.trim();
    if (status !== undefined) updates.status = status;

    // Validate required fields if provided
    if (updates.clubId !== undefined && !updates.clubId) {
      return NextResponse.json(
        { error: 'Club ID is required', code: 'MISSING_CLUB_ID' },
        { status: 400 }
      );
    }

    if (updates.name !== undefined && !updates.name) {
      return NextResponse.json(
        { error: 'Name is required', code: 'MISSING_NAME' },
        { status: 400 }
      );
    }

    if (updates.jerseyNumber !== undefined && (!updates.jerseyNumber || isNaN(updates.jerseyNumber))) {
      return NextResponse.json(
        { error: 'Valid jersey number is required', code: 'INVALID_JERSEY_NUMBER' },
        { status: 400 }
      );
    }

    if (updates.position !== undefined && !updates.position) {
      return NextResponse.json(
        { error: 'Position is required', code: 'MISSING_POSITION' },
        { status: 400 }
      );
    }

    // Update player
    const updatedPlayer = await db
      .update(players)
      .set(updates)
      .where(eq(players.id, parseInt(id)))
      .returning();

    return NextResponse.json(updatedPlayer[0], { status: 200 });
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

    // Validate ID
    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { error: 'Valid ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    // Check if player exists
    const existingPlayer = await db
      .select()
      .from(players)
      .where(eq(players.id, parseInt(id)))
      .limit(1);

    if (existingPlayer.length === 0) {
      return NextResponse.json(
        { error: 'Player not found', code: 'PLAYER_NOT_FOUND' },
        { status: 404 }
      );
    }

    // Delete player
    await db
      .delete(players)
      .where(eq(players.id, parseInt(id)))
      .returning();

    return NextResponse.json(
      {
        success: true,
        message: 'Player deleted successfully',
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