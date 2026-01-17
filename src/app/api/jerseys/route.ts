import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { jerseys, clubs, industries } from '@/db/schema';
import { eq, like, and, desc } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

const ALLOWED_JERSEY_TYPES = ['home', 'away', 'legend_edition', 'match_worn'];
const ALLOWED_SIZES = ['S', 'M', 'L', 'XL'];
const ALLOWED_STATUSES = ['inventory', 'assigned', 'pre_match_certified', 'match_used_verified', 'for_sale'];

export async function GET(request: NextRequest) {
  try {
    const currentUser = await getCurrentUser(request);
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');

    // Single record fetch
    if (id) {
      if (!id || isNaN(parseInt(id))) {
        return NextResponse.json({ 
          error: "Valid ID is required",
          code: "INVALID_ID" 
        }, { status: 400 });
      }

      const jersey = await db.select({
        id: jerseys.id,
        industryId: jerseys.industryId,
        clubId: jerseys.clubId,
        playerId: jerseys.playerId,
        matchId: jerseys.matchId,
        ivi: jerseys.ivi,
        jerseyNumber: jerseys.jerseyNumber,
        jerseyType: jerseys.jerseyType,
        size: jerseys.size,
        status: jerseys.status,
        certificationStatus: jerseys.certificationStatus,
        isCollectionOnly: jerseys.isCollectionOnly,
        estimatedValue: jerseys.estimatedValue,
        showEstimatedValue: jerseys.showEstimatedValue,
        attributes: jerseys.attributes,
        imageUrl: jerseys.imageUrl,
        mediaImages: jerseys.mediaImages,
        mediaVideos: jerseys.mediaVideos,
        createdAt: jerseys.createdAt,
        updatedAt: jerseys.updatedAt,
        industry: {
          id: industries.id,
          name: industries.name,
          slug: industries.slug,
        }
      })
        .from(jerseys)
        .leftJoin(industries, eq(jerseys.industryId, industries.id))
        .where(eq(jerseys.id, parseInt(id)))
        .limit(1);

      if (jersey.length === 0) {
        return NextResponse.json({ 
          error: 'Jersey not found',
          code: "NOT_FOUND" 
        }, { status: 404 });
      }

      return NextResponse.json(jersey[0], { status: 200 });
    }

    // List with filters and pagination
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const search = searchParams.get('search');
    const clubId = searchParams.get('clubId');
    const playerId = searchParams.get('playerId');
    const matchId = searchParams.get('matchId');
    const industryId = searchParams.get('industryId');
    const status = searchParams.get('status');
    const certificationStatus = searchParams.get('certificationStatus');
    const isCollectionOnly = searchParams.get('isCollectionOnly');

    let query = db.select({
      id: jerseys.id,
      industryId: jerseys.industryId,
      clubId: jerseys.clubId,
      playerId: jerseys.playerId,
      matchId: jerseys.matchId,
      ivi: jerseys.ivi,
      jerseyNumber: jerseys.jerseyNumber,
      jerseyType: jerseys.jerseyType,
      size: jerseys.size,
      status: jerseys.status,
      certificationStatus: jerseys.certificationStatus,
      isCollectionOnly: jerseys.isCollectionOnly,
      estimatedValue: jerseys.estimatedValue,
      showEstimatedValue: jerseys.showEstimatedValue,
      attributes: jerseys.attributes,
      imageUrl: jerseys.imageUrl,
      createdAt: jerseys.createdAt,
      industry: {
        id: industries.id,
        name: industries.name,
        slug: industries.slug,
      }
    })
    .from(jerseys)
    .leftJoin(industries, eq(jerseys.industryId, industries.id));

    const conditions = [];

    // Filter by industryId
    if (industryId) {
      conditions.push(eq(jerseys.industryId, industryId));
    }

    // Filter by clubId
    if (clubId && !isNaN(parseInt(clubId))) {
      conditions.push(eq(jerseys.clubId, parseInt(clubId)));
    }

    // Filter by certificationStatus
    if (certificationStatus) {
      conditions.push(eq(jerseys.certificationStatus, certificationStatus));
    }

    // Filter by isCollectionOnly
    if (isCollectionOnly !== null) {
      conditions.push(eq(jerseys.isCollectionOnly, isCollectionOnly === 'true'));
    }

    // Search by ivi
    if (search) {
      conditions.push(like(jerseys.ivi, `%${search}%`));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }

    const results = await query
      .orderBy(desc(jerseys.createdAt))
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
    const currentUser = await getCurrentUser(request);
    if (!currentUser || (currentUser.role !== 'inspector' && currentUser.role !== 'superadmin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { 
      industryId,
      clubId, 
      playerId, 
      matchId, 
      ivi, 
      jerseyNumber, 
      jerseyType, 
      size, 
      status, 
      certificationStatus,
      isCollectionOnly,
      estimatedValue,
      showEstimatedValue,
      attributes,
      imageUrl,
      mediaImages,
      mediaVideos
    } = body;

    // Validate required fields
    if (!ivi || typeof ivi !== 'string' || ivi.trim() === '') {
      return NextResponse.json({ 
        error: "ivi is required",
        code: "MISSING_IVI" 
      }, { status: 400 });
    }

    // Sanitize inputs
    const sanitizedIvi = ivi.trim().toUpperCase();

    // Check if ivi is unique
    const existingJersey = await db.select()
      .from(jerseys)
      .where(eq(jerseys.ivi, sanitizedIvi))
      .limit(1);

    if (existingJersey.length > 0) {
      return NextResponse.json({ 
        error: "IVI must be unique",
        code: "DUPLICATE_IVI" 
      }, { status: 400 });
    }

    // Prepare insert data
    const now = new Date().toISOString();
    const insertData: any = {
      industryId: industryId,
      ivi: sanitizedIvi,
      status: status || 'inventory',
      certificationStatus: certificationStatus || 'none',
      isCollectionOnly: isCollectionOnly || false,
      estimatedValue: estimatedValue,
      showEstimatedValue: showEstimatedValue || false,
      attributes: attributes || {},
      mediaImages: JSON.stringify(mediaImages || []),
      mediaVideos: JSON.stringify(mediaVideos || []),
      createdAt: now,
      updatedAt: now,
    };

    // Add optional fields
    if (clubId && !isNaN(parseInt(clubId))) {
      insertData.clubId = parseInt(clubId);
    }
    if (playerId && !isNaN(parseInt(playerId))) {
      insertData.playerId = parseInt(playerId);
    }
    if (matchId && !isNaN(parseInt(matchId))) {
      insertData.matchId = parseInt(matchId);
    }
    if (jerseyNumber !== undefined) {
      insertData.jerseyNumber = parseInt(jerseyNumber);
    }
    if (jerseyType) {
      insertData.jerseyType = jerseyType;
    }
    if (size) {
      insertData.size = size;
    }
    if (imageUrl && typeof imageUrl === 'string' && imageUrl.trim() !== '') {
      insertData.imageUrl = imageUrl.trim();
    }

    // Insert jersey
    const newJersey = await db.insert(jerseys)
      .values(insertData)
      .returning();

    return NextResponse.json(newJersey[0], { status: 201 });
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}
