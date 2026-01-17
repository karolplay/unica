import { NextRequest, NextResponse } from 'next/server';
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { jerseys, nfcTags, users } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { headers } from "next/headers";

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('Authorization');
    let isAuthenticated = false;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      if (token && token !== 'NoToken') {
        const sessionResult = await auth.api.getSession({
          headers: new Headers({ 'Authorization': `Bearer ${token}` })
        });
        if (sessionResult?.session) {
          isAuthenticated = true;
        }
      }
    }
    
    if (!isAuthenticated) {
      const session = await auth.api.getSession({ headers: await headers() });
      if (session) {
        isAuthenticated = true;
      }
    }
    
    if (!isAuthenticated) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { ivi, chipUid, chipType, timestamp } = body;

    if (!ivi || !chipUid || !chipType) {
      return NextResponse.json({ error: "Missing required fields: ivi, chipUid, chipType" }, { status: 400 });
    }

    // 1. Find the jersey by IVI
    const jerseyRecord = await db
      .select()
      .from(jerseys)
      .where(eq(jerseys.ivi, ivi))
      .limit(1);

    if (jerseyRecord.length === 0) {
      return NextResponse.json({ error: "Jersey with provided IVI not found" }, { status: 404 });
    }

    const jersey = jerseyRecord[0];

    // 2. Check if this chip UID is already registered to another jersey
    const existingTagByUid = await db
      .select()
      .from(nfcTags)
      .where(eq(nfcTags.uid, chipUid))
      .limit(1);

    if (existingTagByUid.length > 0 && existingTagByUid[0].jerseyId !== jersey.id) {
      return NextResponse.json({ error: "NFC chip UID is already registered to another jersey" }, { status: 409 });
    }

    // 3. Check if this jersey already has a different tag
    const existingTagByJersey = await db
      .select()
      .from(nfcTags)
      .where(eq(nfcTags.jerseyId, jersey.id))
      .limit(1);

    const now = new Date().toISOString();

    if (existingTagByJersey.length > 0) {
      // Update existing record
      await db
        .update(nfcTags)
        .set({
          uid: chipUid,
          tagType: chipType,
          attachedAt: timestamp || now,
          status: 'active',
          updatedAt: now,
        })
        .where(eq(nfcTags.jerseyId, jersey.id));
    } else {
      // Insert new record
      await db
        .insert(nfcTags)
        .values({
          jerseyId: jersey.id,
          uid: chipUid,
          tagType: chipType,
          attachedAt: timestamp || now,
          status: 'active',
          createdAt: now,
          updatedAt: now,
        });
    }

    // 4. Update jersey status if it was in inventory
    if (jersey.status === 'inventory') {
        await db
          .update(jerseys)
          .set({ status: 'active', updatedAt: now })
          .where(eq(jerseys.id, jersey.id));
    }

    return NextResponse.json({
      success: true,
      message: "Tag registered successfully",
      data: {
        ivi: ivi,
        jerseyId: jersey.id,
        chipUid: chipUid,
      }
    });
  } catch (error) {
    console.error("Register tag error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
