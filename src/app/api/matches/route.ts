import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { matches, clubs, federations } from '@/db/schema';
import { eq, like, and, or, desc } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    // Single record fetch
    if (id) {
      if (!id || isNaN(parseInt(id))) {
        return NextResponse.json({ 
          error: "Valid ID is required",
          code: "INVALID_ID" 
        }, { status: 400 });
      }

      const match = await db.select()
        .from(matches)
        .where(eq(matches.id, parseInt(id)))
        .limit(1);

      if (match.length === 0) {
        return NextResponse.json({ 
          error: 'Match not found',
          code: "MATCH_NOT_FOUND" 
        }, { status: 404 });
      }

      return NextResponse.json(match[0], { status: 200 });
    }

    // List with pagination and filters
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const search = searchParams.get('search');
    const federationId = searchParams.get('federationId');
    const homeClubId = searchParams.get('homeClubId');
    const awayClubId = searchParams.get('awayClubId');
    const clubId = searchParams.get('clubId');
    const status = searchParams.get('status');

    let query = db.select().from(matches);

    // Build filter conditions
    const conditions = [];

    if (federationId) {
      const fedId = parseInt(federationId);
      if (!isNaN(fedId)) {
        conditions.push(eq(matches.federationId, fedId));
      }
    }

    if (homeClubId) {
      const hClubId = parseInt(homeClubId);
      if (!isNaN(hClubId)) {
        conditions.push(eq(matches.homeClubId, hClubId));
      }
    }

    if (awayClubId) {
      const aClubId = parseInt(awayClubId);
      if (!isNaN(aClubId)) {
        conditions.push(eq(matches.awayClubId, aClubId));
      }
    }

    if (clubId) {
      const cId = parseInt(clubId);
      if (!isNaN(cId)) {
        conditions.push(
          or(
            eq(matches.homeClubId, cId),
            eq(matches.awayClubId, cId)
          )
        );
      }
    }

    if (status) {
      conditions.push(eq(matches.status, status));
    }

    if (search) {
      conditions.push(
        or(
          like(matches.venue, `%${search}%`),
          like(matches.competition, `%${search}%`)
        )
      );
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    const results = await query
      .orderBy(desc(matches.matchDate))
      .limit(limit)
      .offset(offset);

    return NextResponse.json(results, { status: 200 });
  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + error.message 
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { 
      homeClubId, 
      awayClubId, 
      federationId, 
      matchDate, 
      venue, 
      competition,
      status 
    } = body;

    // Validate required fields
    if (!homeClubId) {
      return NextResponse.json({ 
        error: "homeClubId is required",
        code: "MISSING_HOME_CLUB_ID" 
      }, { status: 400 });
    }

    if (!awayClubId) {
      return NextResponse.json({ 
        error: "awayClubId is required",
        code: "MISSING_AWAY_CLUB_ID" 
      }, { status: 400 });
    }

    if (!federationId) {
      return NextResponse.json({ 
        error: "federationId is required",
        code: "MISSING_FEDERATION_ID" 
      }, { status: 400 });
    }

    if (!matchDate) {
      return NextResponse.json({ 
        error: "matchDate is required",
        code: "MISSING_MATCH_DATE" 
      }, { status: 400 });
    }

    if (!venue) {
      return NextResponse.json({ 
        error: "venue is required",
        code: "MISSING_VENUE" 
      }, { status: 400 });
    }

    if (!competition) {
      return NextResponse.json({ 
        error: "competition is required",
        code: "MISSING_COMPETITION" 
      }, { status: 400 });
    }

    // Validate homeClubId != awayClubId
    if (parseInt(homeClubId) === parseInt(awayClubId)) {
      return NextResponse.json({ 
        error: "Home club and away club cannot be the same",
        code: "SAME_HOME_AWAY_CLUB" 
      }, { status: 400 });
    }

    // Validate homeClubId exists
    const homeClub = await db.select()
      .from(clubs)
      .where(eq(clubs.id, parseInt(homeClubId)))
      .limit(1);

    if (homeClub.length === 0) {
      return NextResponse.json({ 
        error: "Home club not found",
        code: "HOME_CLUB_NOT_FOUND" 
      }, { status: 400 });
    }

    // Validate awayClubId exists
    const awayClub = await db.select()
      .from(clubs)
      .where(eq(clubs.id, parseInt(awayClubId)))
      .limit(1);

    if (awayClub.length === 0) {
      return NextResponse.json({ 
        error: "Away club not found",
        code: "AWAY_CLUB_NOT_FOUND" 
      }, { status: 400 });
    }

    // Validate federationId exists
    const federation = await db.select()
      .from(federations)
      .where(eq(federations.id, parseInt(federationId)))
      .limit(1);

    if (federation.length === 0) {
      return NextResponse.json({ 
        error: "Federation not found",
        code: "FEDERATION_NOT_FOUND" 
      }, { status: 400 });
    }

    // Sanitize inputs
    const sanitizedVenue = venue.trim();
    const sanitizedCompetition = competition.trim();
    const matchStatus = status ? status.trim() : 'scheduled';

    // Create new match
    const newMatch = await db.insert(matches)
      .values({
        homeClubId: parseInt(homeClubId),
        awayClubId: parseInt(awayClubId),
        federationId: parseInt(federationId),
        matchDate: matchDate,
        venue: sanitizedVenue,
        competition: sanitizedCompetition,
        status: matchStatus,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      })
      .returning();

    return NextResponse.json(newMatch[0], { status: 201 });
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + error.message 
    }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json({ 
        error: "Valid ID is required",
        code: "INVALID_ID" 
      }, { status: 400 });
    }

    const body = await request.json();

    // Check if record exists
    const existingMatch = await db.select()
      .from(matches)
      .where(eq(matches.id, parseInt(id)))
      .limit(1);

    if (existingMatch.length === 0) {
      return NextResponse.json({ 
        error: 'Match not found',
        code: "MATCH_NOT_FOUND" 
      }, { status: 404 });
    }

    // If homeClubId and awayClubId are both provided, validate they're different
    if (body.homeClubId && body.awayClubId) {
      if (parseInt(body.homeClubId) === parseInt(body.awayClubId)) {
        return NextResponse.json({ 
          error: "Home club and away club cannot be the same",
          code: "SAME_HOME_AWAY_CLUB" 
        }, { status: 400 });
      }
    }

    // If only homeClubId provided, check against existing awayClubId
    if (body.homeClubId && !body.awayClubId) {
      if (parseInt(body.homeClubId) === existingMatch[0].awayClubId) {
        return NextResponse.json({ 
          error: "Home club and away club cannot be the same",
          code: "SAME_HOME_AWAY_CLUB" 
        }, { status: 400 });
      }
    }

    // If only awayClubId provided, check against existing homeClubId
    if (body.awayClubId && !body.homeClubId) {
      if (parseInt(body.awayClubId) === existingMatch[0].homeClubId) {
        return NextResponse.json({ 
          error: "Home club and away club cannot be the same",
          code: "SAME_HOME_AWAY_CLUB" 
        }, { status: 400 });
      }
    }

    // Validate homeClubId if provided
    if (body.homeClubId) {
      const homeClub = await db.select()
        .from(clubs)
        .where(eq(clubs.id, parseInt(body.homeClubId)))
        .limit(1);

      if (homeClub.length === 0) {
        return NextResponse.json({ 
          error: "Home club not found",
          code: "HOME_CLUB_NOT_FOUND" 
        }, { status: 400 });
      }
    }

    // Validate awayClubId if provided
    if (body.awayClubId) {
      const awayClub = await db.select()
        .from(clubs)
        .where(eq(clubs.id, parseInt(body.awayClubId)))
        .limit(1);

      if (awayClub.length === 0) {
        return NextResponse.json({ 
          error: "Away club not found",
          code: "AWAY_CLUB_NOT_FOUND" 
        }, { status: 400 });
      }
    }

    // Validate federationId if provided
    if (body.federationId) {
      const federation = await db.select()
        .from(federations)
        .where(eq(federations.id, parseInt(body.federationId)))
        .limit(1);

      if (federation.length === 0) {
        return NextResponse.json({ 
          error: "Federation not found",
          code: "FEDERATION_NOT_FOUND" 
        }, { status: 400 });
      }
    }

    // Build update object
    const updates: any = {
      updatedAt: new Date().toISOString()
    };

    if (body.homeClubId !== undefined) {
      updates.homeClubId = parseInt(body.homeClubId);
    }

    if (body.awayClubId !== undefined) {
      updates.awayClubId = parseInt(body.awayClubId);
    }

    if (body.federationId !== undefined) {
      updates.federationId = parseInt(body.federationId);
    }

    if (body.matchDate !== undefined) {
      updates.matchDate = body.matchDate;
    }

    if (body.venue !== undefined) {
      updates.venue = body.venue.trim();
    }

    if (body.competition !== undefined) {
      updates.competition = body.competition.trim();
    }

    if (body.status !== undefined) {
      updates.status = body.status.trim();
    }

    // Update match
    const updated = await db.update(matches)
      .set(updates)
      .where(eq(matches.id, parseInt(id)))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json({ 
        error: 'Match not found',
        code: "MATCH_NOT_FOUND" 
      }, { status: 404 });
    }

    return NextResponse.json(updated[0], { status: 200 });
  } catch (error) {
    console.error('PUT error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + error.message 
    }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json({ 
        error: "Valid ID is required",
        code: "INVALID_ID" 
      }, { status: 400 });
    }

    // Check if record exists
    const existingMatch = await db.select()
      .from(matches)
      .where(eq(matches.id, parseInt(id)))
      .limit(1);

    if (existingMatch.length === 0) {
      return NextResponse.json({ 
        error: 'Match not found',
        code: "MATCH_NOT_FOUND" 
      }, { status: 404 });
    }

    // Delete match
    const deleted = await db.delete(matches)
      .where(eq(matches.id, parseInt(id)))
      .returning();

    if (deleted.length === 0) {
      return NextResponse.json({ 
        error: 'Match not found',
        code: "MATCH_NOT_FOUND" 
      }, { status: 404 });
    }

    return NextResponse.json({
      message: 'Match deleted successfully',
      match: deleted[0]
    }, { status: 200 });
  } catch (error) {
    console.error('DELETE error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + error.message 
    }, { status: 500 });
  }
}