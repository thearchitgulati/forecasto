// Renders the Forecasto "Horizon" icons with sharp: the sun on a horizon over
// charcoal ground, with its reflection fading into a list. Run: node scripts/make-icons.mjs
import sharp from "sharp";
import { writeFileSync } from "node:fs";

const defs = `
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF7EE"/><stop offset=".64" stop-color="#FFC497"/></linearGradient>
  <radialGradient id="glow" cx="50%" cy="64%" r="42%"><stop offset="0" stop-color="#FF8A4C" stop-opacity=".45"/><stop offset="1" stop-color="#FF8A4C" stop-opacity="0"/></radialGradient>
  <linearGradient id="sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFA35C"/><stop offset="1" stop-color="#EC4A18"/></linearGradient>
  <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2B2521"/><stop offset="1" stop-color="#141110"/></linearGradient>
  <linearGradient id="rim" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FF7A3A" stop-opacity="0"/><stop offset=".5" stop-color="#FF7A3A" stop-opacity=".9"/><stop offset="1" stop-color="#FF7A3A" stop-opacity="0"/></linearGradient>`;

/** Full-bleed square art on a 512 grid; the platform applies its own mask. */
const art = (bars = 3) => `
  <rect width="512" height="512" fill="url(#sky)"/>
  <rect width="512" height="512" fill="url(#glow)"/>
  <circle cx="256" cy="328" r="140" fill="url(#sun)"/>
  <rect y="328" width="512" height="184" fill="url(#ground)"/>
  <rect y="328" width="512" height="5" fill="url(#rim)"/>
  <rect x="170" y="366" width="172" height="22" rx="11" fill="#F26A2C"/>
  ${bars > 1 ? `<rect x="202" y="410" width="108" height="22" rx="11" fill="#F26A2C" opacity=".6"/>` : ""}
  ${bars > 2 ? `<rect x="230" y="454" width="52" height="22" rx="11" fill="#F26A2C" opacity=".32"/>` : ""}`;

const square = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>${defs}</defs>${inner}</svg>`;

/** Rounded tile for places that show the image as-is (browser tabs, the in-app mark). */
const tile = (bars) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>${defs}<clipPath id="t"><rect width="512" height="512" rx="115"/></clipPath></defs><g clip-path="url(#t)">${art(bars)}</g></svg>`;

const out = "public/icons";
const full = Buffer.from(square(art(3)));
await sharp(full).resize(512).png().toFile(`${out}/icon-512.png`);
await sharp(full).resize(192).png().toFile(`${out}/icon-192.png`);
await sharp(full).resize(180).png().toFile(`${out}/apple-touch-icon.png`);
// Maskable: the same art fits Android's 80% safe circle as drawn.
await sharp(full).resize(512).png().toFile(`${out}/icon-maskable-512.png`);
// Favicons: rounded, and one reflection bar so it stays crisp at 16 px.
await sharp(Buffer.from(tile(2))).resize(32).png().toFile(`${out}/favicon-32.png`);
await sharp(Buffer.from(tile(1))).resize(16).png().toFile(`${out}/favicon-16.png`);
writeFileSync(`${out}/favicon.svg`, tile(2));
// Classic /favicon.ico (16, 32, 48 PNG frames): crawlers and dashboards such as Vercel fetch it.
const frames = await Promise.all(
  [[16, 1], [32, 2], [48, 2]].map(async ([s, b]) => [s, await sharp(Buffer.from(tile(b))).resize(s).png().toBuffer()]),
);
const head = Buffer.alloc(6 + 16 * frames.length);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(frames.length, 4);
let offset = head.length;
frames.forEach(([s, png], i) => {
  const e = 6 + 16 * i;
  head.writeUInt8(s, e);
  head.writeUInt8(s, e + 1);
  head.writeUInt16LE(1, e + 4);
  head.writeUInt16LE(32, e + 6);
  head.writeUInt32LE(png.length, e + 8);
  head.writeUInt32LE(offset, e + 12);
  offset += png.length;
});
writeFileSync("public/favicon.ico", Buffer.concat([head, ...frames.map(([, png]) => png)]));
writeFileSync(`${out}/icon.svg`, square(art(3)));
console.log("icons written");
