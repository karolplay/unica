import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { nfcTags, jerseys } from '@/db/schema';
import { eq, like, and, or, desc } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const currentUser = await getCurrentUser(request);
    if (!currentUser || (currentUser.role !== 'inspector' && currentUser.role !== 'superadmin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    // Single record fetch by ID
    if (id) {
      if (!id || isNaN(parseInt(id))) {
        return NextResponse.json({ 
          error: "Valid ID is required",
          code: "INVALID_ID" 
        }, { status: 400 });
      }

      const record = await db.select()
        .from(nfcTags)
        .where(eq(nfcTags.id, parseInt(id)))
        .limit(1);

      if (record.length === 0) {
        return NextResponse.json({ 
          error: 'NFC tag not found',
          code: "NOT_FOUND" 
        }, { status: 404 });
      }

      return NextResponse.json(record[0], { status: 200 });
    }

    // List with pagination and filters
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const search = searchParams.get('search');
    const jerseyId = searchParams.get('jerseyId');
    const tagType = searchParams.get('tagType');
    const status = searchParams.get('status');

    let query = db.select().from(nfcTags);

    // Build filter conditions
    const conditions = [];

    if (jerseyId) {
      conditions.push(eq(nfcTags.jerseyId, parseInt(jerseyId)));
    }

    if (tagType) {
      conditions.push(eq(nfcTags.tagType, tagType));
    }

    if (status) {
      conditions.push(eq(nfcTags.status, status));
    }

    if (search) {
      conditions.push(like(nfcTags.uid, `%${search}%`));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    const results = await query
      .orderBy(desc(nfcTags.createdAt))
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
    const { jerseyId, uid, tagType, attachedAt, status, lastCounter, lastScannedAt } = body;

    // Validate required fields
    if (!jerseyId) {
      return NextResponse.json({ 
        error: "jerseyId is required",
        code: "MISSING_JERSEY_ID" 
      }, { status: 400 });
    }

    if (!uid) {
      return NextResponse.json({ 
        error: "uid is required",
        code: "MISSING_UID" 
      }, { status: 400 });
    }

    if (!tagType) {
      return NextResponse.json({ 
        error: "tagType is required",
        code: "MISSING_TAG_TYPE" 
      }, { status: 400 });
    }

    if (!attachedAt) {
      return NextResponse.json({ 
        error: "attachedAt is required",
        code: "MISSING_ATTACHED_AT" 
      }, { status: 400 });
    }

    // Validate tagType
    if (tagType !== 'NTAG213' && tagType !== 'NTAG424DNA') {
      return NextResponse.json({ 
        error: "tagType must be either NTAG213 or NTAG424DNA",
        code: "INVALID_TAG_TYPE" 
      }, { status: 400 });
    }

    // Sanitize inputs
    const sanitizedUid = uid.toString().trim().toUpperCase();
    const sanitizedTagType = tagType.trim();
    const sanitizedAttachedAt = attachedAt.trim();

    // Check if jerseyId exists
    const existingJersey = await db.select()
      .from(jerseys)
      .where(eq(jerseys.id, parseInt(jerseyId)))
      .limit(1);

    if (existingJersey.length === 0) {
      return NextResponse.json({ 
        error: "Jersey with provided jerseyId does not exist",
        code: "JERSEY_NOT_FOUND" 
      }, { status: 400 });
    }

    // Check if uid is unique
    const existingUid = await db.select()
      .from(nfcTags)
      .where(eq(nfcTags.uid, sanitizedUid))
      .limit(1);

    if (existingUid.length > 0) {
      return NextResponse.json({ 
        error: "NFC tag with this UID already exists",
        code: "DUPLICATE_UID" 
      }, { status: 400 });
    }

    // Check if jerseyId is unique
    const existingJerseyId = await db.select()
      .from(nfcTags)
      .where(eq(nfcTags.jerseyId, parseInt(jerseyId)))
      .limit(1);

    if (existingJerseyId.length > 0) {
      return NextResponse.json({ 
        error: "NFC tag for this jersey already exists",
        code: "DUPLICATE_JERSEY_ID" 
      }, { status: 400 });
    }

    const now = new Date().toISOString();

    // Prepare insert data
    const insertData: any = {
      jerseyId: parseInt(jerseyId),
      uid: sanitizedUid,
      tagType: sanitizedTagType,
      attachedAt: sanitizedAttachedAt,
      status: status?.trim() || 'active',
      createdAt: now,
      updatedAt: now,
    };

    // Add optional fields if provided
    if (lastCounter !== undefined && lastCounter !== null) {
      insertData.lastCounter = parseInt(lastCounter);
    }

    if (lastScannedAt) {
      insertData.lastScannedAt = lastScannedAt.trim();
    }

    const newRecord = await db.insert(nfcTags)
      .values(insertData)
      .returning();

    return NextResponse.json(newRecord[0], { status: 201 });
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const currentUser = await getCurrentUser(request);
    if (!currentUser || (currentUser.role !== 'inspector' && currentUser.role !== 'superadmin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json({ 
        error: "Valid ID is required",
        code: "INVALID_ID" 
      }, { status: 400 });
    }

    const body = await request.json();
    const { jerseyId, uid, tagType, attachedAt, status, lastCounter, lastScannedAt } = body;

    // Check if record exists
    const existing = await db.select()
      .from(nfcTags)
      .where(eq(nfcTags.id, parseInt(id)))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json({ 
        error: 'NFC tag not found',
        code: "NOT_FOUND" 
      }, { status: 404 });
    }

    // Validate tagType if provided
    if (tagType && tagType !== 'NTAG213' && tagType !== 'NTAG424DNA') {
      return NextResponse.json({ 
        error: "tagType must be either NTAG213 or NTAG424DNA",
        code: "INVALID_TAG_TYPE" 
      }, { status: 400 });
    }

    // Check uid uniqueness if being updated
    if (uid) {
      const sanitizedUid = uid.toString().trim().toUpperCase();
      const existingUid = await db.select()
        .from(nfcTags)
        .where(and(
          eq(nfcTags.uid, sanitizedUid),
          eq(nfcTags.id, parseInt(id))
        ))
        .limit(1);

      // If found and it's not the current record
      if (existingUid.length === 0) {
        const duplicateUid = await db.select()
          .from(nfcTags)
          .where(eq(nfcTags.uid, sanitizedUid))
          .limit(1);

        if (duplicateUid.length > 0) {
          return NextResponse.json({ 
            error: "NFC tag with this UID already exists",
            code: "DUPLICATE_UID" 
          }, { status: 400 });
        }
      }
    }

    // Check jerseyId uniqueness if being updated
    if (jerseyId) {
      const existingJerseyId = await db.select()
        .from(nfcTags)
        .where(and(
          eq(nfcTags.jerseyId, parseInt(jerseyId)),
          eq(nfcTags.id, parseInt(id))
        ))
        .limit(1);

      // If found and it's not the current record
      if (existingJerseyId.length === 0) {
        const duplicateJerseyId = await db.select()
          .from(nfcTags)
          .where(eq(nfcTags.jerseyId, parseInt(jerseyId)))
          .limit(1);

        if (duplicateJerseyId.length > 0) {
          return NextResponse.json({ 
            error: "NFC tag for this jersey already exists",
            code: "DUPLICATE_JERSEY_ID" 
          }, { status: 400 });
        }
      }

      // Check if jerseyId exists
      const existingJersey = await db.select()
        .from(jerseys)
        .where(eq(jerseys.id, parseInt(jerseyId)))
        .limit(1);

      if (existingJersey.length === 0) {
        return NextResponse.json({ 
          error: "Jersey with provided jerseyId does not exist",
          code: "JERSEY_NOT_FOUND" 
        }, { status: 400 });
      }
    }

    // Prepare update data
    const updateData: any = {
      updatedAt: new Date().toISOString(),
    };

    if (jerseyId !== undefined) {
      updateData.jerseyId = parseInt(jerseyId);
    }

    if (uid !== undefined) {
      updateData.uid = uid.toString().trim().toUpperCase();
    }

    if (tagType !== undefined) {
      updateData.tagType = tagType.trim();
    }

    if (attachedAt !== undefined) {
      updateData.attachedAt = attachedAt.trim();
    }

    if (status !== undefined) {
      updateData.status = status.trim();
    }

    if (lastCounter !== undefined) {
      updateData.lastCounter = lastCounter === null ? null : parseInt(lastCounter);
    }

    if (lastScannedAt !== undefined) {
      updateData.lastScannedAt = lastScannedAt === null ? null : lastScannedAt.trim();
    }

    const updated = await db.update(nfcTags)
      .set(updateData)
      .where(eq(nfcTags.id, parseInt(id)))
      .returning();

    return NextResponse.json(updated[0], { status: 200 });
  } catch (error) {
    console.error('PUT error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const currentUser = await getCurrentUser(request);
    if (!currentUser || (currentUser.role !== 'inspector' && currentUser.role !== 'superadmin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json({ 
        error: "Valid ID is required",
        code: "INVALID_ID" 
      }, { status: 400 });
    }

    // Check if record exists
    const existing = await db.select()
      .from(nfcTags)
      .where(eq(nfcTags.id, parseInt(id)))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json({ 
        error: 'NFC tag not found',
        code: "NOT_FOUND" 
      }, { status: 404 });
    }

    const deleted = await db.delete(nfcTags)
      .where(eq(nfcTags.id, parseInt(id)))
      .returning();

    return NextResponse.json({
      message: 'NFC tag deleted successfully',
      data: deleted[0]
    }, { status: 200 });
  } catch (error) {
    console.error('DELETE error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}