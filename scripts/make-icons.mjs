// Renders the Forecasto app icons (orange sun over a charcoal cloud on warm paper) with sharp.
import sharp from "sharp";
import { writeFileSync } from "node:fs";

const icon = (pad) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <radialGradient id="s" cx="38%" cy="35%" r="70%"><stop offset="0" stop-color="#FF8A4C"/><stop offset=".6" stop-color="#FF4D1F"/><stop offset="1" stop-color="#E63A12"/></radialGradient>
    <radialGradient id="g"><stop offset="0" stop-color="#FF5A26" stop-opacity=".35"/><stop offset="1" stop-color="#FF5A26" stop-opacity="0"/></radialGradient>
    <linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5B5152"/><stop offset="1" stop-color="#2E2829"/></linearGradient>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F8F1E9"/><stop offset="1" stop-color="#F1E2D3"/></linearGradient>
  </defs>
  <rect width="512" height="512" fill="url(#bg)"/>
  <g transform="translate(${pad} ${pad}) scale(${(512 - 2 * pad) / 512})">
    <circle cx="300" cy="210" r="170" fill="url(#g)"/>
    <circle cx="300" cy="210" r="112" fill="url(#s)"/>
    <path transform="translate(40 150) scale(5.4)" d="M14 46c-7 0-12-5-12-11s5-11 12-11c1-9 9-16 19-16 8 0 15 5 18 12 1 0 2-.2 3-.2 8 0 14 6 14 13.2S62 46 54 46z" fill="url(#c)"/>
  </g>
</svg>`;

const out = "public/icons";
const std = Buffer.from(icon(40));
const mask = Buffer.from(icon(110));
await sharp(std).resize(512).png().toFile(`${out}/icon-512.png`);
await sharp(std).resize(192).png().toFile(`${out}/icon-192.png`);
await sharp(std).resize(180).png().toFile(`${out}/apple-touch-icon.png`);
await sharp(mask).resize(512).png().toFile(`${out}/icon-maskable-512.png`);
await sharp(std).resize(32).png().toFile(`${out}/favicon-32.png`);
writeFileSync(`${out}/icon.svg`, icon(40));
console.log("icons written");
