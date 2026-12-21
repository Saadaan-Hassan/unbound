import { spawn } from "node:child_process";
import { createWriteStream } from "node:fs";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { once } from "node:events";
import { resolve } from "node:path";
import { createServer } from "vite";

const output = resolve("artifacts/playtest");
await mkdir(output, { recursive: true });
const directory = await mkdtemp(resolve(output, "run-"));
const report = {
  platform: process.platform,
  architecture: process.arch,
  node: process.version,
  runs: [],
};
const server = await createServer({
  configFile: false,
  server: {
    host: "127.0.0.1",
    hmr: false,
    watch: null,
    port: 0,
    strictPort: true,
  },
});
try {
  await server.listen();
  const address = server.httpServer.address();
  if (!address || typeof address === "string")
    throw new Error("No local Vite address");
  const url = `http://127.0.0.1:${address.port}/`;
  console.log("Game at", url, "Evidence in", directory);
  for (const script of [
    "street",
    "responsiveness",
    "presentation",
    "browser",
    "dialogue",
    "residents",
    "orchard",
    "work",
    "ridge",
    "bridge",
    "transfer",
    "valley",
  ]) {
    const started = performance.now();
    const log = createWriteStream(resolve(directory, script + ".log"));
    const child = spawn(process.execPath, [`test/${script}.mjs`], {
      env: { ...process.env, UNBOUND_URL: url, UNBOUND_EVIDENCE: directory },
      stdio: ["ignore", "pipe", "pipe"],
    });
    for (const [stream, terminal] of [
      [child.stdout, process.stdout],
      [child.stderr, process.stderr],
    ]) {
      stream.pipe(log, { end: false });
      stream.pipe(terminal, { end: false });
    }
    let exitCode, signal;
    try {
      [exitCode, signal] = await once(child, "close");
    } finally {
      const finished = once(log, "finish");
      log.end();
      await finished;
    }
    report.runs.push({
      script,
      exitCode,
      signal,
      seconds: (performance.now() - started) / 1000,
    });
    if (exitCode !== 0) process.exitCode = 1;
  }
} finally {
  await server.close();
  await writeFile(
    resolve(directory, "summary.json"),
    JSON.stringify(report, null, 2) + "\n",
  );
  console.log("Playtest results in", directory);
}
