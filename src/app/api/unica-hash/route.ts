import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { unicaHashRecords } from '@/db/schema';
import { eq, and, desc } from 'drizzle-orm';
import crypto from 'crypto';

const VALID_HASH_TYPES = ['pre_match', 'post_match', 'ownership_transfer'];

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const jerseyId = searchParams.get('jerseyId');
    const hashType = searchParams.get('hashType');

    let query = db.select().from(unicaHashRecords);

    // Build filter conditions
    const conditions = [];
    
    if (jerseyId) {
      const parsedJerseyId = parseInt(jerseyId);
      if (isNaN(parsedJerseyId)) {
        return NextResponse.json({ 
          error: 'Invalid jerseyId parameter',
          code: 'INVALID_JERSEY_ID' 
        }, { status: 400 });
      }
      conditions.push(eq(unicaHashRecords.jerseyId, parsedJerseyId));
    }

    if (hashType) {
      if (!VALID_HASH_TYPES.includes(hashType)) {
        return NextResponse.json({ 
          error: `Invalid hashType. Must be one of: ${VALID_HASH_TYPES.join(', ')}`,
          code: 'INVALID_HASH_TYPE' 
        }, { status: 400 });
      }
      conditions.push(eq(unicaHashRecords.hashType, hashType));
    }

    // Apply filters if any
    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    // Apply sorting and pagination
    const results = await query
      .orderBy(desc(unicaHashRecords.createdAt))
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
    const { jerseyId, ivi, uid, historySnapshot, hashType, verifiedByInspectorId } = body;

    // Validate required fields
    if (!jerseyId) {
      return NextResponse.json({ 
        error: 'jerseyId is required',
        code: 'MISSING_JERSEY_ID' 
      }, { status: 400 });
    }

    if (!ivi || typeof ivi !== 'string') {
      return NextResponse.json({ 
        error: 'ivi is required and must be a string',
        code: 'MISSING_IVI' 
      }, { status: 400 });
    }

    if (!uid || typeof uid !== 'string') {
      return NextResponse.json({ 
        error: 'uid is required and must be a string',
        code: 'MISSING_UID' 
      }, { status: 400 });
    }

    if (!historySnapshot || typeof historySnapshot !== 'string') {
      return NextResponse.json({ 
        error: 'historySnapshot is required and must be a JSON string',
        code: 'MISSING_HISTORY_SNAPSHOT' 
      }, { status: 400 });
    }

    if (!hashType || typeof hashType !== 'string') {
      return NextResponse.json({ 
        error: 'hashType is required',
        code: 'MISSING_HASH_TYPE' 
      }, { status: 400 });
    }

    // Validate hashType
    if (!VALID_HASH_TYPES.includes(hashType)) {
      return NextResponse.json({ 
        error: `Invalid hashType. Must be one of: ${VALID_HASH_TYPES.join(', ')}`,
        code: 'INVALID_HASH_TYPE' 
      }, { status: 400 });
    }

    // Validate jerseyId is a valid integer
    const parsedJerseyId = parseInt(jerseyId);
    if (isNaN(parsedJerseyId)) {
      return NextResponse.json({ 
        error: 'jerseyId must be a valid integer',
        code: 'INVALID_JERSEY_ID' 
      }, { status: 400 });
    }

    // Validate verifiedByInspectorId if provided
    let parsedInspectorId = null;
    if (verifiedByInspectorId !== undefined && verifiedByInspectorId !== null) {
      parsedInspectorId = parseInt(verifiedByInspectorId);
      if (isNaN(parsedInspectorId)) {
        return NextResponse.json({ 
          error: 'verifiedByInspectorId must be a valid integer',
          code: 'INVALID_INSPECTOR_ID' 
        }, { status: 400 });
      }
    }

    // Validate historySnapshot is valid JSON
    try {
      JSON.parse(historySnapshot);
    } catch (error) {
      return NextResponse.json({ 
        error: 'historySnapshot must be a valid JSON string',
        code: 'INVALID_JSON_SNAPSHOT' 
      }, { status: 400 });
    }

    // Sanitize text inputs
    const sanitizedIvi = ivi.trim();
    const sanitizedUid = uid.trim();
    const sanitizedHistorySnapshot = historySnapshot.trim();
    const sanitizedHashType = hashType.trim();

    // Generate timestamp
    const createdAt = new Date().toISOString();

    // Generate SHA-256 hash
    const dataToHash = sanitizedIvi + sanitizedUid + sanitizedHistorySnapshot + sanitizedHashType + createdAt;
    const hashValue = crypto.createHash('sha256').update(dataToHash).digest('hex');

    // Prepare insert data
    const insertData: any = {
      jerseyId: parsedJerseyId,
      ivi: sanitizedIvi,
      uid: sanitizedUid,
      historySnapshot: sanitizedHistorySnapshot,
      hashValue,
      hashType: sanitizedHashType,
      createdAt,
    };

    // Add optional inspector ID if provided
    if (parsedInspectorId !== null) {
      insertData.verifiedByInspectorId = parsedInspectorId;
    }

    // Insert into database
    const newRecord = await db.insert(unicaHashRecords)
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