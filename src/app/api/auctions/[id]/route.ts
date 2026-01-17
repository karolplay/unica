import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { auctions } from '@/db/schema';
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

    const auction = await db
      .select()
      .from(auctions)
      .where(eq(auctions.id, parseInt(id)))
      .limit(1);

    if (auction.length === 0) {
      return NextResponse.json(
        { error: 'Auction not found', code: 'AUCTION_NOT_FOUND' },
        { status: 404 }
      );
    }

    return NextResponse.json(auction[0], { status: 200 });
  } catch (error) {
    console.error('GET auction error:', error);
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
      currentPrice,
      reservePrice,
      buyNowPrice,
      endTime,
      status,
      winnerId,
      // Immutable fields that should be rejected if provided
      jerseyId,
      sellerId,
      startingPrice,
      startTime,
    } = body;

    // Reject immutable field updates
    if (
      jerseyId !== undefined ||
      sellerId !== undefined ||
      startingPrice !== undefined ||
      startTime !== undefined
    ) {
      return NextResponse.json(
        {
          error:
            'Cannot update immutable fields: jerseyId, sellerId, startingPrice, startTime',
          code: 'IMMUTABLE_FIELD_UPDATE',
        },
        { status: 400 }
      );
    }

    // Check if auction exists
    const existingAuction = await db
      .select()
      .from(auctions)
      .where(eq(auctions.id, parseInt(id)))
      .limit(1);

    if (existingAuction.length === 0) {
      return NextResponse.json(
        { error: 'Auction not found', code: 'AUCTION_NOT_FOUND' },
        { status: 404 }
      );
    }

    const currentAuction = existingAuction[0];

    // Build update object with only allowed fields
    const updates: Record<string, any> = {
      updatedAt: new Date().toISOString(),
    };

    // Validate and add price fields
    if (currentPrice !== undefined) {
      if (!currentPrice || currentPrice.trim() === '') {
        return NextResponse.json(
          { error: 'Current price must be a valid value', code: 'INVALID_CURRENT_PRICE' },
          { status: 400 }
        );
      }
      updates.currentPrice = currentPrice.trim();
    }

    if (reservePrice !== undefined) {
      if (reservePrice !== null && reservePrice.trim() === '') {
        return NextResponse.json(
          { error: 'Reserve price must be a valid value or null', code: 'INVALID_RESERVE_PRICE' },
          { status: 400 }
        );
      }
      updates.reservePrice = reservePrice === null ? null : reservePrice.trim();
    }

    if (buyNowPrice !== undefined) {
      if (buyNowPrice !== null && buyNowPrice.trim() === '') {
        return NextResponse.json(
          { error: 'Buy now price must be a valid value or null', code: 'INVALID_BUY_NOW_PRICE' },
          { status: 400 }
        );
      }
      updates.buyNowPrice = buyNowPrice === null ? null : buyNowPrice.trim();
    }

    // Validate and add endTime
    if (endTime !== undefined) {
      if (!endTime || endTime.trim() === '') {
        return NextResponse.json(
          { error: 'End time must be a valid ISO timestamp', code: 'INVALID_END_TIME' },
          { status: 400 }
        );
      }

      const endDate = new Date(endTime);
      const startDate = new Date(currentAuction.startTime);

      if (isNaN(endDate.getTime())) {
        return NextResponse.json(
          { error: 'End time must be a valid ISO timestamp', code: 'INVALID_END_TIME' },
          { status: 400 }
        );
      }

      if (endDate <= startDate) {
        return NextResponse.json(
          { error: 'End time must be after start time', code: 'INVALID_TIME_RANGE' },
          { status: 400 }
        );
      }

      updates.endTime = endTime.trim();
    }

    // Validate and add status
    if (status !== undefined) {
      if (!status || status.trim() === '') {
        return NextResponse.json(
          { error: 'Status cannot be empty', code: 'INVALID_STATUS' },
          { status: 400 }
        );
      }
      const validStatuses = ['active', 'completed', 'cancelled', 'pending'];
      if (!validStatuses.includes(status.toLowerCase())) {
        return NextResponse.json(
          {
            error: `Status must be one of: ${validStatuses.join(', ')}`,
            code: 'INVALID_STATUS',
          },
          { status: 400 }
        );
      }
      updates.status = status.trim().toLowerCase();
    }

    // Add winnerId
    if (winnerId !== undefined) {
      if (winnerId !== null && (isNaN(parseInt(winnerId.toString())) || parseInt(winnerId.toString()) <= 0)) {
        return NextResponse.json(
          { error: 'Winner ID must be a valid integer or null', code: 'INVALID_WINNER_ID' },
          { status: 400 }
        );
      }
      updates.winnerId = winnerId === null ? null : parseInt(winnerId.toString());
    }

    // Check if there are any updates to perform
    if (Object.keys(updates).length === 1) {
      // Only updatedAt
      return NextResponse.json(
        { error: 'No valid fields provided for update', code: 'NO_UPDATE_FIELDS' },
        { status: 400 }
      );
    }

    // Perform update
    const updated = await db
      .update(auctions)
      .set(updates)
      .where(eq(auctions.id, parseInt(id)))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json(
        { error: 'Failed to update auction', code: 'UPDATE_FAILED' },
        { status: 500 }
      );
    }

    return NextResponse.json(updated[0], { status: 200 });
  } catch (error) {
    console.error('PUT auction error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}