import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { jerseys } from '@/db/schema';
import { eq, sql } from 'drizzle-orm';

/**
 * IVI-only Lookup Endpoint (Non-Verification Mode)
 * 
 * This endpoint provides informational lookup for jerseys using only the IVI code.
 * It does NOT perform any authentication, cryptographic validation, or NFC validation.
 * 
 * Use case: Someone sees a jersey in a store and wants to view its public history
 * without scanning NFC or performing authentication.
 */

export async function GET(request: NextRequest) {
  try {
    // Step 1: Extract IVI from query parameters
    const { searchParams } = new URL(request.url);
    const ivi = searchParams.get('ivi');

    // Step 2: Validate that IVI is provided
    if (!ivi || ivi.trim() === '') {
      return NextResponse.json(
        {
          status: 'error',
          message: 'IVI parameter is required',
        },
        { status: 400 }
      );
    }

    // Step 3: Query database for jersey with matching IVI (case-insensitive)
    const jerseyResult = await db
      .select({
        id: jerseys.id,
        ivi: jerseys.ivi,
      })
      .from(jerseys)
      .where(sql`LOWER(${jerseys.ivi}) = LOWER(${ivi.trim()})`)
      .limit(1);

    // Step 4: If not found, return not_found status
    if (jerseyResult.length === 0) {
      // Log lookup attempt (not found)
      console.log(`[IVI Lookup] Not found: ${ivi}`);
      
      return NextResponse.json(
        {
          status: 'not_found',
        },
        { status: 200 }
      );
    }

    const jersey = jerseyResult[0];

    // Step 5: Generate public history URL
    // Always use unicahistory.com domain in production, localhost only for local development
    const host = request.headers.get('host') || '';
    const isLocalhost = host.includes('localhost') || host.includes('127.0.0.1');
    
    const baseUrl = isLocalhost 
      ? 'http://localhost:3000'
      : 'https://unicahistory.com';
    
    const historyUrl = `${baseUrl}/history/${jersey.ivi}`;

    // Log successful lookup
    console.log(`[IVI Lookup] Success: ${ivi} → ${historyUrl}`);

    // Step 6: Return success response with history URL
    return NextResponse.json(
      {
        status: 'ok',
        ivi: jersey.ivi,
        historyUrl: historyUrl,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[IVI Lookup] Error:', error);
    return NextResponse.json(
      {
        status: 'error',
        message: 'Internal server error',
      },
      { status: 500 }
    );
  }
}