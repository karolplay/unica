import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { nfcTags } from '@/db/schema';
import { eq, sql } from 'drizzle-orm';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ uid: string }> }
) {
  try {
    const params = await context.params;
    const { uid } = params;

    // Validate uid parameter
    if (!uid || uid.trim() === '') {
      return NextResponse.json(
        { 
          error: 'UID parameter is required',
          code: 'MISSING_UID' 
        },
        { status: 400 }
      );
    }

    // Query for NFC tag with case-insensitive UID search
    const nfcTag = await db
      .select()
      .from(nfcTags)
      .where(sql`lower(${nfcTags.uid}) = lower(${uid.trim()})`)
      .limit(1);

    // Check if NFC tag exists
    if (nfcTag.length === 0) {
      return NextResponse.json(
        { 
          error: `NFC tag not found with UID: ${uid}`,
          code: 'NFC_TAG_NOT_FOUND' 
        },
        { status: 404 }
      );
    }

    // Return the NFC tag object
    return NextResponse.json(nfcTag[0], { status: 200 });

  } catch (error) {
    console.error('GET NFC tag by UID error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error')
      },
      { status: 500 }
    );
  }
}