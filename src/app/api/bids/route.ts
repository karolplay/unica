import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { bids, auctions } from '@/db/schema';
import { eq, and, desc } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const currentUser = await getCurrentUser(request);
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const searchParams = request.nextUrl.searchParams;
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const auctionId = searchParams.get('auctionId');
    const bidderId = searchParams.get('bidderId');
    const status = searchParams.get('status');

    let query = db.select().from(bids);

    // Build filters
    const filters = [];
    
    if (auctionId) {
      const parsedAuctionId = parseInt(auctionId);
      if (isNaN(parsedAuctionId)) {
        return NextResponse.json({ 
          error: 'Invalid auctionId',
          code: 'INVALID_AUCTION_ID' 
        }, { status: 400 });
      }
      filters.push(eq(bids.auctionId, parsedAuctionId));
    }

    if (bidderId) {
      const parsedBidderId = parseInt(bidderId);
      if (isNaN(parsedBidderId)) {
        return NextResponse.json({ 
          error: 'Invalid bidderId',
          code: 'INVALID_BIDDER_ID' 
        }, { status: 400 });
      }
      filters.push(eq(bids.bidderId, parsedBidderId));
    }

    if (status) {
      const validStatuses = ['active', 'outbid', 'winning'];
      if (!validStatuses.includes(status)) {
        return NextResponse.json({ 
          error: 'Invalid status. Must be one of: active, outbid, winning',
          code: 'INVALID_STATUS' 
        }, { status: 400 });
      }
      filters.push(eq(bids.status, status));
    }

    // Apply filters if any
    if (filters.length > 0) {
      query = query.where(and(...filters));
    }

    // Sort by bidTime descending (newest first) and apply pagination
    const results = await query
      .orderBy(desc(bids.bidTime))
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
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { auctionId, bidAmount, bidTime } = body;
    const bidderId = parseInt(currentUser.id);

    // Validate required fields
    if (!auctionId) {
      return NextResponse.json({ 
        error: 'auctionId is required',
        code: 'MISSING_AUCTION_ID' 
      }, { status: 400 });
    }

    // bidderId is now derived from session
    if (!bidderId || isNaN(bidderId)) {
      return NextResponse.json({ 
        error: 'Invalid user session',
        code: 'INVALID_SESSION' 
      }, { status: 400 });
    }

    if (!bidAmount) {
      return NextResponse.json({ 
        error: 'bidAmount is required',
        code: 'MISSING_BID_AMOUNT' 
      }, { status: 400 });
    }

    if (!bidTime) {
      return NextResponse.json({ 
        error: 'bidTime is required',
        code: 'MISSING_BID_TIME' 
      }, { status: 400 });
    }

    // Validate bidAmount format (numeric with 2 decimals)
    const bidAmountStr = bidAmount.toString().trim();
    const bidAmountRegex = /^\d+\.\d{2}$/;
    if (!bidAmountRegex.test(bidAmountStr)) {
      return NextResponse.json({ 
        error: 'bidAmount must be in format "000.00" with exactly 2 decimal places',
        code: 'INVALID_BID_AMOUNT_FORMAT' 
      }, { status: 400 });
    }

    const bidAmountValue = parseFloat(bidAmountStr);
    if (isNaN(bidAmountValue) || bidAmountValue <= 0) {
      return NextResponse.json({ 
        error: 'bidAmount must be a positive number',
        code: 'INVALID_BID_AMOUNT' 
      }, { status: 400 });
    }

    // Check if auction exists and is active
    const auction = await db.select()
      .from(auctions)
      .where(eq(auctions.id, parseInt(auctionId.toString())))
      .limit(1);

    if (auction.length === 0) {
      return NextResponse.json({ 
        error: 'Auction not found',
        code: 'AUCTION_NOT_FOUND' 
      }, { status: 400 });
    }

    if (auction[0].status !== 'active') {
      return NextResponse.json({ 
        error: 'Auction is not active',
        code: 'AUCTION_NOT_ACTIVE' 
      }, { status: 400 });
    }

    // Validate bidAmount > current highest bid (currentPrice)
    const currentPrice = parseFloat(auction[0].currentPrice);
    if (bidAmountValue <= currentPrice) {
      return NextResponse.json({ 
        error: `Bid amount must be greater than current price of ${auction[0].currentPrice}`,
        code: 'BID_TOO_LOW' 
      }, { status: 400 });
    }

    // Mark all previous bids for this auction as 'outbid'
    await db.update(bids)
      .set({ status: 'outbid' })
      .where(eq(bids.auctionId, parseInt(auctionId.toString())));

    // Update auction currentPrice to this bidAmount
    await db.update(auctions)
      .set({ 
        currentPrice: bidAmountStr,
        updatedAt: new Date().toISOString()
      })
      .where(eq(auctions.id, parseInt(auctionId.toString())));

    // Create new bid with status 'winning'
    const newBid = await db.insert(bids)
      .values({
        auctionId: parseInt(auctionId.toString()),
        bidderId: parseInt(bidderId.toString()),
        bidAmount: bidAmountStr,
        bidTime: bidTime.toString().trim(),
        status: 'winning',
        createdAt: new Date().toISOString()
      })
      .returning();

    return NextResponse.json(newBid[0], { status: 201 });
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}