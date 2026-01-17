import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { federations } from '@/db/schema';
import { eq, and, or, ne } from 'drizzle-orm';

export async function GET(
  request: NextRequest,
  context: { params: { id: string } }
) {
  try {
    const id = context.params.id;

    // Validate ID is a valid integer
    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { 
          error: 'Valid ID is required',
          code: 'INVALID_ID'
        },
        { status: 400 }
      );
    }

    const federationId = parseInt(id);

    // Fetch single federation by ID
    const federation = await db
      .select()
      .from(federations)
      .where(eq(federations.id, federationId))
      .limit(1);

    if (federation.length === 0) {
      return NextResponse.json(
        { 
          error: 'Federation not found',
          code: 'NOT_FOUND'
        },
        { status: 404 }
      );
    }

    return NextResponse.json(federation[0], { status: 200 });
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
  context: { params: { id: string } }
) {
  try {
    const id = context.params.id;

    // Validate ID is a valid integer
    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { 
          error: 'Valid ID is required',
          code: 'INVALID_ID'
        },
        { status: 400 }
      );
    }

    const federationId = parseInt(id);

    // Check if federation exists
    const existingFederation = await db
      .select()
      .from(federations)
      .where(eq(federations.id, federationId))
      .limit(1);

    if (existingFederation.length === 0) {
      return NextResponse.json(
        { 
          error: 'Federation not found',
          code: 'NOT_FOUND'
        },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { name, country, email, status } = body;

    // Validate at least one field is provided for update
    if (!name && !country && !email && !status) {
      return NextResponse.json(
        { 
          error: 'At least one field must be provided for update',
          code: 'NO_UPDATE_FIELDS'
        },
        { status: 400 }
      );
    }

    // Validate email format if provided
    if (email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return NextResponse.json(
          { 
            error: 'Invalid email format',
            code: 'INVALID_EMAIL'
          },
          { status: 400 }
        );
      }
    }

    // Check unique constraints for name if updating
    if (name && name !== existingFederation[0].name) {
      const nameExists = await db
        .select()
        .from(federations)
        .where(
          and(
            eq(federations.name, name.trim()),
            ne(federations.id, federationId)
          )
        )
        .limit(1);

      if (nameExists.length > 0) {
        return NextResponse.json(
          { 
            error: 'Federation name already exists',
            code: 'DUPLICATE_NAME'
          },
          { status: 400 }
        );
      }
    }

    // Check unique constraints for email if updating
    if (email && email.toLowerCase() !== existingFederation[0].email.toLowerCase()) {
      const emailExists = await db
        .select()
        .from(federations)
        .where(
          and(
            eq(federations.email, email.toLowerCase().trim()),
            ne(federations.id, federationId)
          )
        )
        .limit(1);

      if (emailExists.length > 0) {
        return NextResponse.json(
          { 
            error: 'Email already exists',
            code: 'DUPLICATE_EMAIL'
          },
          { status: 400 }
        );
      }
    }

    // Prepare update data
    const updateData: {
      name?: string;
      country?: string;
      email?: string;
      status?: string;
      updatedAt: string;
    } = {
      updatedAt: new Date().toISOString()
    };

    if (name) updateData.name = name.trim();
    if (country) updateData.country = country.trim();
    if (email) updateData.email = email.toLowerCase().trim();
    if (status) updateData.status = status;

    // Update federation
    const updated = await db
      .update(federations)
      .set(updateData)
      .where(eq(federations.id, federationId))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json(
        { 
          error: 'Failed to update federation',
          code: 'UPDATE_FAILED'
        },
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
  context: { params: { id: string } }
) {
  try {
    const id = context.params.id;

    // Validate ID is a valid integer
    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { 
          error: 'Valid ID is required',
          code: 'INVALID_ID'
        },
        { status: 400 }
      );
    }

    const federationId = parseInt(id);

    // Check if federation exists
    const existingFederation = await db
      .select()
      .from(federations)
      .where(eq(federations.id, federationId))
      .limit(1);

    if (existingFederation.length === 0) {
      return NextResponse.json(
        { 
          error: 'Federation not found',
          code: 'NOT_FOUND'
        },
        { status: 404 }
      );
    }

    // Delete federation
    const deleted = await db
      .delete(federations)
      .where(eq(federations.id, federationId))
      .returning();

    if (deleted.length === 0) {
      return NextResponse.json(
        { 
          error: 'Failed to delete federation',
          code: 'DELETE_FAILED'
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Federation deleted successfully',
        data: deleted[0]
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