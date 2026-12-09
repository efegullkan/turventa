import bcrypt from "bcryptjs";
import { fn, col, where } from "sequelize";
import {
  MAX_TEAM_PASSWORD_LENGTH,
  MIN_TEAM_PASSWORD_LENGTH,
  normalizePermissions,
  type PermissionKey,
} from "@turventa/shared";
import { sequelize } from "../config/database";
import { Agency, CustomerTask, User } from "../models";
import { AppError } from "../utils/app-error";
import { getEffectiveLimits } from "./subscriptions.service";

const PASSWORD_SALT_ROUNDS = 10;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface TeamMemberInput {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  permissions: unknown;
}

export interface TeamMemberUpdateInput {
  firstName?: string;
  lastName?: string;
  permissions?: unknown;
  isActive?: boolean;
}

function assertValidPassword(password: string): void {
  if (password.length < MIN_TEAM_PASSWORD_LENGTH) {
    throw new AppError(`Şifre en az ${MIN_TEAM_PASSWORD_LENGTH} karakter olmalıdır.`, 422);
  }
  if (password.length > MAX_TEAM_PASSWORD_LENGTH) {
    throw new AppError(`Şifre en fazla ${MAX_TEAM_PASSWORD_LENGTH} karakter olabilir.`, 422);
  }
}

function limitReachedError(maxUsers: number): AppError {
  return new AppError(
    `Paket limitine ulaşıldı: planınızda en fazla ${maxUsers} aktif kullanıcı bulunabilir. Daha fazla kullanıcı için paketinizi yükseltin veya mevcut bir kullanıcıyı devre dışı bırakın.`,
    403
  );
}

async function findMember(acentaId: string, userId: string): Promise<User> {
  const user = await User.findOne({ where: { id: userId, acentaId } });
  if (!user) {
    throw new AppError("Kullanıcı bulunamadı.", 404);
  }
  return user;
}

function assertEditableMember(user: User): void {
  if (user.role === "admin") {
    throw new AppError("Ana yönetici hesabı değiştirilemez veya kaldırılamaz.", 409);
  }
}

/** The main manager first, then staff in the order they joined. */
export async function getTeamOverview(acentaId: string) {
  const [users, limits] = await Promise.all([
    User.findAll({ where: { acentaId }, order: [["role", "ASC"], ["createdAt", "ASC"]] }),
    getEffectiveLimits(acentaId),
  ]);

  return {
    users,
    limit: limits.maxUsers,
    activeCount: users.filter((user) => user.isActive).length,
    packageName: limits.packageName,
  };
}

/**
 * Adds a staff user. Only *active* users count against the plan's user
 * limit, and the agency row is locked for the duration so two simultaneous
 * "add user" requests cannot both slip past the count check.
 */
export async function createTeamMember(acentaId: string, input: TeamMemberInput): Promise<User> {
  const firstName = input.firstName.trim();
  const lastName = input.lastName.trim();
  const email = input.email.trim().toLowerCase();

  if (!firstName || !lastName) {
    throw new AppError("Ad ve soyad zorunludur.", 422);
  }
  if (!EMAIL_PATTERN.test(email)) {
    throw new AppError("Geçerli bir e-posta adresi giriniz.", 422);
  }
  assertValidPassword(input.password);

  const existing = await User.findOne({ where: where(fn("lower", col("email")), email) });
  if (existing) {
    throw new AppError("Bu e-posta adresi zaten kullanılıyor.", 409);
  }

  const permissions = normalizePermissions(input.permissions);
  const passwordHash = await bcrypt.hash(input.password, PASSWORD_SALT_ROUNDS);

  return sequelize.transaction(async (transaction) => {
    await Agency.findByPk(acentaId, { transaction, lock: transaction.LOCK.UPDATE });

    const { maxUsers } = await getEffectiveLimits(acentaId);
    if (maxUsers !== null) {
      const activeCount = await User.count({ where: { acentaId, isActive: true }, transaction });
      if (activeCount >= maxUsers) {
        throw limitReachedError(maxUsers);
      }
    }

    return User.create(
      { acentaId, firstName, lastName, email, passwordHash, role: "member", permissions, isActive: true },
      { transaction }
    );
  });
}

export async function updateTeamMember(acentaId: string, userId: string, input: TeamMemberUpdateInput): Promise<User> {
  return sequelize.transaction(async (transaction) => {
    await Agency.findByPk(acentaId, { transaction, lock: transaction.LOCK.UPDATE });

    const user = await User.findOne({ where: { id: userId, acentaId }, transaction });
    if (!user) {
      throw new AppError("Kullanıcı bulunamadı.", 404);
    }
    assertEditableMember(user);

    if (input.firstName !== undefined) {
      if (!input.firstName.trim()) throw new AppError("Ad boş olamaz.", 422);
      user.firstName = input.firstName.trim();
    }
    if (input.lastName !== undefined) {
      if (!input.lastName.trim()) throw new AppError("Soyad boş olamaz.", 422);
      user.lastName = input.lastName.trim();
    }
    if (input.permissions !== undefined) {
      user.permissions = normalizePermissions(input.permissions) as PermissionKey[];
    }

    if (input.isActive !== undefined && input.isActive !== user.isActive) {
      if (input.isActive) {
        const { maxUsers } = await getEffectiveLimits(acentaId);
        if (maxUsers !== null) {
          const activeCount = await User.count({ where: { acentaId, isActive: true }, transaction });
          if (activeCount >= maxUsers) {
            throw limitReachedError(maxUsers);
          }
        }
      }
      user.isActive = input.isActive;
    }

    await user.save({ transaction });
    return user;
  });
}

export async function resetTeamMemberPassword(acentaId: string, userId: string, newPassword: string): Promise<void> {
  assertValidPassword(newPassword);
  const user = await findMember(acentaId, userId);
  assertEditableMember(user);

  user.passwordHash = await bcrypt.hash(newPassword, PASSWORD_SALT_ROUNDS);
  user.tokenVersion += 1;
  await user.save();
}

/** A staff user who created customer tasks cannot be deleted (those tasks
 * would be removed with them); the manager is asked to deactivate instead,
 * which locks the account out just as completely. */
export async function removeTeamMember(acentaId: string, userId: string): Promise<void> {
  const user = await findMember(acentaId, userId);
  assertEditableMember(user);

  const taskCount = await CustomerTask.count({ where: { createdByUserId: user.id } });
  if (taskCount > 0) {
    throw new AppError(
      "Bu kullanıcının oluşturduğu müşteri görevleri var. Verilerin korunması için kullanıcıyı silmek yerine devre dışı bırakın.",
      409
    );
  }

  await user.destroy();
}
