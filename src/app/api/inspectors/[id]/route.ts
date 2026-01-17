import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { inspectors } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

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

    const inspector = await db
      .select()
      .from(inspectors)
      .where(eq(inspectors.id, parseInt(id)))
      .limit(1);

    if (inspector.length === 0) {
      return NextResponse.json(
        { error: 'Inspector not found', code: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    return NextResponse.json(inspector[0], { status: 200 });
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
    const { userId, federationId, certificationNumber, status } = body;

    // Check if inspector exists
    const existingInspector = await db
      .select()
      .from(inspectors)
      .where(eq(inspectors.id, parseInt(id)))
      .limit(1);

    if (existingInspector.length === 0) {
      return NextResponse.json(
        { error: 'Inspector not found', code: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    // If certificationNumber is being updated, check for uniqueness
    if (certificationNumber && certificationNumber !== existingInspector[0].certificationNumber) {
      const duplicateCert = await db
        .select()
        .from(inspectors)
        .where(
          and(
            eq(inspectors.certificationNumber, certificationNumber),
            eq(inspectors.id, parseInt(id))
          )
        )
        .limit(1);

      // Check for other records with same certification number
      const allWithCert = await db
        .select()
        .from(inspectors)
        .where(eq(inspectors.certificationNumber, certificationNumber))
        .limit(1);

      if (allWithCert.length > 0 && allWithCert[0].id !== parseInt(id)) {
        return NextResponse.json(
          { 
            error: 'Certification number already exists', 
            code: 'DUPLICATE_CERTIFICATION_NUMBER' 
          },
          { status: 400 }
        );
      }
    }

    // Build update object with only provided fields
    const updates: Record<string, any> = {
      updatedAt: new Date().toISOString()
    };

    if (userId !== undefined) updates.userId = userId;
    if (federationId !== undefined) updates.federationId = federationId;
    if (certificationNumber !== undefined) updates.certificationNumber = certificationNumber;
    if (status !== undefined) updates.status = status;

    const updatedInspector = await db
      .update(inspectors)
      .set(updates)
      .where(eq(inspectors.id, parseInt(id)))
      .returning();

    if (updatedInspector.length === 0) {
      return NextResponse.json(
        { error: 'Inspector not found', code: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    return NextResponse.json(updatedInspector[0], { status: 200 });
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

    // Check if inspector exists before deletion
    const existingInspector = await db
      .select()
      .from(inspectors)
      .where(eq(inspectors.id, parseInt(id)))
      .limit(1);

    if (existingInspector.length === 0) {
      return NextResponse.json(
        { error: 'Inspector not found', code: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    const deletedInspector = await db
      .delete(inspectors)
      .where(eq(inspectors.id, parseInt(id)))
      .returning();

    if (deletedInspector.length === 0) {
      return NextResponse.json(
        { error: 'Inspector not found', code: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { 
        success: true, 
        message: 'Inspector deleted successfully',
        data: deletedInspector[0]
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