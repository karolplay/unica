import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { nfcTags, jerseys, scanLogs } from '@/db/schema';
import { eq, sql } from 'drizzle-orm';
import { verifyNtag424Sun } from '@/lib/nfc-crypto';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const uid = searchParams.get('uid');
    const ctr = searchParams.get('ctr');
    const cmac = searchParams.get('cmac');
    const ivi = searchParams.get('ivi');

    if (!uid || !ctr || !cmac) {
      return NextResponse.json({
        success: false,
        error: 'Missing required SUN parameters (uid, ctr, cmac)',
        code: 'MISSING_PARAMETERS'
      }, { status: 400 });
    }

    // 1. Find the NFC tag in database
    const nfcTagResult = await db
      .select()
      .from(nfcTags)
      .where(sql`LOWER(${nfcTags.uid}) = LOWER(${uid})`)
      .limit(1);

    if (nfcTagResult.length === 0) {
      return NextResponse.json({
        success: false,
        isAuthentic: false,
        error: 'NFC tag not found in database',
        code: 'TAG_NOT_FOUND'
      }, { status: 404 });
    }

    const nfcTag = nfcTagResult[0];

    // 2. Cryptographic Verification
    // Use the production key for SDM (Key 1) as configured in the manual
    const sdmKey = process.env.NFC_AES_KEY_1_NTAG424 || 'A0B0C0D0E0F0A1B1C1D1E1F1A2B2C2D2';
    
    // Pass the full URL to allow the crypto lib to extract the signed message part correctly
    const isValid = verifyNtag424Sun(uid, ctr, cmac, sdmKey, request.url);

    if (!isValid) {
      return NextResponse.json({
        success: true,
        isAuthentic: false,
        error: 'Cryptographic signature (CMAC) is invalid',
        code: 'INVALID_SIGNATURE'
      });
    }

    // 3. Counter Verification (Anti-cloning / Replay protection)
    const currentCounter = parseInt(ctr, 16);
    const lastCounter = nfcTag.lastCounter || 0;

    if (currentCounter <= lastCounter) {
      return NextResponse.json({
        success: true,
        isAuthentic: false,
        error: 'Counter has not increased. Possible replay attack or cloned tag.',
        code: 'REPLAY_ATTACK',
        details: { received: currentCounter, last: lastCounter }
      });
    }

    // 4. Update Database
    const now = new Date().toISOString();
    await db.update(nfcTags)
      .set({
        lastCounter: currentCounter,
        scanCount: (nfcTag.scanCount || 0) + 1,
        lastScannedAt: now,
        updatedAt: now
      })
      .where(eq(nfcTags.id, nfcTag.id));

    // 5. Log the scan
    const ipAddress = request.headers.get('x-forwarded-for')?.split(',')[0] || request.headers.get('x-real-ip') || 'unknown';
    await db.insert(scanLogs).values({
      nfcTagId: nfcTag.id,
      device: request.headers.get('user-agent') || 'Unknown',
      scannedAt: now,
      ipAddress: ipAddress,
      userAgent: request.headers.get('user-agent'),
      createdAt: now,
    });

    // 6. Return Success with Jersey Data
    const jerseyResult = await db.select().from(jerseys).where(eq(jerseys.id, nfcTag.jerseyId)).limit(1);
    const jersey = jerseyResult[0];

    return NextResponse.json({
      success: true,
      isAuthentic: true,
      message: 'NFC Tag verified cryptographically',
      data: {
        uid,
        counter: currentCounter,
        ivi: jersey?.ivi || ivi,
        verifiedAt: now
      }
    });

  } catch (error) {
    console.error('Verify SUN error:', error);
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      code: 'INTERNAL_ERROR'
    }, { status: 500 });
  }
}
