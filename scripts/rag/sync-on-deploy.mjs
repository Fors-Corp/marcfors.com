/**
 * After a production build on Vercel, sync the Ask index with what is being
 * deployed. Previews and local builds share the production table or have none,
 * so they skip. A failed sync keeps the previous index and never fails the
 * deploy: the site matters more than the chat.
 */
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

export function shouldSync(env) {
  if (env.VERCEL_ENV !== "production") return false;
  return Boolean(env.DATABASE_URL?.trim() || env.POSTGRES_URL?.trim());
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  if (!shouldSync(process.env)) {
    console.log("ask index: skipped (not a production deploy with a database)");
  } else {
    const run = spawnSync("npx", ["tsx", "scripts/rag/seed.ts"], {
      stdio: "inherit",
      timeout: 5 * 60_000,
    });
    if (run.status !== 0) {
      console.error("ask index: sync FAILED, the previous index stays. Run npm run rag:seed.");
    }
  }
}
