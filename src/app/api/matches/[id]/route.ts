import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { matches } from '@/db/schema';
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

    const match = await db
      .select()
      .from(matches)
      .where(eq(matches.id, parseInt(id)))
      .limit(1);

    if (match.length === 0) {
      return NextResponse.json(
        { error: 'Match not found', code: 'MATCH_NOT_FOUND' },
        { status: 404 }
      );
    }

    return NextResponse.json(match[0], { status: 200 });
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
    const {
      homeClubId,
      awayClubId,
      federationId,
      matchDate,
      venue,
      competition,
      status,
    } = body;

    // Check if match exists
    const existingMatch = await db
      .select()
      .from(matches)
      .where(eq(matches.id, parseInt(id)))
      .limit(1);

    if (existingMatch.length === 0) {
      return NextResponse.json(
        { error: 'Match not found', code: 'MATCH_NOT_FOUND' },
        { status: 404 }
      );
    }

    // Validate homeClubId != awayClubId if both are provided
    const finalHomeClubId = homeClubId ?? existingMatch[0].homeClubId;
    const finalAwayClubId = awayClubId ?? existingMatch[0].awayClubId;

    if (finalHomeClubId === finalAwayClubId) {
      return NextResponse.json(
        {
          error: 'Home club and away club cannot be the same',
          code: 'CLUBS_MUST_DIFFER',
        },
        { status: 400 }
      );
    }

    // Build update object with only provided fields
    const updateData: Record<string, any> = {
      updatedAt: new Date().toISOString(),
    };

    if (homeClubId !== undefined) updateData.homeClubId = homeClubId;
    if (awayClubId !== undefined) updateData.awayClubId = awayClubId;
    if (federationId !== undefined) updateData.federationId = federationId;
    if (matchDate !== undefined) updateData.matchDate = matchDate;
    if (venue !== undefined) updateData.venue = venue.trim();
    if (competition !== undefined) updateData.competition = competition.trim();
    if (status !== undefined) updateData.status = status;

    const updated = await db
      .update(matches)
      .set(updateData)
      .where(eq(matches.id, parseInt(id)))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json(
        { error: 'Failed to update match', code: 'UPDATE_FAILED' },
        { status: 500 }
      );
    }

    return NextResponse.json(updated[0], { status: 200 });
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

    // Check if match exists
    const existingMatch = await db
      .select()
      .from(matches)
      .where(eq(matches.id, parseInt(id)))
      .limit(1);

    if (existingMatch.length === 0) {
      return NextResponse.json(
        { error: 'Match not found', code: 'MATCH_NOT_FOUND' },
        { status: 404 }
      );
    }

    const deleted = await db
      .delete(matches)
      .where(eq(matches.id, parseInt(id)))
      .returning();

    if (deleted.length === 0) {
      return NextResponse.json(
        { error: 'Failed to delete match', code: 'DELETE_FAILED' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Match deleted successfully',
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