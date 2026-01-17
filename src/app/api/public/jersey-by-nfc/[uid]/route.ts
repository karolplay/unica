import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { nfcTags, jerseys, clubs, players, matches, jerseyHistory } from '@/db/schema';
import { eq, sql } from 'drizzle-orm';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ uid: string }> }
) {
  try {
    const { uid } = await context.params;

    // Validate UID parameter
    if (!uid || uid.trim() === '') {
      return NextResponse.json(
        { 
          success: false,
          isAuthentic: false,
          error: 'UID parameter is required',
          code: 'MISSING_UID' 
        },
        { status: 400 }
      );
    }

    // Find NFC tag by UID (case-insensitive)
    const nfcTagResult = await db.select()
      .from(nfcTags)
      .where(sql`LOWER(${nfcTags.uid}) = LOWER(${uid})`)
      .limit(1);

    if (nfcTagResult.length === 0) {
      return NextResponse.json(
        { 
          success: false,
          isAuthentic: false,
          error: 'Jersey not found with this NFC tag',
          code: 'NFC_TAG_NOT_FOUND' 
        },
        { status: 404 }
      );
    }

    const nfcTag = nfcTagResult[0];

    // Get linked jersey
    const jerseyResult = await db.select()
      .from(jerseys)
      .where(eq(jerseys.id, nfcTag.jerseyId))
      .limit(1);

    if (jerseyResult.length === 0) {
      return NextResponse.json(
        { 
          success: false,
          isAuthentic: false,
          error: 'Jersey not found with this NFC tag',
          code: 'JERSEY_NOT_FOUND' 
        },
        { status: 404 }
      );
    }

    const jersey = jerseyResult[0];

    // Determine authenticity based on:
    // 1. NFC tag exists and is active
    // 2. Jersey is linked and has valid IVI
    // 3. Tag type is NTAG213 or NTAG424DNA
    const isAuthentic = 
      nfcTag.status === 'active' && 
      jersey.ivi && 
      jersey.ivi.trim() !== '' &&
      (nfcTag.tagType === 'NTAG213' || nfcTag.tagType === 'NTAG424DNA');

    // Get related club information
    const clubResult = await db.select()
      .from(clubs)
      .where(eq(clubs.id, jersey.clubId))
      .limit(1);

    const club = clubResult.length > 0 ? clubResult[0] : null;

    // Get related player information (if assigned)
    let player = null;
    if (jersey.playerId) {
      const playerResult = await db.select()
        .from(players)
        .where(eq(players.id, jersey.playerId))
        .limit(1);
      
      player = playerResult.length > 0 ? playerResult[0] : null;
    }

    // Get related match information (if assigned)
    let match = null;
    if (jersey.matchId) {
      const matchResult = await db.select()
        .from(matches)
        .where(eq(matches.id, jersey.matchId))
        .limit(1);
      
      match = matchResult.length > 0 ? matchResult[0] : null;
    }

    // Get certification history for the jersey
    const certificationHistory = await db.select()
      .from(jerseyHistory)
      .where(eq(jerseyHistory.jerseyId, jersey.id))
      .orderBy(sql`${jerseyHistory.certifiedAt} DESC`);

    // Calculate scan information
    const scanInfo = {
      totalScans: nfcTag.lastScannedAt ? 1 : 0,
      lastScanned: nfcTag.lastScannedAt || null
    };

    // Generate web URL for viewing the jersey
    const baseUrl = request.headers.get('origin') || 'https://yourapp.com';
    const webUrl = `${baseUrl}/marketplace/${jersey.id}`;
    const certificationUrl = `${baseUrl}/certificacion/${nfcTag.uid}`;

    // Return comprehensive response optimized for Android app
    return NextResponse.json({
      success: true,
      isAuthentic,
      ivi: jersey.ivi,
      webUrl,
      certificationUrl,
      jersey: {
        id: jersey.id,
        ivi: jersey.ivi,
        jerseyNumber: jersey.jerseyNumber,
        jerseyType: jersey.jerseyType,
        size: jersey.size,
        status: jersey.status,
        imageUrl: jersey.imageUrl,
        mediaImages: jersey.mediaImages,
        mediaVideos: jersey.mediaVideos,
      },
      nfcTag: {
        uid: nfcTag.uid,
        tagType: nfcTag.tagType,
        attachedAt: nfcTag.attachedAt,
        lastScannedAt: nfcTag.lastScannedAt,
        status: nfcTag.status,
      },
      club,
      player,
      match,
      certificationHistory,
      scanInfo
    }, { status: 200 });

  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json(
      { 
        success: false,
        isAuthentic: false,
        error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error')
      },
      { status: 500 }
    );
  }
}