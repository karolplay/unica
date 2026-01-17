import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { jerseys } from '@/db/schema';
import { eq, and, ne } from 'drizzle-orm';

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

    const jersey = await db
      .select()
      .from(jerseys)
      .where(eq(jerseys.id, parseInt(id)))
      .limit(1);

    if (jersey.length === 0) {
      return NextResponse.json(
        { error: 'Jersey not found', code: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    return NextResponse.json(jersey[0], { status: 200 });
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
      clubId,
      playerId,
      matchId,
      ivi,
      jerseyNumber,
      jerseyType,
      size,
      status,
      imageUrl,
      mediaImages,
      mediaVideos,
    } = body;

    // Check if jersey exists
    const existingJersey = await db
      .select()
      .from(jerseys)
      .where(eq(jerseys.id, parseInt(id)))
      .limit(1);

    if (existingJersey.length === 0) {
      return NextResponse.json(
        { error: 'Jersey not found', code: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    // Validate IVI uniqueness if updating
    if (ivi) {
      const iviCheck = await db
        .select()
        .from(jerseys)
        .where(and(eq(jerseys.ivi, ivi), ne(jerseys.id, parseInt(id))))
        .limit(1);

      if (iviCheck.length > 0) {
        return NextResponse.json(
          { error: 'IVI must be unique', code: 'DUPLICATE_IVI' },
          { status: 400 }
        );
      }
    }

    // Validate mediaImages if provided
    if (mediaImages !== undefined && mediaImages !== null) {
      if (!Array.isArray(mediaImages)) {
        return NextResponse.json({ 
          error: "mediaImages must be an array",
          code: "INVALID_MEDIA_IMAGES" 
        }, { status: 400 });
      }
    }

    // Validate mediaVideos if provided
    if (mediaVideos !== undefined && mediaVideos !== null) {
      if (!Array.isArray(mediaVideos)) {
        return NextResponse.json({ 
          error: "mediaVideos must be an array",
          code: "INVALID_MEDIA_VIDEOS" 
        }, { status: 400 });
      }
    }

    // Build update object with only provided fields
    const updateData: Record<string, any> = {
      updatedAt: new Date().toISOString(),
    };

    if (clubId !== undefined) updateData.clubId = clubId;
    if (playerId !== undefined) updateData.playerId = playerId;
    if (matchId !== undefined) updateData.matchId = matchId;
    if (ivi !== undefined) updateData.ivi = ivi;
    if (jerseyNumber !== undefined) updateData.jerseyNumber = jerseyNumber;
    if (jerseyType !== undefined) updateData.jerseyType = jerseyType;
    if (size !== undefined) updateData.size = size;
    if (status !== undefined) updateData.status = status;
    if (imageUrl !== undefined) updateData.imageUrl = imageUrl;
    if (mediaImages !== undefined) updateData.mediaImages = JSON.stringify(mediaImages);
    if (mediaVideos !== undefined) updateData.mediaVideos = JSON.stringify(mediaVideos);

    const updatedJersey = await db
      .update(jerseys)
      .set(updateData)
      .where(eq(jerseys.id, parseInt(id)))
      .returning();

    if (updatedJersey.length === 0) {
      return NextResponse.json(
        { error: 'Failed to update jersey', code: 'UPDATE_FAILED' },
        { status: 500 }
      );
    }

    return NextResponse.json(updatedJersey[0], { status: 200 });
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

    // Check if jersey exists
    const existingJersey = await db
      .select()
      .from(jerseys)
      .where(eq(jerseys.id, parseInt(id)))
      .limit(1);

    if (existingJersey.length === 0) {
      return NextResponse.json(
        { error: 'Jersey not found', code: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    const deletedJersey = await db
      .delete(jerseys)
      .where(eq(jerseys.id, parseInt(id)))
      .returning();

    if (deletedJersey.length === 0) {
      return NextResponse.json(
        { error: 'Failed to delete jersey', code: 'DELETE_FAILED' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Jersey deleted successfully',
        data: deletedJersey[0],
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