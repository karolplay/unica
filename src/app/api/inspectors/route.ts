import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { inspectors, users, federations } from '@/db/schema';
import { eq, like, and, desc } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const currentUser = await getCurrentUser(request);
    if (!currentUser || (currentUser.role !== 'superadmin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');

    // Single record by ID
    if (id) {
      if (!id || isNaN(parseInt(id))) {
        return NextResponse.json({ 
          error: "Valid ID is required",
          code: "INVALID_ID" 
        }, { status: 400 });
      }

      const record = await db.select()
        .from(inspectors)
        .where(eq(inspectors.id, parseInt(id)))
        .limit(1);

      if (record.length === 0) {
        return NextResponse.json({ error: 'Inspector not found' }, { status: 404 });
      }

      return NextResponse.json(record[0], { status: 200 });
    }

    // List with pagination, filtering, and search
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const search = searchParams.get('search');
    const federationId = searchParams.get('federationId');

    let query = db.select().from(inspectors);

    // Build where conditions
    const conditions = [];

    if (federationId) {
      const fedId = parseInt(federationId);
      if (!isNaN(fedId)) {
        conditions.push(eq(inspectors.federationId, fedId));
      }
    }

    if (search) {
      conditions.push(like(inspectors.certificationNumber, `%${search}%`));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    const results = await query
      .orderBy(desc(inspectors.createdAt))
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
    if (!currentUser || (currentUser.role !== 'superadmin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { userId, federationId, certificationNumber, status } = body;

    // Validate required fields
    if (!userId) {
      return NextResponse.json({ 
        error: "userId is required",
        code: "MISSING_USER_ID" 
      }, { status: 400 });
    }

    if (!federationId) {
      return NextResponse.json({ 
        error: "federationId is required",
        code: "MISSING_FEDERATION_ID" 
      }, { status: 400 });
    }

    if (!certificationNumber || typeof certificationNumber !== 'string') {
      return NextResponse.json({ 
        error: "certificationNumber is required and must be a string",
        code: "MISSING_CERTIFICATION_NUMBER" 
      }, { status: 400 });
    }

    // Sanitize inputs
    const sanitizedCertNumber = certificationNumber.trim();

    if (!sanitizedCertNumber) {
      return NextResponse.json({ 
        error: "certificationNumber cannot be empty",
        code: "EMPTY_CERTIFICATION_NUMBER" 
      }, { status: 400 });
    }

    // Validate userId exists
    const userExists = await db.select()
      .from(users)
      .where(eq(users.id, parseInt(userId)))
      .limit(1);

    if (userExists.length === 0) {
      return NextResponse.json({ 
        error: "User with provided userId does not exist",
        code: "INVALID_USER_ID" 
      }, { status: 400 });
    }

    // Validate federationId exists
    const federationExists = await db.select()
      .from(federations)
      .where(eq(federations.id, parseInt(federationId)))
      .limit(1);

    if (federationExists.length === 0) {
      return NextResponse.json({ 
        error: "Federation with provided federationId does not exist",
        code: "INVALID_FEDERATION_ID" 
      }, { status: 400 });
    }

    // Check if certificationNumber is unique
    const existingInspector = await db.select()
      .from(inspectors)
      .where(eq(inspectors.certificationNumber, sanitizedCertNumber))
      .limit(1);

    if (existingInspector.length > 0) {
      return NextResponse.json({ 
        error: "Inspector with this certification number already exists",
        code: "DUPLICATE_CERTIFICATION_NUMBER" 
      }, { status: 400 });
    }

    // Create new inspector
    const now = new Date().toISOString();
    const newInspector = await db.insert(inspectors)
      .values({
        userId: parseInt(userId),
        federationId: parseInt(federationId),
        certificationNumber: sanitizedCertNumber,
        status: status?.trim() || 'active',
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    return NextResponse.json(newInspector[0], { status: 201 });
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}