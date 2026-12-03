#!/usr/bin/env node
/**
 * Standalone zero-dependency Node web server for github-wrap.
 * Run locally via `npm start` or deploy to Railway / Render / Fly.io / VPS.
 */

import { createServer } from "node:http";
import { handleRequest } from "./web/app-handler.mjs";

const PORT = Number.parseInt(process.env.PORT || "3000", 10);
const HOST = process.env.HOST || "0.0.0.0";

const server = createServer((req, res) => {
  handleRequest(req, res);
});

server.listen(PORT, HOST, () => {
  console.log(`\n✨ github-wrap web app running at http://localhost:${PORT}`);
  console.log(`   Landing page:  http://localhost:${PORT}/`);
  console.log(`   Demo wrap:     http://localhost:${PORT}/demo`);
  console.log(`   Live profile:  http://localhost:${PORT}/u/<github-username>`);
  console.log(`   SVG Embed API: http://localhost:${PORT}/api/card?user=<username>&theme=bento&ratio=16x9\n`);
});
