import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { players, clubs } from '@/db/schema';
import { eq, like, and, or, desc } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    // Single record fetch
    if (id) {
      if (isNaN(parseInt(id))) {
        return NextResponse.json(
          { error: 'Valid ID is required', code: 'INVALID_ID' },
          { status: 400 }
        );
      }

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
    }

    // List with pagination, filtering, and search
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const search = searchParams.get('search');
    const clubId = searchParams.get('clubId');
    const userId = searchParams.get('userId');

    let query = db.select().from(players);
    const conditions = [];

    // Filter by clubId
    if (clubId) {
      if (isNaN(parseInt(clubId))) {
        return NextResponse.json(
          { error: 'Valid clubId is required', code: 'INVALID_CLUB_ID' },
          { status: 400 }
        );
      }
      conditions.push(eq(players.clubId, parseInt(clubId)));
    }

    // Filter by userId
    if (userId) {
      if (isNaN(parseInt(userId))) {
        return NextResponse.json(
          { error: 'Valid userId is required', code: 'INVALID_USER_ID' },
          { status: 400 }
        );
      }
      conditions.push(eq(players.userId, parseInt(userId)));
    }

    // Search by name or position
    if (search) {
      const searchCondition = or(
        like(players.name, `%${search}%`),
        like(players.position, `%${search}%`)
      );
      conditions.push(searchCondition);
    }

    // Apply all conditions
    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    const results = await query
      .orderBy(desc(players.createdAt))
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
    const { clubId, name, jerseyNumber, position, userId, status } = body;

    // Validate required fields
    if (!clubId) {
      return NextResponse.json(
        { error: 'clubId is required', code: 'MISSING_CLUB_ID' },
        { status: 400 }
      );
    }

    if (!name || typeof name !== 'string' || name.trim() === '') {
      return NextResponse.json(
        { error: 'name is required', code: 'MISSING_NAME' },
        { status: 400 }
      );
    }

    if (!jerseyNumber && jerseyNumber !== 0) {
      return NextResponse.json(
        { error: 'jerseyNumber is required', code: 'MISSING_JERSEY_NUMBER' },
        { status: 400 }
      );
    }

    if (isNaN(parseInt(jerseyNumber.toString()))) {
      return NextResponse.json(
        { error: 'jerseyNumber must be a valid number', code: 'INVALID_JERSEY_NUMBER' },
        { status: 400 }
      );
    }

    if (!position || typeof position !== 'string' || position.trim() === '') {
      return NextResponse.json(
        { error: 'position is required', code: 'MISSING_POSITION' },
        { status: 400 }
      );
    }

    // Validate clubId is a valid number
    if (isNaN(parseInt(clubId.toString()))) {
      return NextResponse.json(
        { error: 'clubId must be a valid number', code: 'INVALID_CLUB_ID' },
        { status: 400 }
      );
    }

    // Validate userId if provided
    if (userId !== undefined && userId !== null && isNaN(parseInt(userId.toString()))) {
      return NextResponse.json(
        { error: 'userId must be a valid number', code: 'INVALID_USER_ID' },
        { status: 400 }
      );
    }

    // Validate that the club exists
    const club = await db
      .select()
      .from(clubs)
      .where(eq(clubs.id, parseInt(clubId.toString())))
      .limit(1);

    if (club.length === 0) {
      return NextResponse.json(
        { error: 'Club not found', code: 'CLUB_NOT_FOUND' },
        { status: 400 }
      );
    }

    // Prepare insert data with sanitized inputs
    const now = new Date().toISOString();
    const insertData: any = {
      clubId: parseInt(clubId.toString()),
      name: name.trim(),
      jerseyNumber: parseInt(jerseyNumber.toString()),
      position: position.trim(),
      status: status?.trim() || 'active',
      createdAt: now,
      updatedAt: now,
    };

    // Add userId if provided
    if (userId !== undefined && userId !== null) {
      insertData.userId = parseInt(userId.toString());
    }

    // Insert the new player
    const newPlayer = await db
      .insert(players)
      .values(insertData)
      .returning();

    return NextResponse.json(newPlayer[0], { status: 201 });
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
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { error: 'Valid ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    const body = await request.json();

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

    // Validate clubId if provided
    if (body.clubId !== undefined) {
      if (isNaN(parseInt(body.clubId.toString()))) {
        return NextResponse.json(
          { error: 'clubId must be a valid number', code: 'INVALID_CLUB_ID' },
          { status: 400 }
        );
      }

      // Validate that the club exists
      const club = await db
        .select()
        .from(clubs)
        .where(eq(clubs.id, parseInt(body.clubId.toString())))
        .limit(1);

      if (club.length === 0) {
        return NextResponse.json(
          { error: 'Club not found', code: 'CLUB_NOT_FOUND' },
          { status: 400 }
        );
      }
    }

    // Validate jerseyNumber if provided
    if (body.jerseyNumber !== undefined && isNaN(parseInt(body.jerseyNumber.toString()))) {
      return NextResponse.json(
        { error: 'jerseyNumber must be a valid number', code: 'INVALID_JERSEY_NUMBER' },
        { status: 400 }
      );
    }

    // Validate userId if provided
    if (body.userId !== undefined && body.userId !== null && isNaN(parseInt(body.userId.toString()))) {
      return NextResponse.json(
        { error: 'userId must be a valid number', code: 'INVALID_USER_ID' },
        { status: 400 }
      );
    }

    // Prepare update data
    const updates: any = {
      updatedAt: new Date().toISOString(),
    };

    // Add fields if they exist in the request body
    if (body.clubId !== undefined) {
      updates.clubId = parseInt(body.clubId.toString());
    }
    if (body.name !== undefined) {
      if (typeof body.name !== 'string' || body.name.trim() === '') {
        return NextResponse.json(
          { error: 'name cannot be empty', code: 'INVALID_NAME' },
          { status: 400 }
        );
      }
      updates.name = body.name.trim();
    }
    if (body.jerseyNumber !== undefined) {
      updates.jerseyNumber = parseInt(body.jerseyNumber.toString());
    }
    if (body.position !== undefined) {
      if (typeof body.position !== 'string' || body.position.trim() === '') {
        return NextResponse.json(
          { error: 'position cannot be empty', code: 'INVALID_POSITION' },
          { status: 400 }
        );
      }
      updates.position = body.position.trim();
    }
    if (body.status !== undefined) {
      updates.status = body.status.trim();
    }
    if (body.userId !== undefined) {
      updates.userId = body.userId !== null ? parseInt(body.userId.toString()) : null;
    }

    // Update the player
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

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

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

    // Delete the player
    const deletedPlayer = await db
      .delete(players)
      .where(eq(players.id, parseInt(id)))
      .returning();

    return NextResponse.json(
      {
        message: 'Player deleted successfully',
        player: deletedPlayer[0],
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