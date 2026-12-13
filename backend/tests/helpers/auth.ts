import bcrypt from 'bcryptjs';
import { prisma } from '../../src/lib/prisma';
import { signAuthToken } from '../../src/lib/jwt';

export async function createUserWithToken(
  role: 'USER' | 'ADMIN' = 'USER',
  email?: string
) {
  const userEmail =
    email ?? `${role.toLowerCase()}-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
  const passwordHash = await bcrypt.hash('password123', 10);

  const user = await prisma.user.create({
    data: {
      name: role === 'ADMIN' ? 'Admin Tester' : 'Regular Tester',
      email: userEmail,
      passwordHash,
      role,
    },
  });

  const token = signAuthToken({
    userId: user.id,
    email: user.email,
    role: user.role as 'USER' | 'ADMIN',
  });

  return { user, token };
}
