import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { transactions, auctions, users } from '@/db/schema';
import { eq, and, desc } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    // Single record fetch
    if (id) {
      if (!id || isNaN(parseInt(id))) {
        return NextResponse.json(
          { error: 'Valid ID is required', code: 'INVALID_ID' },
          { status: 400 }
        );
      }

      const transaction = await db
        .select()
        .from(transactions)
        .where(eq(transactions.id, parseInt(id)))
        .limit(1);

      if (transaction.length === 0) {
        return NextResponse.json(
          { error: 'Transaction not found' },
          { status: 404 }
        );
      }

      return NextResponse.json(transaction[0]);
    }

    // List with pagination and filters
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const auctionId = searchParams.get('auctionId');
    const buyerId = searchParams.get('buyerId');
    const sellerId = searchParams.get('sellerId');
    const paymentStatus = searchParams.get('paymentStatus');

    let query = db.select().from(transactions);

    // Build filter conditions
    const conditions = [];
    if (auctionId) {
      conditions.push(eq(transactions.auctionId, parseInt(auctionId)));
    }
    if (buyerId) {
      conditions.push(eq(transactions.buyerId, parseInt(buyerId)));
    }
    if (sellerId) {
      conditions.push(eq(transactions.sellerId, parseInt(sellerId)));
    }
    if (paymentStatus) {
      conditions.push(eq(transactions.paymentStatus, paymentStatus));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    const results = await query
      .orderBy(desc(transactions.transactionDate))
      .limit(limit)
      .offset(offset);

    return NextResponse.json(results);
  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      auctionId,
      buyerId,
      sellerId,
      amount,
      paymentMethod,
      paymentStatus,
      transactionDate,
    } = body;

    // Validate required fields
    if (!auctionId) {
      return NextResponse.json(
        { error: 'Auction ID is required', code: 'MISSING_AUCTION_ID' },
        { status: 400 }
      );
    }

    if (!buyerId) {
      return NextResponse.json(
        { error: 'Buyer ID is required', code: 'MISSING_BUYER_ID' },
        { status: 400 }
      );
    }

    if (!sellerId) {
      return NextResponse.json(
        { error: 'Seller ID is required', code: 'MISSING_SELLER_ID' },
        { status: 400 }
      );
    }

    if (!amount) {
      return NextResponse.json(
        { error: 'Amount is required', code: 'MISSING_AMOUNT' },
        { status: 400 }
      );
    }

    if (!transactionDate) {
      return NextResponse.json(
        { error: 'Transaction date is required', code: 'MISSING_TRANSACTION_DATE' },
        { status: 400 }
      );
    }

    // Validate amount format (numeric with up to 2 decimals)
    const amountRegex = /^\d+(\.\d{1,2})?$/;
    if (!amountRegex.test(amount.toString())) {
      return NextResponse.json(
        {
          error: 'Amount must be a valid number with up to 2 decimal places',
          code: 'INVALID_AMOUNT_FORMAT',
        },
        { status: 400 }
      );
    }

    // Validate buyerId != sellerId
    if (parseInt(buyerId) === parseInt(sellerId)) {
      return NextResponse.json(
        {
          error: 'Buyer and seller cannot be the same user',
          code: 'SAME_BUYER_SELLER',
        },
        { status: 400 }
      );
    }

    // Check if auction exists
    const auction = await db
      .select()
      .from(auctions)
      .where(eq(auctions.id, parseInt(auctionId)))
      .limit(1);

    if (auction.length === 0) {
      return NextResponse.json(
        { error: 'Auction not found', code: 'AUCTION_NOT_FOUND' },
        { status: 400 }
      );
    }

    // Check if buyer exists
    const buyer = await db
      .select()
      .from(users)
      .where(eq(users.id, parseInt(buyerId)))
      .limit(1);

    if (buyer.length === 0) {
      return NextResponse.json(
        { error: 'Buyer not found', code: 'BUYER_NOT_FOUND' },
        { status: 400 }
      );
    }

    // Check if seller exists
    const seller = await db
      .select()
      .from(users)
      .where(eq(users.id, parseInt(sellerId)))
      .limit(1);

    if (seller.length === 0) {
      return NextResponse.json(
        { error: 'Seller not found', code: 'SELLER_NOT_FOUND' },
        { status: 400 }
      );
    }

    // Prepare insert data
    const now = new Date().toISOString();
    const insertData = {
      auctionId: parseInt(auctionId),
      buyerId: parseInt(buyerId),
      sellerId: parseInt(sellerId),
      amount: amount.toString(),
      paymentMethod: paymentMethod?.trim() || null,
      paymentStatus: paymentStatus?.trim() || 'pending',
      transactionDate: transactionDate,
      createdAt: now,
      updatedAt: now,
    };

    const newTransaction = await db
      .insert(transactions)
      .values(insertData)
      .returning();

    return NextResponse.json(newTransaction[0], { status: 201 });
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}