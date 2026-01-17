import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { inspectorInvitations } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { token } = body;

    // Validate token is provided
    if (!token) {
      return NextResponse.json({ 
        error: "Token is required",
        code: "MISSING_TOKEN" 
      }, { status: 400 });
    }

    // Find invitation by token
    const invitation = await db.select()
      .from(inspectorInvitations)
      .where(eq(inspectorInvitations.token, token))
      .limit(1);

    // Check if invitation exists
    if (invitation.length === 0) {
      return NextResponse.json({ 
        error: "Invitation not found",
        code: "INVITATION_NOT_FOUND" 
      }, { status: 404 });
    }

    const invitationRecord = invitation[0];

    // Check if invitation is already accepted
    if (invitationRecord.status !== 'pending') {
      return NextResponse.json({ 
        error: "Invitation has already been accepted or is no longer valid",
        code: "ALREADY_ACCEPTED" 
      }, { status: 400 });
    }

    // Check if invitation has expired
    const currentTime = new Date();
    const expiresAt = new Date(invitationRecord.expiresAt);
    
    if (currentTime > expiresAt) {
      return NextResponse.json({ 
        error: "Invitation has expired",
        code: "INVITATION_EXPIRED" 
      }, { status: 400 });
    }

    // Update invitation status to accepted
    const updatedInvitation = await db.update(inspectorInvitations)
      .set({
        status: 'accepted',
        updatedAt: new Date().toISOString()
      })
      .where(eq(inspectorInvitations.token, token))
      .returning();

    return NextResponse.json({
      success: true,
      invitation: updatedInvitation[0],
      message: "Invitation accepted successfully"
    }, { status: 200 });

  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error')
    }, { status: 500 });
  }
}