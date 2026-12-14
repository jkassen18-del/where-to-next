import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const target = process.argv[2];

if (target !== "staging" && target !== "production") {
  console.error("Usage: node scripts/configure-worker-deployment.mjs <staging|production>");
  process.exit(2);
}

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return walk(fullPath);
    return entry.name === "wrangler.json" ? [fullPath] : [];
  }));
  return nested.flat();
}

const source = JSON.parse(await readFile(path.join(root, "wrangler.jsonc"), "utf8"));
if (!source.account_id) throw new Error("Cloudflare account_id is required in wrangler.jsonc");
const environment = source.env?.[target];
if (!environment?.name || !Array.isArray(environment.d1_databases) || environment.d1_databases.length !== 1) {
  throw new Error(`Missing or invalid ${target} Worker/D1 configuration in wrangler.jsonc`);
}

const generatedConfigs = await walk(path.join(root, "dist"));
if (generatedConfigs.length !== 1) {
  throw new Error(`Expected exactly one generated Worker wrangler.json in dist; found ${generatedConfigs.length}`);
}

const configPath = generatedConfigs[0];
const generated = JSON.parse(await readFile(configPath, "utf8"));
generated.name = environment.name;
generated.vars = { ...(generated.vars || {}), ...(environment.vars || {}) };
// Migration paths are used by the source config during the explicit D1
// migration step. The packaged deployment config only needs the D1 binding.
generated.d1_databases = environment.d1_databases.map(({ binding, database_name, database_id }) => ({
  binding, database_name, database_id
}));
generated.routes = environment.routes;
generated.workers_dev = environment.workers_dev ?? false;
generated.preview_urls = environment.preview_urls ?? false;
generated.account_id = source.account_id;
generated.observability = source.observability;

if (generated.d1_databases[0].binding !== "DB" ||
    generated.d1_databases[0].database_id !== environment.d1_databases[0].database_id) {
  throw new Error(`D1 binding validation failed for ${target}`);
}
if (generated.vars.APP_ENV !== target) {
  throw new Error(`APP_ENV mismatch: expected ${target}, got ${generated.vars.APP_ENV}`);
}
if (!Array.isArray(generated.routes) || generated.routes.length !== 1 || generated.routes[0].custom_domain !== true) {
  throw new Error(`Custom-domain route validation failed for ${target}`);
}
if (!generated.assets || !generated.main) {
  throw new Error("Generated Wrangler config is missing the Worker entry or Static Assets config");
}

await writeFile(configPath, JSON.stringify(generated, null, 2) + "\n");
console.log(path.relative(root, configPath));
