import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { ownershipLedger } from '@/db/schema';
import { eq, and, desc } from 'drizzle-orm';
import crypto from 'crypto';

const VALID_TRANSFER_TYPES = ['purchase', 'gift', 'transfer'] as const;
type TransferType = typeof VALID_TRANSFER_TYPES[number];

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    // Pagination parameters
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    
    // Filter parameters
    const jerseyId = searchParams.get('jerseyId');
    const newOwnerId = searchParams.get('newOwnerId');
    const previousOwnerId = searchParams.get('previousOwnerId');
    const transferType = searchParams.get('transferType');

    // Build query
    let query = db.select().from(ownershipLedger);
    
    // Apply filters
    const conditions = [];
    
    if (jerseyId) {
      const parsedJerseyId = parseInt(jerseyId);
      if (!isNaN(parsedJerseyId)) {
        conditions.push(eq(ownershipLedger.jerseyId, parsedJerseyId));
      }
    }
    
    if (newOwnerId) {
      const parsedNewOwnerId = parseInt(newOwnerId);
      if (!isNaN(parsedNewOwnerId)) {
        conditions.push(eq(ownershipLedger.newOwnerId, parsedNewOwnerId));
      }
    }
    
    if (previousOwnerId) {
      const parsedPreviousOwnerId = parseInt(previousOwnerId);
      if (!isNaN(parsedPreviousOwnerId)) {
        conditions.push(eq(ownershipLedger.previousOwnerId, parsedPreviousOwnerId));
      }
    }
    
    if (transferType) {
      conditions.push(eq(ownershipLedger.transferType, transferType));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    // Sort by transferDate descending (newest first)
    const results = await query
      .orderBy(desc(ownershipLedger.transferDate))
      .limit(limit)
      .offset(offset);

    return NextResponse.json(results, { status: 200 });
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
    
    // Extract and trim fields
    const {
      jerseyId,
      previousOwnerId,
      newOwnerId,
      transferType,
      transactionId,
      transferDate
    } = body;

    // Validate required fields
    if (!jerseyId) {
      return NextResponse.json(
        { error: 'jerseyId is required', code: 'MISSING_JERSEY_ID' },
        { status: 400 }
      );
    }

    if (!newOwnerId) {
      return NextResponse.json(
        { error: 'newOwnerId is required', code: 'MISSING_NEW_OWNER_ID' },
        { status: 400 }
      );
    }

    if (!transferType) {
      return NextResponse.json(
        { error: 'transferType is required', code: 'MISSING_TRANSFER_TYPE' },
        { status: 400 }
      );
    }

    if (!transferDate) {
      return NextResponse.json(
        { error: 'transferDate is required', code: 'MISSING_TRANSFER_DATE' },
        { status: 400 }
      );
    }

    // Validate transferType
    const trimmedTransferType = transferType.trim().toLowerCase();
    if (!VALID_TRANSFER_TYPES.includes(trimmedTransferType as TransferType)) {
      return NextResponse.json(
        { 
          error: `transferType must be one of: ${VALID_TRANSFER_TYPES.join(', ')}`, 
          code: 'INVALID_TRANSFER_TYPE' 
        },
        { status: 400 }
      );
    }

    // Validate purchase requires transactionId
    if (trimmedTransferType === 'purchase' && !transactionId) {
      return NextResponse.json(
        { 
          error: 'transactionId is required when transferType is purchase', 
          code: 'MISSING_TRANSACTION_ID' 
        },
        { status: 400 }
      );
    }

    // Validate previousOwnerId != newOwnerId
    if (previousOwnerId && previousOwnerId === newOwnerId) {
      return NextResponse.json(
        { 
          error: 'previousOwnerId and newOwnerId cannot be the same', 
          code: 'SAME_OWNER_TRANSFER' 
        },
        { status: 400 }
      );
    }

    // Validate IDs are valid integers
    const parsedJerseyId = parseInt(jerseyId);
    const parsedNewOwnerId = parseInt(newOwnerId);
    const parsedPreviousOwnerId = previousOwnerId ? parseInt(previousOwnerId) : null;
    const parsedTransactionId = transactionId ? parseInt(transactionId) : null;

    if (isNaN(parsedJerseyId)) {
      return NextResponse.json(
        { error: 'jerseyId must be a valid integer', code: 'INVALID_JERSEY_ID' },
        { status: 400 }
      );
    }

    if (isNaN(parsedNewOwnerId)) {
      return NextResponse.json(
        { error: 'newOwnerId must be a valid integer', code: 'INVALID_NEW_OWNER_ID' },
        { status: 400 }
      );
    }

    if (previousOwnerId && isNaN(parsedPreviousOwnerId!)) {
      return NextResponse.json(
        { error: 'previousOwnerId must be a valid integer', code: 'INVALID_PREVIOUS_OWNER_ID' },
        { status: 400 }
      );
    }

    if (transactionId && isNaN(parsedTransactionId!)) {
      return NextResponse.json(
        { error: 'transactionId must be a valid integer', code: 'INVALID_TRANSACTION_ID' },
        { status: 400 }
      );
    }

    // Generate auto fields
    const createdAt = new Date().toISOString();
    const trimmedTransferDate = transferDate.trim();

    // Generate verification hash
    const dataToHash = String(parsedJerseyId) + 
                      String(parsedPreviousOwnerId || 'null') + 
                      String(parsedNewOwnerId) + 
                      trimmedTransferType + 
                      trimmedTransferDate + 
                      createdAt;
    const verificationHash = crypto.createHash('sha256').update(dataToHash).digest('hex');

    // Prepare insert data
    const insertData: any = {
      jerseyId: parsedJerseyId,
      newOwnerId: parsedNewOwnerId,
      transferType: trimmedTransferType,
      transferDate: trimmedTransferDate,
      verificationHash,
      createdAt
    };

    if (parsedPreviousOwnerId !== null) {
      insertData.previousOwnerId = parsedPreviousOwnerId;
    }

    if (parsedTransactionId !== null) {
      insertData.transactionId = parsedTransactionId;
    }

    // Insert into database
    const newRecord = await db.insert(ownershipLedger)
      .values(insertData)
      .returning();

    return NextResponse.json(newRecord[0], { status: 201 });
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}