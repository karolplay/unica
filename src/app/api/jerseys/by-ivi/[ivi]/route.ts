import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { jerseys } from '@/db/schema';
import { eq, sql } from 'drizzle-orm';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ ivi: string }> }
) {
  try {
    const { ivi } = await context.params;

    // Validate IVI parameter
    if (!ivi || ivi.trim() === '') {
      return NextResponse.json(
        { 
          error: 'IVI code is required',
          code: 'MISSING_IVI' 
        },
        { status: 400 }
      );
    }

    // Find jersey by IVI (case-insensitive)
    const jersey = await db
      .select()
      .from(jerseys)
      .where(sql`lower(${jerseys.ivi}) = lower(${ivi})`)
      .limit(1);

    if (jersey.length === 0) {
      return NextResponse.json(
        { 
          error: `Jersey not found with IVI: ${ivi}`,
          code: 'JERSEY_NOT_FOUND' 
        },
        { status: 404 }
      );
    }

    // Parse JSON fields
    const jerseyData = jersey[0];
    const response = {
      ...jerseyData,
      mediaImages: jerseyData.mediaImages 
        ? (typeof jerseyData.mediaImages === 'string' 
            ? JSON.parse(jerseyData.mediaImages) 
            : jerseyData.mediaImages)
        : [],
      mediaVideos: jerseyData.mediaVideos
        ? (typeof jerseyData.mediaVideos === 'string'
            ? JSON.parse(jerseyData.mediaVideos)
            : jerseyData.mediaVideos)
        : [],
    };

    return NextResponse.json(response, { status: 200 });
  } catch (error) {
    console.error('GET jersey by IVI error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error')
      },
      { status: 500 }
    );
  }
}