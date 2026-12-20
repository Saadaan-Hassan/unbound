# UNBOUND

Read [the production prompt pack](../docs/UNBOUND_Production_Prompt_Pack.md), [gameplay contract](docs/gameplay-contract.md) and [progress ledger](docs/progress.md). The skills augment the pack. Explicit user instructions and project requirements take precedence. Work inside UNBOUND, keep Tiny Futures separate and wait for approval before starting another production prompt.

- Start major gameplay work with the project [router](.agents/skills/router/SKILL.md). Read only the task-relevant [skills](.agents/README.md), opening their checked-in SKILL.md files if discovery is unavailable. Inspect any referenced executable before running it. Keep iterations within the requested budget.
- Verify engine and framework APIs in the installed typings and matching official docs. Reuse maintained libraries when they fit. Preserve the TypeScript, Vite, Three.js and Rapier architecture unless the user approves a change. Use pnpm and the committed lockfile. Serve assets locally.
- Keep outcomes in the fixed-step simulation. Use stable IDs, typed commands and read-only development snapshots. Render, audio and animation present the state. Deliver UNBOUND as an explorable, interactive 3D supernatural sandbox with mechanics that can interact.
- Verify changed interactions using [the gameplay pipeline](docs/gameplay-quality.md) and normal input. Compilation is a build check. Establish starting conditions, observe a meaningful gameplay change and test failure or recovery. Capture evidence and distinguish verified behavior from assumptions in the progress ledger.
- Keep the Silent Valley as the default and the development court accessible via F2. Commit cohesive changes regularly. Keep generated test runs separate from committed evidence.
