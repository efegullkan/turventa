/**
 * Moves every uploaded image from the API's local `public/uploads` folder to the
 * Cloudflare R2 bucket and points every address in the database at the bucket.
 *
 *   npm run storage:migrate                       dry run: reports what would happen, changes nothing
 *   npm run storage:migrate -- --apply            uploads the files, checks the public address, rewrites the database
 *   npm run storage:migrate -- --apply --delete-local   ...and removes the local copies afterwards
 *
 * Safe to run again: files already in the bucket (same size) are skipped, and rewriting an
 * address that already points at the bucket changes nothing. The database is only touched
 * after every file is uploaded AND the bucket's public address answers for a real file,
 * and all rewrites happen in one transaction.
 */
import { promises as fs } from "fs";
import path from "path";
import { HeadObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { QueryTypes } from "sequelize";
import { env, missingR2Settings } from "../config/env";
import { sequelize } from "../config/database";
import { UPLOADS_DIR } from "../middleware/upload";
import { createR2Client } from "../services/file-storage";
import { contentTypeFor, referencedUploadNames, UPLOAD_URL_PREFIX_PATTERN, UPLOADS_PATH } from "../utils/upload-urls";

const APPLY = process.argv.includes("--apply");
const DELETE_LOCAL = process.argv.includes("--delete-local");
const CONCURRENCY = 6;

interface Column {
  table: string;
  column: string;
  type: string;
}

const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

function fail(message: string): never {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
}

async function findColumns(): Promise<Column[]> {
  const rows = (await sequelize.query(
    `SELECT table_name AS "table", column_name AS "column", data_type AS "type"
       FROM information_schema.columns
      WHERE table_schema = 'public' AND data_type IN ('text', 'character varying', 'json', 'jsonb', 'ARRAY')
        AND table_name <> 'SequelizeMeta'`,
    { type: QueryTypes.SELECT }
  )) as Column[];
  return rows;
}

/** SQL text of a column's value, whatever its type. */
const asText = (c: Column) => (c.type === "ARRAY" ? `array_to_string("${c.column}", ' ')` : `"${c.column}"::text`);

async function main(): Promise<void> {
  console.log(APPLY ? "== Taşıma (UYGULANIYOR) ==" : "== Taşıma (deneme: hiçbir şey değişmeyecek) ==");

  const missing = missingR2Settings();
  if (missing.length > 0) fail(`.env dosyasında şu R2 ayarları eksik: ${missing.join(", ")}`);
  const base = env.storage.r2.publicUrl;
  const client = createR2Client(env.storage.r2);

  /* 1. the local files ------------------------------------------------ */
  const names = (await fs.readdir(UPLOADS_DIR)).filter((name) => /^[A-Za-z0-9._-]+$/.test(name));
  const sizes = new Map<string, number>();
  for (const name of names) sizes.set(name, (await fs.stat(path.join(UPLOADS_DIR, name))).size);
  const totalBytes = [...sizes.values()].reduce((sum, size) => sum + size, 0);
  console.log(`\nYerel dosya: ${names.length} adet, ${mb(totalBytes)}`);

  /* 2. what the database refers to ------------------------------------ */
  const columns = await findColumns();
  const referenced = new Set<string>();
  const plan: { column: Column; rows: number }[] = [];
  for (const column of columns) {
    const text = asText(column);
    const [{ n }] = (await sequelize.query(`SELECT count(*)::int AS n FROM "${column.table}" WHERE ${text} LIKE '%${UPLOADS_PATH}%'`, { type: QueryTypes.SELECT })) as { n: number }[];
    if (n === 0) continue;
    plan.push({ column, rows: n });
    const values = (await sequelize.query(`SELECT ${text} AS v FROM "${column.table}" WHERE ${text} LIKE '%${UPLOADS_PATH}%'`, { type: QueryTypes.SELECT })) as { v: string }[];
    for (const { v } of values) for (const name of referencedUploadNames(v)) referenced.add(name);
  }
  console.log("\nVeritabanında yükleme adresi bulunan yerler:");
  for (const { column, rows } of plan) console.log(`  ${column.table}.${column.column}  (${rows} kayıt)`);
  const dangling = [...referenced].filter((name) => !sizes.has(name));
  const unreferenced = names.filter((name) => !referenced.has(name));
  console.log(`\nKayıtların başvurduğu dosya: ${referenced.size}`);
  if (dangling.length > 0) console.log(`  ! Diskte olmayan ${dangling.length} dosyaya başvuru var (adresleri yine de güncellenir, görseller zaten kırıktı):\n    ${dangling.join("\n    ")}`);
  console.log(`Hiçbir kayda bağlı olmayan dosya: ${unreferenced.length} (bunlar da taşınır; yetim olanları sonra temizleyebiliriz)`);

  /* 3. upload ---------------------------------------------------------- */
  let toUpload = 0;
  let uploaded = 0;
  let skipped = 0;
  const queue = [...names];
  async function worker(): Promise<void> {
    for (let name = queue.shift(); name !== undefined; name = queue.shift()) {
      const key = `uploads/${name}`;
      try {
        const head = await client.send(new HeadObjectCommand({ Bucket: env.storage.r2.bucket, Key: key }));
        if (head.ContentLength === sizes.get(name)) {
          skipped += 1;
          continue;
        }
      } catch {
        // not in the bucket yet
      }
      toUpload += 1;
      if (!APPLY) continue;
      const body = await fs.readFile(path.join(UPLOADS_DIR, name));
      await client.send(
        new PutObjectCommand({ Bucket: env.storage.r2.bucket, Key: key, Body: body, ContentType: contentTypeFor(name), CacheControl: "public, max-age=31536000, immutable" })
      );
      uploaded += 1;
      if (uploaded % 10 === 0) console.log(`  ...${uploaded} dosya yüklendi`);
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  console.log(`\nR2: ${skipped} dosya zaten var (atlandı), ${APPLY ? `${uploaded} dosya yüklendi` : `${toUpload} dosya yüklenecek`}`);

  if (!APPLY) {
    console.log("\nBu bir denemeydi. Gerçekten taşımak için:  npm run storage:migrate -- --apply\n");
    return;
  }

  /* 4. the public address must really answer before any address is rewritten --- */
  const sample = [...referenced].find((name) => sizes.has(name)) ?? names[0];
  if (sample) {
    const check = await fetch(`${base}${UPLOADS_PATH}${sample}`, { method: "HEAD" }).catch(() => null);
    if (!check || !check.ok) {
      fail(
        `Dosyalar yüklendi ama ${base}${UPLOADS_PATH}${sample} adresi açılmıyor (${check ? check.status : "bağlantı yok"}).\n` +
          `  Cloudflare panelinde bucket'ın Settings > Public access bölümünde "Public Development URL"i etkinleştirdiğinizden ve\n` +
          `  R2_PUBLIC_URL'in o adres olduğundan emin olun. Veritabanına dokunulmadı.`
      );
    }
    console.log(`Genel adres doğrulandı: ${base}${UPLOADS_PATH}${sample}`);
  }

  /* 5. rewrite the addresses, all or nothing -------------------------------- */
  const replacement = `${base}${UPLOADS_PATH}`;
  await sequelize.transaction(async (transaction) => {
    for (const { column } of plan) {
      const sub = (expr: string) => `regexp_replace(${expr}, '${UPLOAD_URL_PREFIX_PATTERN}', '${replacement}', 'g')`;
      let assignment: string;
      if (column.type === "ARRAY") assignment = `ARRAY(SELECT ${sub("item")} FROM unnest("${column.column}") AS item)`;
      else if (column.type === "jsonb") assignment = `${sub(`"${column.column}"::text`)}::jsonb`;
      else if (column.type === "json") assignment = `${sub(`"${column.column}"::text`)}::json`;
      else assignment = sub(`"${column.column}"`);
      const [, meta] = (await sequelize.query(`UPDATE "${column.table}" SET "${column.column}" = ${assignment} WHERE ${asText(column)} LIKE '%${UPLOADS_PATH}%'`, { transaction })) as [unknown, { rowCount?: number }];
      console.log(`  ${column.table}.${column.column}: ${meta?.rowCount ?? "?"} kayıt güncellendi`);
    }
  });

  /* 6. optional: free the disk ---------------------------------------------- */
  if (DELETE_LOCAL) {
    for (const name of names) await fs.unlink(path.join(UPLOADS_DIR, name)).catch(() => undefined);
    console.log(`\nYerel kopyalar silindi (${names.length} dosya).`);
  } else {
    console.log("\nYerel dosyalar yerinde duruyor (güvenlik için). Silmek isterseniz betiği --delete-local ile tekrar çalıştırın.");
  }
  console.log("\n✔ Taşıma tamamlandı. API'yi STORAGE_DRIVER=r2 ile çalıştırırsanız yeni yüklemeler de R2'ye gider.\n");
}

main()
  .catch((error) => {
    console.error("\n✖ Beklenmeyen hata:", error);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
