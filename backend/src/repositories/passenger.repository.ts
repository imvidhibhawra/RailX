import { PrismaClient, PassengerProfile, Gender, BerthPreference } from '@prisma/client';

const prisma = new PrismaClient();

// ── Types ───────────────────────────────────────

export interface CreatePassengerData {
  userId: string;
  name: string;
  age: number;
  gender: Gender;
  berthPreference?: BerthPreference;
  aadhaarNumber?: string;
  isDefault?: boolean;
}

export interface UpdatePassengerData {
  name?: string;
  age?: number;
  gender?: Gender;
  berthPreference?: BerthPreference;
  aadhaarNumber?: string;
  isDefault?: boolean;
}

// ── Repository ──────────────────────────────────

export class PassengerRepository {
  /**
   * Create a new passenger profile
   */
  async create(data: CreatePassengerData): Promise<PassengerProfile> {
    // If this is set as default, unset other defaults for the same user
    if (data.isDefault) {
      await prisma.passengerProfile.updateMany({
        where: { userId: data.userId, isDefault: true },
        data: { isDefault: false },
      });
    }

    return prisma.passengerProfile.create({
      data: {
        userId: data.userId,
        name: data.name,
        age: data.age,
        gender: data.gender,
        berthPreference: data.berthPreference ?? 'NO_PREFERENCE',
        aadhaarNumber: data.aadhaarNumber,
        isDefault: data.isDefault ?? false,
      },
    });
  }

  /**
   * Find passenger by ID
   */
  async findById(id: string): Promise<PassengerProfile | null> {
    return prisma.passengerProfile.findUnique({
      where: { id },
    });
  }

  /**
   * Find all passengers for a given user
   */
  async findByUserId(userId: string): Promise<PassengerProfile[]> {
    return prisma.passengerProfile.findMany({
      where: { userId },
      orderBy: [
        { isDefault: 'desc' },
        { name: 'asc' },
      ],
    });
  }

  /**
   * Update a passenger profile
   */
  async update(id: string, data: UpdatePassengerData): Promise<PassengerProfile> {
    // If setting as default, unset others first
    if (data.isDefault) {
      const passenger = await prisma.passengerProfile.findUnique({ where: { id } });
      if (passenger) {
        await prisma.passengerProfile.updateMany({
          where: { userId: passenger.userId, isDefault: true, id: { not: id } },
          data: { isDefault: false },
        });
      }
    }

    return prisma.passengerProfile.update({
      where: { id },
      data,
    });
  }

  /**
   * Delete a passenger profile
   */
  async delete(id: string): Promise<PassengerProfile> {
    return prisma.passengerProfile.delete({
      where: { id },
    });
  }

  /**
   * Count passengers for a user
   */
  async countByUserId(userId: string): Promise<number> {
    return prisma.passengerProfile.count({
      where: { userId },
    });
  }
}

export const passengerRepository = new PassengerRepository();
