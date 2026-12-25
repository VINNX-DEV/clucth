import { spawn } from "node:child_process";

const procs = [
  spawn("npm", ["run", "dev:api"], { stdio: "inherit", shell: true }),
  spawn("npm", ["run", "dev"], { stdio: "inherit", shell: true }),
];

const stop = () => { for (const p of procs) try { p.kill(); } catch {} process.exit(); };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
