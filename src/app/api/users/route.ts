import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { users } from '@/db/schema';
import { eq, like, and, or, desc } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';
import bcrypt from 'bcryptjs';

const VALID_ROLES = ['superadmin', 'federation', 'inspector', 'club', 'player', 'fan'];

// Helper to exclude password from user object
function excludePassword<T extends { password?: string }>(user: T): Omit<T, 'password'> {
  const { password, ...userWithoutPassword } = user;
  return userWithoutPassword;
}

export async function GET(request: NextRequest) {
  try {
    const currentUser = await getCurrentUser(request);
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    // Single user by ID
    if (id) {
      if (!id || isNaN(parseInt(id))) {
        return NextResponse.json({ 
          error: "Valid ID is required",
          code: "INVALID_ID" 
        }, { status: 400 });
      }

      const user = await db.select()
        .from(users)
        .where(eq(users.id, parseInt(id)))
        .limit(1);

      if (user.length === 0) {
        return NextResponse.json({ error: 'User not found' }, { status: 404 });
      }

      // Check permissions: only superadmin can view others, others can only view themselves
      if (currentUser.role !== 'superadmin' && currentUser.id !== user[0].id.toString()) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }

      return NextResponse.json(excludePassword(user[0]));
    }

    // List with filters - Only superadmin can list users
    if (currentUser.role !== 'superadmin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0');
    const search = searchParams.get('search');
    const role = searchParams.get('role');
    const federationId = searchParams.get('federationId');
    const clubId = searchParams.get('clubId');
    const sort = searchParams.get('sort') ?? 'createdAt';
    const order = searchParams.get('order') ?? 'desc';

    let query = db.select().from(users);

    // Build where conditions
    const conditions = [];

    if (search) {
      conditions.push(
        or(
          like(users.name, `%${search}%`),
          like(users.email, `%${search}%`)
        )
      );
    }

    if (role) {
      if (!VALID_ROLES.includes(role)) {
        return NextResponse.json({ 
          error: `Invalid role. Must be one of: ${VALID_ROLES.join(', ')}`,
          code: "INVALID_ROLE" 
        }, { status: 400 });
      }
      conditions.push(eq(users.role, role));
    }

    if (federationId) {
      if (isNaN(parseInt(federationId))) {
        return NextResponse.json({ 
          error: "Valid federation ID is required",
          code: "INVALID_FEDERATION_ID" 
        }, { status: 400 });
      }
      conditions.push(eq(users.federationId, parseInt(federationId)));
    }

    if (clubId) {
      if (isNaN(parseInt(clubId))) {
        return NextResponse.json({ 
          error: "Valid club ID is required",
          code: "INVALID_CLUB_ID" 
        }, { status: 400 });
      }
      conditions.push(eq(users.clubId, parseInt(clubId)));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }

    // Apply sorting
    const sortColumn = sort === 'name' ? users.name : 
                      sort === 'email' ? users.email :
                      sort === 'role' ? users.role :
                      users.createdAt;

    query = query.orderBy(order === 'asc' ? sortColumn : desc(sortColumn)) as any;

    const results = await query.limit(limit).offset(offset);

    // Exclude password from all results
    const sanitizedResults = results.map(user => excludePassword(user));

    return NextResponse.json(sanitizedResults);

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
    
    const body = await request.json();
    const { name, email, password, role, federationId, clubId, status, dni, phone, address } = body;

    // Protection: Only superadmin can create users with administrative roles
    // If not logged in, or not superadmin, they can only create 'fan' accounts (if we allow it)
    // For now, let's require superadmin for this endpoint, as fans should use the signup flow.
    if (!currentUser || currentUser.role !== 'superadmin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Validate required fields
    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return NextResponse.json({ 
        error: "Name is required",
        code: "MISSING_NAME" 
      }, { status: 400 });
    }

    if (!email || typeof email !== 'string' || email.trim().length === 0) {
      return NextResponse.json({ 
        error: "Email is required",
        code: "MISSING_EMAIL" 
      }, { status: 400 });
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return NextResponse.json({ 
        error: "Invalid email format",
        code: "INVALID_EMAIL" 
      }, { status: 400 });
    }

    if (!password || typeof password !== 'string' || password.trim().length === 0) {
      return NextResponse.json({ 
        error: "Password is required",
        code: "MISSING_PASSWORD" 
      }, { status: 400 });
    }

    if (!role || typeof role !== 'string') {
      return NextResponse.json({ 
        error: "Role is required",
        code: "MISSING_ROLE" 
      }, { status: 400 });
    }

    // Sanitize inputs
    const sanitizedName = name.trim();
    const sanitizedEmail = email.trim().toLowerCase();
    
    // Hash password
    const hashedPassword = await bcrypt.hash(password.trim(), 10);

    // Check if email already exists
    const existingUser = await db.select()
      .from(users)
      .where(eq(users.email, sanitizedEmail))
      .limit(1);

    if (existingUser.length > 0) {
      return NextResponse.json({ 
        error: "Email already exists",
        code: "DUPLICATE_EMAIL" 
      }, { status: 400 });
    }

    // Prepare insert data
    const now = new Date().toISOString();
    const insertData: any = {
      name: sanitizedName,
      email: sanitizedEmail,
      password: hashedPassword,
      role,
      status: status || 'active',
      dni,
      phone,
      address,
      createdAt: now,
      updatedAt: now,
    };

    if (federationId !== undefined && federationId !== null) {
      insertData.federationId = parseInt(String(federationId));
    }

    if (clubId !== undefined && clubId !== null) {
      insertData.clubId = parseInt(String(clubId));
    }

    // Insert user
    const newUser = await db.insert(users)
      .values(insertData)
      .returning();

    return NextResponse.json(excludePassword(newUser[0]), { status: 201 });

  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const currentUser = await getCurrentUser(request);
    if (!currentUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json({ 
        error: "Valid ID is required",
        code: "INVALID_ID" 
      }, { status: 400 });
    }

    // Check permissions: users can only update themselves, superadmin can update anyone
    if (currentUser.role !== 'superadmin' && currentUser.id !== id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { name, dni, phone, address, status, role } = body;

    // Only superadmin can change roles or status
    if (currentUser.role !== 'superadmin' && (role !== undefined || status !== undefined)) {
      return NextResponse.json({ error: 'Forbidden: Cannot change role or status' }, { status: 403 });
    }

    const updates: any = {
      updatedAt: new Date().toISOString()
    };

    if (name !== undefined) updates.name = name;
    if (dni !== undefined) updates.dni = dni;
    if (phone !== undefined) updates.phone = phone;
    if (address !== undefined) updates.address = address;
    if (status !== undefined) updates.status = status;
    if (role !== undefined) updates.role = role;

    const updatedUser = await db.update(users)
      .set(updates)
      .where(eq(users.id, parseInt(id)))
      .returning();

    if (updatedUser.length === 0) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json(excludePassword(updatedUser[0]));
  } catch (error) {
    console.error('PUT error:', error);
    return NextResponse.json({ 
      error: 'Internal server error' 
    }, { status: 500 });
  }
}
