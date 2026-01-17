import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { nfcTags } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { error: 'Valid ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    const nfcTag = await db
      .select()
      .from(nfcTags)
      .where(eq(nfcTags.id, parseInt(id)))
      .limit(1);

    if (nfcTag.length === 0) {
      return NextResponse.json(
        { error: 'NFC tag not found', code: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    return NextResponse.json(nfcTag[0], { status: 200 });
  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { error: 'Valid ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    const body = await request.json();
    const {
      jerseyId,
      uid,
      tagType,
      attachedAt,
      status,
      lastCounter,
      lastScannedAt,
    } = body;

    // Check if NFC tag exists
    const existingTag = await db
      .select()
      .from(nfcTags)
      .where(eq(nfcTags.id, parseInt(id)))
      .limit(1);

    if (existingTag.length === 0) {
      return NextResponse.json(
        { error: 'NFC tag not found', code: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    // Validate uniqueness if uid is being updated
    if (uid && uid !== existingTag[0].uid) {
      const uidExists = await db
        .select()
        .from(nfcTags)
        .where(eq(nfcTags.uid, uid))
        .limit(1);

      if (uidExists.length > 0) {
        return NextResponse.json(
          { error: 'UID already exists', code: 'UID_EXISTS' },
          { status: 400 }
        );
      }
    }

    // Validate uniqueness if jerseyId is being updated
    if (jerseyId && jerseyId !== existingTag[0].jerseyId) {
      const jerseyExists = await db
        .select()
        .from(nfcTags)
        .where(eq(nfcTags.jerseyId, jerseyId))
        .limit(1);

      if (jerseyExists.length > 0) {
        return NextResponse.json(
          { error: 'Jersey already has an NFC tag attached', code: 'JERSEY_TAG_EXISTS' },
          { status: 400 }
        );
      }
    }

    // Build update object with only provided fields
    const updateData: Record<string, any> = {
      updatedAt: new Date().toISOString(),
    };

    if (jerseyId !== undefined) updateData.jerseyId = jerseyId;
    if (uid !== undefined) updateData.uid = uid;
    if (tagType !== undefined) updateData.tagType = tagType;
    if (attachedAt !== undefined) updateData.attachedAt = attachedAt;
    if (status !== undefined) updateData.status = status;
    if (lastCounter !== undefined) updateData.lastCounter = lastCounter;
    if (lastScannedAt !== undefined) updateData.lastScannedAt = lastScannedAt;

    const updated = await db
      .update(nfcTags)
      .set(updateData)
      .where(eq(nfcTags.id, parseInt(id)))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json(
        { error: 'Failed to update NFC tag', code: 'UPDATE_FAILED' },
        { status: 500 }
      );
    }

    return NextResponse.json(updated[0], { status: 200 });
  } catch (error) {
    console.error('PUT error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { error: 'Valid ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    // Check if NFC tag exists
    const existingTag = await db
      .select()
      .from(nfcTags)
      .where(eq(nfcTags.id, parseInt(id)))
      .limit(1);

    if (existingTag.length === 0) {
      return NextResponse.json(
        { error: 'NFC tag not found', code: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    const deleted = await db
      .delete(nfcTags)
      .where(eq(nfcTags.id, parseInt(id)))
      .returning();

    if (deleted.length === 0) {
      return NextResponse.json(
        { error: 'Failed to delete NFC tag', code: 'DELETE_FAILED' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: 'NFC tag deleted successfully',
        data: deleted[0],
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('DELETE error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}