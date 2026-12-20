import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

export const baseUrl = process.env.UNBOUND_URL ?? "http://127.0.0.1:5178/";
const origin = new URL(baseUrl);
if (
  !["127.0.0.1", "[::1]", "localhost"].includes(origin.hostname) ||
  origin.protocol !== "http:"
) {
  throw new Error("Run the playtest against a local HTTP development server");
}
const output = resolve(process.env.UNBOUND_EVIDENCE ?? "artifacts/playtest");
mkdirSync(output, { recursive: true });
export const evidence = (name) => resolve(output, name);
