import { PrismaClient, User, Role, LoyaltyTier, Prisma } from '@prisma/client';

const prisma = new PrismaClient();

// ── Select fields to exclude sensitive data ───────
const userPublicSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  avatarUrl: true,
  aadhaarVerified: true,
  twoFactorEnabled: true,
  googleId: true,
  githubId: true,
  loyaltyPoints: true,
  tier: true,
  isActive: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
} as const;

// User with password included (for auth operations)
type UserWithPassword = User;

// User without sensitive fields
type UserPublic = Omit<User, 'password' | 'twoFactorSecret'>;

interface CreateUserData {
  name: string;
  email: string;
  password?: string;
  phone?: string;
  role?: Role;
  avatarUrl?: string;
  googleId?: string;
  githubId?: string;
}

interface UpdateUserData {
  name?: string;
  phone?: string;
  avatarUrl?: string;
  aadhaarVerified?: boolean;
  twoFactorEnabled?: boolean;
  twoFactorSecret?: string | null;
  isActive?: boolean;
  lastLoginAt?: Date;
}

// ── Repository ────────────────────────────────────

export async function findByEmail(email: string): Promise<UserWithPassword | null> {
  return prisma.user.findUnique({
    where: { email },
  });
}

export async function findById(id: string): Promise<UserPublic | null> {
  return prisma.user.findUnique({
    where: { id },
    select: userPublicSelect,
  });
}

export async function findByIdWithSecret(id: string): Promise<UserWithPassword | null> {
  return prisma.user.findUnique({
    where: { id },
  });
}

export async function findByPhone(phone: string): Promise<UserWithPassword | null> {
  return prisma.user.findUnique({
    where: { phone },
  });
}

export async function findByGoogleId(googleId: string): Promise<UserWithPassword | null> {
  return prisma.user.findUnique({
    where: { googleId },
  });
}

export async function findByGithubId(githubId: string): Promise<UserWithPassword | null> {
  return prisma.user.findUnique({
    where: { githubId },
  });
}

export async function createUser(data: CreateUserData): Promise<UserPublic> {
  return prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      password: data.password,
      phone: data.phone,
      role: data.role || 'USER',
      avatarUrl: data.avatarUrl,
      googleId: data.googleId,
      githubId: data.githubId,
    },
    select: userPublicSelect,
  });
}

export async function updateUser(id: string, data: UpdateUserData): Promise<UserPublic> {
  return prisma.user.update({
    where: { id },
    data,
    select: userPublicSelect,
  });
}

export async function deleteUser(id: string): Promise<UserPublic> {
  return prisma.user.update({
    where: { id },
    data: { isActive: false },
    select: userPublicSelect,
  });
}

export async function updatePassword(id: string, hashedPassword: string): Promise<void> {
  await prisma.user.update({
    where: { id },
    data: { password: hashedPassword },
  });
}

export async function updateLoyalty(
  id: string,
  points: number,
  tier?: LoyaltyTier
): Promise<UserPublic> {
  const updateData: Prisma.UserUpdateInput = {
    loyaltyPoints: points,
  };
  if (tier) {
    updateData.tier = tier;
  }
  return prisma.user.update({
    where: { id },
    data: updateData,
    select: userPublicSelect,
  });
}

export async function findUsers(
  page: number,
  limit: number,
  search?: string
): Promise<{ users: UserPublic[]; total: number }> {
  const where: Prisma.UserWhereInput = search
    ? {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
        ],
      }
    : {};

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: userPublicSelect,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.user.count({ where }),
  ]);

  return { users, total };
}
