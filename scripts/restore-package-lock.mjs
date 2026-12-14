import { readFile, writeFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";

const compressed = await readFile(new URL("../package-lock.json.gz", import.meta.url));
const lockText = gunzipSync(compressed).toString("utf8");
const lock = JSON.parse(lockText);
if (lock.name !== "where-to-next" || lock.lockfileVersion !== 3) {
  throw new Error("Committed npm lock archive is invalid or belongs to another project");
}
await writeFile(new URL("../package-lock.json", import.meta.url), lockText);
console.log("Restored package-lock.json from the committed lock archive.");
