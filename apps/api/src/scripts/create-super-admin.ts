/**
 * Controlled platform-admin provisioning — the only way a super_admin
 * account can ever come into existence. There is deliberately no HTTP
 * endpoint for this: it only runs from a trusted shell with direct database
 * access, never from a public-facing request.
 *
 * Usage:
 *   npm run create-admin --workspace=apps/api -- --email=owner@turventa.com --password=... --name="Platform Owner"
 *
 * Or via environment variables (handy for a one-off deploy step):
 *   SUPER_ADMIN_EMAIL=... SUPER_ADMIN_PASSWORD=... SUPER_ADMIN_NAME=... npm run create-admin --workspace=apps/api
 *
 * Never hardcode real credentials here or anywhere else in source — they
 * always come from the invoker's shell/CI secrets at run time.
 */
import bcrypt from "bcryptjs";
import { sequelize, SuperAdmin } from "../models";

const PASSWORD_SALT_ROUNDS = 10;

function readArg(flag: string): string | undefined {
  const prefix = `--${flag}=`;
  const found = process.argv.find((arg) => arg.startsWith(prefix));
  return found?.slice(prefix.length);
}

async function main(): Promise<void> {
  const email = (readArg("email") ?? process.env.SUPER_ADMIN_EMAIL)?.trim().toLowerCase();
  const password = readArg("password") ?? process.env.SUPER_ADMIN_PASSWORD;
  const name = (readArg("name") ?? process.env.SUPER_ADMIN_NAME)?.trim();

  if (!email || !password || !name) {
    console.error(
      "Eksik parametre. Kullanım: --email=... --password=... --name=\"...\" (veya SUPER_ADMIN_EMAIL / SUPER_ADMIN_PASSWORD / SUPER_ADMIN_NAME ortam değişkenleri)."
    );
    process.exitCode = 1;
    return;
  }
  if (password.length < 8) {
    console.error("Şifre en az 8 karakter olmalıdır.");
    process.exitCode = 1;
    return;
  }

  const existing = await SuperAdmin.findOne({ where: { email } });
  if (existing) {
    console.error(`Bu e-posta ile zaten bir platform yöneticisi mevcut: ${email}`);
    process.exitCode = 1;
    return;
  }

  const passwordHash = await bcrypt.hash(password, PASSWORD_SALT_ROUNDS);
  const admin = await SuperAdmin.create({ name, email, passwordHash });

  console.log(`Platform yöneticisi oluşturuldu: ${admin.email} (id: ${admin.id})`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => {
    sequelize.close();
  });
