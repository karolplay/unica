import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { nfcTags, jerseys, clubs, players, scanLogs, auctions } from '@/db/schema';
import { eq, sql } from 'drizzle-orm';

// Helper function to validate UID format (14 chars hexadecimal)
function validateUID(uid: string): boolean {
  const uidRegex = /^[0-9a-f]{14}$/i;
  return uidRegex.test(uid);
}

// Helper function to get client IP
function getClientIP(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  const realIp = request.headers.get('x-real-ip');
  return forwarded?.split(',')[0] || realIp || 'unknown';
}

export async function GET() {
  return NextResponse.json({ status: 'ok', service: 'unica-validator', timestamp: new Date().toISOString() });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { uid, device, appVersion } = body;

    // Step 1: Validate required parameters
    if (!uid) {
      return NextResponse.json(
        {
          success: false,
          isAuthentic: false,
          error: 'UID is required',
          code: 'MISSING_UID',
        },
        { status: 400 }
      );
    }

    if (!device) {
      return NextResponse.json(
        {
          success: false,
          isAuthentic: false,
          error: 'Device type is required',
          code: 'MISSING_DEVICE',
        },
        { status: 400 }
      );
    }

    // Step 2: Validate UID format (14 chars hexadecimal)
    if (!validateUID(uid)) {
      return NextResponse.json(
        {
          success: false,
          isAuthentic: false,
          error: 'Invalid UID format. Must be 14 hexadecimal characters',
          code: 'INVALID_UID_FORMAT',
        },
        { status: 400 }
      );
    }

    // Step 3: Find NFC tag by UID (case-insensitive)
    const nfcTagResult = await db
      .select()
      .from(nfcTags)
      .where(sql`LOWER(${nfcTags.uid}) = LOWER(${uid})`)
      .limit(1);

    // Step 4: If tag not found → return NFC_TAG_NOT_FOUND
    if (nfcTagResult.length === 0) {
      return NextResponse.json(
        {
          success: true,
          isAuthentic: false,
          error: 'NFC tag not registered in the system',
          code: 'NFC_TAG_NOT_FOUND',
          nfcTag: {
            uid: uid,
            tagType: 'NTAG213',
            status: 'not_registered',
          },
        },
        { status: 200 }
      );
    }

    const nfcTag = nfcTagResult[0];

    // Step 5: Find linked jersey
    const jerseyResult = await db
      .select()
      .from(jerseys)
      .where(eq(jerseys.id, nfcTag.jerseyId))
      .limit(1);

    if (jerseyResult.length === 0) {
      return NextResponse.json(
        {
          success: true,
          isAuthentic: false,
          error: 'Jersey not found for this NFC tag',
          code: 'JERSEY_NOT_FOUND',
          nfcTag: {
            uid: nfcTag.uid,
            tagType: nfcTag.tagType,
            status: 'orphaned',
          },
        },
        { status: 200 }
      );
    }

    const jersey = jerseyResult[0];

    // Step 6: Increment scan count
    const newScanCount = (nfcTag.scanCount || 0) + 1;
    const now = new Date().toISOString();

    await db
      .update(nfcTags)
      .set({
        scanCount: newScanCount,
        lastScannedAt: now,
        updatedAt: now,
      })
      .where(eq(nfcTags.id, nfcTag.id));

    // Step 7: Log scan in scan_logs table
    const ipAddress = getClientIP(request);
    const userAgent = request.headers.get('user-agent') || '';

    await db.insert(scanLogs).values({
      nfcTagId: nfcTag.id,
      device: device,
      appVersion: appVersion || null,
      scannedAt: now,
      ipAddress: ipAddress,
      userAgent: userAgent,
      createdAt: now,
    });

    // Step 8: Check if scan_count > 200 → flag as suspicious
    if (newScanCount > 200) {
      // Update NFC tag status to suspicious
      await db
        .update(nfcTags)
        .set({
          status: 'suspicious',
          updatedAt: now,
        })
        .where(eq(nfcTags.id, nfcTag.id));

      return NextResponse.json(
        {
          success: true,
          isAuthentic: false,
          error: 'This NFC tag has been flagged as potentially cloned',
          code: 'NFC_TAG_DUPLICATE',
          nfcTag: {
            uid: nfcTag.uid,
            status: 'suspicious',
          },
        },
        { status: 200 }
      );
    }

    // Step 9: Get club information
    const clubResult = await db
      .select()
      .from(clubs)
      .where(eq(clubs.id, jersey.clubId))
      .limit(1);

    const club = clubResult.length > 0 ? clubResult[0] : null;

    // Step 10: Get player information (if assigned)
    let player = null;
    if (jersey.playerId) {
      const playerResult = await db
        .select()
        .from(players)
        .where(eq(players.id, jersey.playerId))
        .limit(1);

      player = playerResult.length > 0 ? playerResult[0] : null;
    }

    // Step 11: Check if jersey has an active auction
    let marketplaceUrl = null;
    const auctionResult = await db
      .select()
      .from(auctions)
      .where(eq(auctions.jerseyId, jersey.id))
      .limit(1);

    if (auctionResult.length > 0) {
      const auction = auctionResult[0];
      const baseUrl = 'https://unicahistory.com';
      marketplaceUrl = `${baseUrl}/marketplace/${auction.id}`;
    }

    // Step 12: Get first image from mediaImages (Cloudinary)
    let firstImageUrl = null;
    if (jersey.mediaImages) {
      try {
        const images = typeof jersey.mediaImages === 'string' 
          ? JSON.parse(jersey.mediaImages) 
          : jersey.mediaImages;
        if (Array.isArray(images) && images.length > 0) {
          firstImageUrl = images[0];
        }
      } catch (e) {
        console.error('Error parsing mediaImages:', e);
      }
    }
    // Fallback to legacy imageUrl if no mediaImages
    if (!firstImageUrl && jersey.imageUrl) {
      firstImageUrl = jersey.imageUrl;
    }

    // Step 13: Generate web URL
    const baseUrl = 'https://unicahistory.com';
    const webUrl = `${baseUrl}/history/${jersey.ivi}`;

    // Step 14: Return success response with complete data
    return NextResponse.json(
      {
        success: true,
        isAuthentic: true,
        ivi: jersey.ivi,
        webUrl: webUrl,
        marketplaceUrl: marketplaceUrl,
        imageUrl: firstImageUrl,
        jersey: {
          id: jersey.id,
          ivi: jersey.ivi,
          jerseyNumber: jersey.jerseyNumber,
          jerseyType: jersey.jerseyType,
          size: jersey.size,
          status: jersey.status === 'certified' ? 'authentic' : jersey.status,
        },
        nfcTag: {
          uid: nfcTag.uid,
          tagType: nfcTag.tagType,
          status: nfcTag.status === 'active' ? 'valid' : nfcTag.status,
        },
        club: club
          ? {
              id: club.id,
              name: club.name,
            }
          : null,
        player: player
          ? {
              id: player.id,
              name: player.name,
            }
          : null,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('POST /api/unica/validator error:', error);
    return NextResponse.json(
      {
        success: false,
        isAuthentic: false,
        error: 'Internal server error',
        code: 'INTERNAL_ERROR',
      },
      { status: 500 }
    );
  }
}