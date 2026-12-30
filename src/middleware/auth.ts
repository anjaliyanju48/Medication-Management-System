import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { count, eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';

export type UserRole = 'admin' | 'nurse' | 'caretaker' | 'doctor' | 'family';

export interface DbUser {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  role: UserRole;
  phone: string | null;
  active: boolean;
}

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  dbUser?: DbUser;
}

export async function syncFirebaseUser(decoded: DecodedIdToken): Promise<DbUser> {
  const uid = decoded.uid;
  const email = decoded.email ?? 'staff@medicare.local';
  const displayName = decoded.name || email.split('@')[0] || 'Staff Member';

  const existing = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
  if (existing.length > 0) {
    const current = existing[0];
    if (current.email !== email) {
      const updated = await db
        .update(users)
        .set({ email })
        .where(eq(users.id, current.id))
        .returning();
      return {
        ...updated[0],
        role: updated[0].role as UserRole,
      };
    }
    return {
      ...current,
      role: current.role as UserRole,
    };
  }

  // First user ever becomes admin so the facility owner can administer all roles
  const [{ value: userCount }] = await db.select({ value: count() }).from(users);
  const assignedRole: UserRole = userCount === 0 ? 'admin' : 'nurse';

  const inserted = await db
    .insert(users)
    .values({
      uid,
      email,
      fullName: displayName,
      role: assignedRole,
      active: true,
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: { email },
    })
    .returning();

  return {
    ...inserted[0],
    role: inserted[0].role as UserRole,
  };
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing authorization token.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty token.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    req.dbUser = await syncFirebaseUser(decoded);
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid or expired session token.' });
  }
};

export const requireRoles = (allowed: UserRole[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    const role = req.dbUser?.role;
    if (!role || !allowed.includes(role)) {
      res.status(403).json({
        error: `Access denied. Required role: ${allowed.join(', ')}.`,
      });
      return;
    }
    next();
  };
};
