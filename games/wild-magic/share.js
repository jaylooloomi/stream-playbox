import { label } from "./seasons.js";

export function audienceLink(href, seed, challenge = false) {
  const url = new URL(href);
  url.username = url.password = url.search = url.hash = "";
  url.searchParams.set("seed", label(seed));
  if (challenge) url.searchParams.set("challenge", "stars");
  return url.href;
}

export function canScan(href) {
  const { protocol, hostname } = new URL(href);
  return (
    ["https:", "http:"].includes(protocol) &&
    !/(^|\.)localhost\.?$|^127\.|^0\.0\.0\.0$|^\[::1\]$/.test(hostname)
  );
}

export async function worldQR(link) {
  const { default: qrcode } = await import("qrcode-generator");
  const qr = qrcode(0, link.length > 140 ? "L" : "M");
  qr.addData(link);
  qr.make();
  return qr.createDataURL(8, 32);
}
