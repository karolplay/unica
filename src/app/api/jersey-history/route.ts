import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { jerseyHistory } from '@/db/schema';
import { eq, and, desc } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    // Pagination parameters
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    
    // Filter parameters
    const jerseyId = searchParams.get('jerseyId');
    const matchId = searchParams.get('matchId');
    const inspectorId = searchParams.get('inspectorId');
    const certificationType = searchParams.get('certificationType');

    // Build query with filters
    let query = db.select().from(jerseyHistory);
    
    const conditions = [];
    
    if (jerseyId) {
      const parsedJerseyId = parseInt(jerseyId);
      if (isNaN(parsedJerseyId)) {
        return NextResponse.json({ 
          error: 'Invalid jerseyId parameter',
          code: 'INVALID_JERSEY_ID'
        }, { status: 400 });
      }
      conditions.push(eq(jerseyHistory.jerseyId, parsedJerseyId));
    }
    
    if (matchId) {
      const parsedMatchId = parseInt(matchId);
      if (isNaN(parsedMatchId)) {
        return NextResponse.json({ 
          error: 'Invalid matchId parameter',
          code: 'INVALID_MATCH_ID'
        }, { status: 400 });
      }
      conditions.push(eq(jerseyHistory.matchId, parsedMatchId));
    }
    
    if (inspectorId) {
      const parsedInspectorId = parseInt(inspectorId);
      if (isNaN(parsedInspectorId)) {
        return NextResponse.json({ 
          error: 'Invalid inspectorId parameter',
          code: 'INVALID_INSPECTOR_ID'
        }, { status: 400 });
      }
      conditions.push(eq(jerseyHistory.inspectorId, parsedInspectorId));
    }
    
    if (certificationType) {
      if (certificationType !== 'pre_match' && certificationType !== 'post_match') {
        return NextResponse.json({ 
          error: 'Invalid certificationType. Must be pre_match or post_match',
          code: 'INVALID_CERTIFICATION_TYPE'
        }, { status: 400 });
      }
      conditions.push(eq(jerseyHistory.certificationType, certificationType));
    }
    
    // Apply filters if any
    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }
    
    // Apply sorting by certifiedAt descending and pagination
    const results = await query
      .orderBy(desc(jerseyHistory.certifiedAt))
      .limit(limit)
      .offset(offset);

    return NextResponse.json(results, { status: 200 });
  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Extract and validate required fields
    const { 
      jerseyId, 
      matchId, 
      inspectorId, 
      certificationType, 
      certifiedAt,
      minutesPlayed,
      evidencePhotos,
      notes
    } = body;

    // Validate required fields
    if (!jerseyId) {
      return NextResponse.json({ 
        error: 'jerseyId is required',
        code: 'MISSING_JERSEY_ID'
      }, { status: 400 });
    }

    if (!matchId) {
      return NextResponse.json({ 
        error: 'matchId is required',
        code: 'MISSING_MATCH_ID'
      }, { status: 400 });
    }

    if (!inspectorId) {
      return NextResponse.json({ 
        error: 'inspectorId is required',
        code: 'MISSING_INSPECTOR_ID'
      }, { status: 400 });
    }

    if (!certificationType) {
      return NextResponse.json({ 
        error: 'certificationType is required',
        code: 'MISSING_CERTIFICATION_TYPE'
      }, { status: 400 });
    }

    if (!certifiedAt) {
      return NextResponse.json({ 
        error: 'certifiedAt is required',
        code: 'MISSING_CERTIFIED_AT'
      }, { status: 400 });
    }

    // Validate certificationType
    if (certificationType !== 'pre_match' && certificationType !== 'post_match') {
      return NextResponse.json({ 
        error: 'certificationType must be either pre_match or post_match',
        code: 'INVALID_CERTIFICATION_TYPE'
      }, { status: 400 });
    }

    // Validate ID fields are valid integers
    const parsedJerseyId = parseInt(jerseyId);
    if (isNaN(parsedJerseyId)) {
      return NextResponse.json({ 
        error: 'jerseyId must be a valid integer',
        code: 'INVALID_JERSEY_ID'
      }, { status: 400 });
    }

    const parsedMatchId = parseInt(matchId);
    if (isNaN(parsedMatchId)) {
      return NextResponse.json({ 
        error: 'matchId must be a valid integer',
        code: 'INVALID_MATCH_ID'
      }, { status: 400 });
    }

    const parsedInspectorId = parseInt(inspectorId);
    if (isNaN(parsedInspectorId)) {
      return NextResponse.json({ 
        error: 'inspectorId must be a valid integer',
        code: 'INVALID_INSPECTOR_ID'
      }, { status: 400 });
    }

    // Prepare insert data
    const now = new Date().toISOString();
    const insertData: any = {
      jerseyId: parsedJerseyId,
      matchId: parsedMatchId,
      inspectorId: parsedInspectorId,
      certificationType: certificationType.trim(),
      certifiedAt,
      createdAt: now,
      updatedAt: now
    };

    // Add optional fields if provided
    if (minutesPlayed !== undefined && minutesPlayed !== null) {
      const parsedMinutes = parseInt(minutesPlayed);
      if (!isNaN(parsedMinutes)) {
        insertData.minutesPlayed = parsedMinutes;
      }
    }

    if (evidencePhotos) {
      // Validate it's a valid JSON string if provided
      if (typeof evidencePhotos === 'string') {
        try {
          JSON.parse(evidencePhotos);
          insertData.evidencePhotos = evidencePhotos.trim();
        } catch {
          return NextResponse.json({ 
            error: 'evidencePhotos must be a valid JSON string',
            code: 'INVALID_EVIDENCE_PHOTOS'
          }, { status: 400 });
        }
      } else if (Array.isArray(evidencePhotos)) {
        insertData.evidencePhotos = JSON.stringify(evidencePhotos);
      } else {
        return NextResponse.json({ 
          error: 'evidencePhotos must be a JSON string or array',
          code: 'INVALID_EVIDENCE_PHOTOS'
        }, { status: 400 });
      }
    }

    if (notes) {
      insertData.notes = typeof notes === 'string' ? notes.trim() : notes;
    }

    // Insert into database
    const newRecord = await db.insert(jerseyHistory)
      .values(insertData)
      .returning();

    return NextResponse.json(newRecord[0], { status: 201 });
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}