import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { inspectorInvitations, federations, users } from '@/db/schema';
import { eq, like, and, or, desc } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

// Email validation helper
function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    // Single record fetch
    if (id) {
      if (!id || isNaN(parseInt(id))) {
        return NextResponse.json({ 
          error: "Valid ID is required",
          code: "INVALID_ID" 
        }, { status: 400 });
      }

      const invitation = await db.select()
        .from(inspectorInvitations)
        .where(eq(inspectorInvitations.id, parseInt(id)))
        .limit(1);

      if (invitation.length === 0) {
        return NextResponse.json({ error: 'Invitation not found' }, { status: 404 });
      }

      return NextResponse.json(invitation[0], { status: 200 });
    }

    // List with pagination, filtering, and search
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const search = searchParams.get('search');
    const federationId = searchParams.get('federationId');
    const status = searchParams.get('status');

    let query = db.select().from(inspectorInvitations);

    // Build conditions array
    const conditions = [];

    // Filter by federationId
    if (federationId && !isNaN(parseInt(federationId))) {
      conditions.push(eq(inspectorInvitations.federationId, parseInt(federationId)));
    }

    // Filter by status
    if (status) {
      conditions.push(eq(inspectorInvitations.status, status));
    }

    // Search by email
    if (search) {
      conditions.push(like(inspectorInvitations.email, `%${search}%`));
    }

    // Apply conditions if any exist
    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    // Add ordering and pagination
    const results = await query
      .orderBy(desc(inspectorInvitations.createdAt))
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
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await request.json();

    // Security check: reject if userId or invitedBy provided in body
    if ('userId' in body || 'user_id' in body) {
      return NextResponse.json({ 
        error: "User ID cannot be provided in request body",
        code: "USER_ID_NOT_ALLOWED" 
      }, { status: 400 });
    }

    const { email, federationId, invitedBy } = body;

    // Validate required fields
    if (!email) {
      return NextResponse.json({ 
        error: "Email is required",
        code: "MISSING_EMAIL" 
      }, { status: 400 });
    }

    if (!federationId) {
      return NextResponse.json({ 
        error: "Federation ID is required",
        code: "MISSING_FEDERATION_ID" 
      }, { status: 400 });
    }

    if (!invitedBy) {
      return NextResponse.json({ 
        error: "Invited by user ID is required",
        code: "MISSING_INVITED_BY" 
      }, { status: 400 });
    }

    // Sanitize and validate email
    const sanitizedEmail = email.trim().toLowerCase();
    if (!isValidEmail(sanitizedEmail)) {
      return NextResponse.json({ 
        error: "Invalid email format",
        code: "INVALID_EMAIL" 
      }, { status: 400 });
    }

    // Validate federationId is a valid integer
    if (isNaN(parseInt(federationId))) {
      return NextResponse.json({ 
        error: "Federation ID must be a valid number",
        code: "INVALID_FEDERATION_ID" 
      }, { status: 400 });
    }

    // Validate invitedBy is a valid integer
    if (isNaN(parseInt(invitedBy))) {
      return NextResponse.json({ 
        error: "Invited by user ID must be a valid number",
        code: "INVALID_INVITED_BY" 
      }, { status: 400 });
    }

    // Check if federation exists
    const federation = await db.select()
      .from(federations)
      .where(eq(federations.id, parseInt(federationId)))
      .limit(1);

    if (federation.length === 0) {
      return NextResponse.json({ 
        error: "Federation not found",
        code: "FEDERATION_NOT_FOUND" 
      }, { status: 400 });
    }

    // Check if invitedBy user exists
    const invitingUser = await db.select()
      .from(users)
      .where(eq(users.id, parseInt(invitedBy)))
      .limit(1);

    if (invitingUser.length === 0) {
      return NextResponse.json({ 
        error: "Inviting user not found",
        code: "INVITING_USER_NOT_FOUND" 
      }, { status: 400 });
    }

    // Auto-generate fields
    const now = new Date();
    const token = crypto.randomUUID();
    const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const createdAt = now.toISOString();
    const updatedAt = now.toISOString();

    // Create invitation
    const newInvitation = await db.insert(inspectorInvitations)
      .values({
        email: sanitizedEmail,
        federationId: parseInt(federationId),
        invitedBy: parseInt(invitedBy),
        token,
        status: 'pending',
        expiresAt,
        createdAt,
        updatedAt,
      })
      .returning();

    return NextResponse.json(newInvitation[0], { status: 201 });
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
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

    // Security check: reject if userId provided in body
    if ('userId' in body || 'user_id' in body || 'invitedBy' in body || 'invited_by' in body) {
      return NextResponse.json({ 
        error: "User ID cannot be provided in request body",
        code: "USER_ID_NOT_ALLOWED" 
      }, { status: 400 });
    }

    // Check if invitation exists
    const existingInvitation = await db.select()
      .from(inspectorInvitations)
      .where(eq(inspectorInvitations.id, parseInt(id)))
      .limit(1);

    if (existingInvitation.length === 0) {
      return NextResponse.json({ error: 'Invitation not found' }, { status: 404 });
    }

    // Prepare update data
    const updates: Record<string, any> = {
      updatedAt: new Date().toISOString()
    };

    // Only update provided fields
    if (body.email !== undefined) {
      const sanitizedEmail = body.email.trim().toLowerCase();
      if (!isValidEmail(sanitizedEmail)) {
        return NextResponse.json({ 
          error: "Invalid email format",
          code: "INVALID_EMAIL" 
        }, { status: 400 });
      }
      updates.email = sanitizedEmail;
    }

    if (body.federationId !== undefined) {
      if (isNaN(parseInt(body.federationId))) {
        return NextResponse.json({ 
          error: "Federation ID must be a valid number",
          code: "INVALID_FEDERATION_ID" 
        }, { status: 400 });
      }
      
      // Check if federation exists
      const federation = await db.select()
        .from(federations)
        .where(eq(federations.id, parseInt(body.federationId)))
        .limit(1);

      if (federation.length === 0) {
        return NextResponse.json({ 
          error: "Federation not found",
          code: "FEDERATION_NOT_FOUND" 
        }, { status: 400 });
      }

      updates.federationId = parseInt(body.federationId);
    }

    if (body.status !== undefined) {
      const validStatuses = ['pending', 'accepted', 'expired'];
      if (!validStatuses.includes(body.status)) {
        return NextResponse.json({ 
          error: "Invalid status. Must be one of: pending, accepted, expired",
          code: "INVALID_STATUS" 
        }, { status: 400 });
      }
      updates.status = body.status;
    }

    if (body.expiresAt !== undefined) {
      updates.expiresAt = body.expiresAt;
    }

    // Update invitation
    const updated = await db.update(inspectorInvitations)
      .set(updates)
      .where(eq(inspectorInvitations.id, parseInt(id)))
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
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json({ 
        error: "Valid ID is required",
        code: "INVALID_ID" 
      }, { status: 400 });
    }

    // Check if invitation exists
    const existingInvitation = await db.select()
      .from(inspectorInvitations)
      .where(eq(inspectorInvitations.id, parseInt(id)))
      .limit(1);

    if (existingInvitation.length === 0) {
      return NextResponse.json({ error: 'Invitation not found' }, { status: 404 });
    }

    // Delete invitation
    const deleted = await db.delete(inspectorInvitations)
      .where(eq(inspectorInvitations.id, parseInt(id)))
      .returning();

    return NextResponse.json({
      message: 'Invitation deleted successfully',
      invitation: deleted[0]
    }, { status: 200 });
  } catch (error) {
    console.error('DELETE error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}