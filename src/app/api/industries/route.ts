import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { industries } from '@/db/schema';
import { asc } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const results = await db.select().from(industries).orderBy(asc(industries.name));
    return NextResponse.json(results);
  } catch (error) {
    console.error('GET industries error:', error);
    return NextResponse.json({ 
      error: 'Internal server error' 
    }, { status: 500 });
  }
}
