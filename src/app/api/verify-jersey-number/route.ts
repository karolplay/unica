import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { nfcTags, jerseys } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { uid, jerseyNumber } = body;

    // Validate required fields
    if (!uid) {
      return NextResponse.json({ 
        error: "UID is required",
        code: "MISSING_UID" 
      }, { status: 400 });
    }

    if (jerseyNumber === undefined || jerseyNumber === null) {
      return NextResponse.json({ 
        error: "Jersey number is required",
        code: "MISSING_JERSEY_NUMBER" 
      }, { status: 400 });
    }

    // Validate jerseyNumber is a valid number
    const parsedJerseyNumber = parseInt(jerseyNumber.toString());
    if (isNaN(parsedJerseyNumber)) {
      return NextResponse.json({ 
        error: "Jersey number must be a valid number",
        code: "INVALID_JERSEY_NUMBER" 
      }, { status: 400 });
    }

    // Find NFC tag by uid
    const nfcTagResult = await db.select()
      .from(nfcTags)
      .where(eq(nfcTags.uid, uid))
      .limit(1);

    if (nfcTagResult.length === 0) {
      return NextResponse.json({ 
        error: "NFC tag not found",
        code: "NFC_TAG_NOT_FOUND" 
      }, { status: 404 });
    }

    const nfcTag = nfcTagResult[0];

    // Get linked jersey by jerseyId from NFC tag
    const jerseyResult = await db.select()
      .from(jerseys)
      .where(eq(jerseys.id, nfcTag.jerseyId))
      .limit(1);

    if (jerseyResult.length === 0) {
      return NextResponse.json({ 
        error: "Jersey not found",
        code: "JERSEY_NOT_FOUND" 
      }, { status: 404 });
    }

    const jersey = jerseyResult[0];

    // Compare jersey numbers
    const verified = jersey.jerseyNumber === parsedJerseyNumber;

    if (verified) {
      return NextResponse.json({
        verified: true,
        jersey,
        nfcTag,
        message: "Jersey number verified successfully"
      }, { status: 200 });
    } else {
      return NextResponse.json({
        verified: false,
        jersey,
        nfcTag,
        message: `Jersey number mismatch. Expected: ${jersey.jerseyNumber}, Received: ${parsedJerseyNumber}`
      }, { status: 200 });
    }

  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}