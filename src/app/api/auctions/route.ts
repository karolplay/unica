import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { auctions, jerseys, bids } from '@/db/schema';
import { eq, and, desc, asc } from 'drizzle-orm';

// Helper function to validate price format
function validatePriceFormat(price: string): boolean {
  const priceRegex = /^\d+\.\d{2}$/;
  return priceRegex.test(price);
}

// Helper function to validate all prices
function validatePrices(prices: { startingPrice: string; reservePrice?: string | null; buyNowPrice?: string | null }): { valid: boolean; error?: string } {
  if (!validatePriceFormat(prices.startingPrice)) {
    return { valid: false, error: 'Starting price must be in format "500.00"' };
  }

  if (prices.reservePrice && !validatePriceFormat(prices.reservePrice)) {
    return { valid: false, error: 'Reserve price must be in format "500.00"' };
  }

  if (prices.buyNowPrice && !validatePriceFormat(prices.buyNowPrice)) {
    return { valid: false, error: 'Buy now price must be in format "500.00"' };
  }

  return { valid: true };
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');

    // Single record fetch with full relations
    if (id) {
      if (!id || isNaN(parseInt(id))) {
        return NextResponse.json({ 
          error: "Valid ID is required",
          code: "INVALID_ID" 
        }, { status: 400 });
      }

      const auction = await db.query.auctions.findFirst({
        where: eq(auctions.id, parseInt(id)),
        with: {
          jersey: {
            with: {
              industry: true,
              player: true,
              club: true,
              match: true,
              history: true,
              hashes: true,
              nfcTag: true
            }
          },
          bids: {
            orderBy: [desc(bids.bidTime)]
          }
        }
      });

      if (!auction) {
        return NextResponse.json({ 
          error: 'Auction not found',
          code: 'NOT_FOUND' 
        }, { status: 404 });
      }

      // Add bidCount and return
      return NextResponse.json({
        ...auction,
        bidCount: auction.bids?.length || 0
      });
    }

    // List with filters and pagination
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const status = searchParams.get('status');
    const sellerId = searchParams.get('sellerId');
    const jerseyId = searchParams.get('jerseyId');
    const industryId = searchParams.get('industryId');
    const sort = searchParams.get('sort') ?? 'endTime';
    const order = searchParams.get('order') ?? 'asc';

    // Build conditions array
    const conditions = [];
    if (status) {
      conditions.push(eq(auctions.status, status));
    }
    if (sellerId) {
      conditions.push(eq(auctions.sellerId, parseInt(sellerId)));
    }
    if (jerseyId) {
      conditions.push(eq(auctions.jerseyId, parseInt(jerseyId)));
    }

    console.log("Fetching auctions list with status:", status);
    const dbStartTime = Date.now();
    const results = await db.query.auctions.findMany({
      where: conditions.length > 0 ? and(...conditions) : undefined,
      limit,
      offset,
      orderBy: order === 'desc' 
        ? [desc(sort === 'endTime' ? auctions.endTime : auctions.createdAt)] 
        : [asc(sort === 'endTime' ? auctions.endTime : auctions.createdAt)],
      with: {
        jersey: {
          with: {
            industry: true,
            player: true,
            club: true,
            match: true
          }
        },
        bids: true
      }
    });
    console.log("DB auctions list query took:", Date.now() - dbStartTime, "ms");


    // Client-side filter for industryId if provided (since findMany with relations doesn't support easy filtering on nested fields without raw query or separate join)
    let filteredResults = results;
    if (industryId) {
      filteredResults = results.filter(a => a.jersey?.industryId === industryId);
    }

    const enrichedResults = filteredResults.map(auction => ({
      ...auction,
      bidCount: auction.bids?.length || 0,
      bids: undefined // Remove bids array if not needed by list view
    }));

    return NextResponse.json(enrichedResults, {
      headers: {
        'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=59',
      },
    });

  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { 
      jerseyId, 
      sellerId, 
      startingPrice, 
      reservePrice, 
      buyNowPrice, 
      startTime, 
      endTime,
      status 
    } = body;

    // Validate required fields
    if (!jerseyId) {
      return NextResponse.json({ 
        error: "Jersey ID is required",
        code: "MISSING_JERSEY_ID" 
      }, { status: 400 });
    }

    if (!sellerId) {
      return NextResponse.json({ 
        error: "Seller ID is required",
        code: "MISSING_SELLER_ID" 
      }, { status: 400 });
    }

    if (!startingPrice) {
      return NextResponse.json({ 
        error: "Starting price is required",
        code: "MISSING_STARTING_PRICE" 
      }, { status: 400 });
    }

    if (!startTime) {
      return NextResponse.json({ 
        error: "Start time is required",
        code: "MISSING_START_TIME" 
      }, { status: 400 });
    }

    if (!endTime) {
      return NextResponse.json({ 
        error: "End time is required",
        code: "MISSING_END_TIME" 
      }, { status: 400 });
    }

    // Validate IDs are integers
    if (isNaN(parseInt(jerseyId))) {
      return NextResponse.json({ 
        error: "Valid jersey ID is required",
        code: "INVALID_JERSEY_ID" 
      }, { status: 400 });
    }

    if (isNaN(parseInt(sellerId))) {
      return NextResponse.json({ 
        error: "Valid seller ID is required",
        code: "INVALID_SELLER_ID" 
      }, { status: 400 });
    }

    // Validate price formats
    const priceValidation = validatePrices({ 
      startingPrice: startingPrice.trim(), 
      reservePrice: reservePrice?.trim(), 
      buyNowPrice: buyNowPrice?.trim() 
    });

    if (!priceValidation.valid) {
      return NextResponse.json({ 
        error: priceValidation.error,
        code: "INVALID_PRICE_FORMAT" 
      }, { status: 400 });
    }

    // Validate dates
    const startDate = new Date(startTime);
    const endDate = new Date(endTime);

    if (isNaN(startDate.getTime())) {
      return NextResponse.json({ 
        error: "Invalid start time format",
        code: "INVALID_START_TIME" 
      }, { status: 400 });
    }

    if (isNaN(endDate.getTime())) {
      return NextResponse.json({ 
        error: "Invalid end time format",
        code: "INVALID_END_TIME" 
      }, { status: 400 });
    }

    if (startDate >= endDate) {
      return NextResponse.json({ 
        error: "Start time must be before end time",
        code: "INVALID_TIME_RANGE" 
      }, { status: 400 });
    }

    // Check if jersey already has an auction
    const existingAuction = await db.select()
      .from(auctions)
      .where(eq(auctions.jerseyId, parseInt(jerseyId)))
      .limit(1);

    if (existingAuction.length > 0) {
      return NextResponse.json({ 
        error: "This jersey already has an auction",
        code: "DUPLICATE_JERSEY_AUCTION" 
      }, { status: 400 });
    }

    // Verify jersey exists
    const jersey = await db.select()
      .from(jerseys)
      .where(eq(jerseys.id, parseInt(jerseyId)))
      .limit(1);

    if (jersey.length === 0) {
      return NextResponse.json({ 
        error: "Jersey not found",
        code: "JERSEY_NOT_FOUND" 
      }, { status: 400 });
    }

    // Create auction
    const now = new Date().toISOString();
    const newAuction = await db.insert(auctions)
      .values({
        jerseyId: parseInt(jerseyId),
        sellerId: parseInt(sellerId),
        startingPrice: startingPrice.trim(),
        currentPrice: startingPrice.trim(),
        reservePrice: reservePrice ? reservePrice.trim() : null,
        buyNowPrice: buyNowPrice ? buyNowPrice.trim() : null,
        startTime: startDate.toISOString(),
        endTime: endDate.toISOString(),
        status: status?.trim() || 'active',
        winnerId: null,
        createdAt: now,
        updatedAt: now
      })
      .returning();

    return NextResponse.json(newAuction[0], { status: 201 });

  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json({ 
        error: "Valid ID is required",
        code: "INVALID_ID" 
      }, { status: 400 });
    }

    const body = await request.json();

    // Check if auction exists
    const existingAuction = await db.select()
      .from(auctions)
      .where(eq(auctions.id, parseInt(id)))
      .limit(1);

    if (existingAuction.length === 0) {
      return NextResponse.json({ 
        error: 'Auction not found',
        code: 'NOT_FOUND' 
      }, { status: 404 });
    }

    // Build update object
    const updates: Record<string, any> = {};

    // Validate and add fields if present
    if (body.currentPrice !== undefined) {
      if (!validatePriceFormat(body.currentPrice.trim())) {
        return NextResponse.json({ 
          error: "Current price must be in format '500.00'",
          code: "INVALID_PRICE_FORMAT" 
        }, { status: 400 });
      }
      updates.currentPrice = body.currentPrice.trim();
    }

    if (body.reservePrice !== undefined) {
      if (body.reservePrice && !validatePriceFormat(body.reservePrice.trim())) {
        return NextResponse.json({ 
          error: "Reserve price must be in format '500.00'",
          code: "INVALID_PRICE_FORMAT" 
        }, { status: 400 });
      }
      updates.reservePrice = body.reservePrice ? body.reservePrice.trim() : null;
    }

    if (body.buyNowPrice !== undefined) {
      if (body.buyNowPrice && !validatePriceFormat(body.buyNowPrice.trim())) {
        return NextResponse.json({ 
          error: "Buy now price must be in format '500.00'",
          code: "INVALID_PRICE_FORMAT" 
        }, { status: 400 });
      }
      updates.buyNowPrice = body.buyNowPrice ? body.buyNowPrice.trim() : null;
    }

    if (body.startTime !== undefined) {
      const startDate = new Date(body.startTime);
      if (isNaN(startDate.getTime())) {
        return NextResponse.json({ 
          error: "Invalid start time format",
          code: "INVALID_START_TIME" 
        }, { status: 400 });
      }
      updates.startTime = startDate.toISOString();
    }

    if (body.endTime !== undefined) {
      const endDate = new Date(body.endTime);
      if (isNaN(endDate.getTime())) {
        return NextResponse.json({ 
          error: "Invalid end time format",
          code: "INVALID_END_TIME" 
        }, { status: 400 });
      }
      updates.endTime = endDate.toISOString();
    }

    // Validate time range if both times are being updated
    if (updates.startTime && updates.endTime) {
      if (new Date(updates.startTime) >= new Date(updates.endTime)) {
        return NextResponse.json({ 
          error: "Start time must be before end time",
          code: "INVALID_TIME_RANGE" 
        }, { status: 400 });
      }
    }

    if (body.status !== undefined) {
      updates.status = body.status.trim();
    }

    if (body.winnerId !== undefined) {
      if (body.winnerId && isNaN(parseInt(body.winnerId))) {
        return NextResponse.json({ 
          error: "Valid winner ID is required",
          code: "INVALID_WINNER_ID" 
        }, { status: 400 });
      }
      updates.winnerId = body.winnerId ? parseInt(body.winnerId) : null;
    }

    // Always update updatedAt
    updates.updatedAt = new Date().toISOString();

    const updated = await db.update(auctions)
      .set(updates)
      .where(eq(auctions.id, parseInt(id)))
      .returning();

    return NextResponse.json(updated[0]);

  } catch (error) {
    console.error('PUT error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json({ 
        error: "Valid ID is required",
        code: "INVALID_ID" 
      }, { status: 400 });
    }

    // Check if auction exists
    const existingAuction = await db.select()
      .from(auctions)
      .where(eq(auctions.id, parseInt(id)))
      .limit(1);

    if (existingAuction.length === 0) {
      return NextResponse.json({ 
        error: 'Auction not found',
        code: 'NOT_FOUND' 
      }, { status: 404 });
    }

    const deleted = await db.delete(auctions)
      .where(eq(auctions.id, parseInt(id)))
      .returning();

    return NextResponse.json({ 
      message: 'Auction deleted successfully',
      auction: deleted[0]
    });

  } catch (error) {
    console.error('DELETE error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}
