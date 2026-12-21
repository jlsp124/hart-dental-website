import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const origin = "https://www.hartdental.ca";
const previewBase = (process.env.PUBLIC_BASE_PATH || "").replace(/\/$/, "");
const serviceSlugs = [
  "childrens-dentistry-prince-george",
  "cosmetic-dentistry-prince-george",
  "dental-emergencies-prince-george",
  "dental-implants-prince-george",
  "dental-restoration-prince-george",
  "endodontics-prince-george",
  "oral-hygienecleaning-prince-george",
  "orthodontics-invisalign-prince-george",
  "periodontics-prince-george",
  "sedation-dentistry-prince-george",
  "sports-guards-prince-george",
  "teeth-whitening-prince-george",
  "tmj-prince-george",
  "wisdom-teeth-removal-prince-george"
];
const routes = [
  "/", "/about-us", "/become-patient", "/contact-us", "/hart-dental-reviews", "/our-team",
  "/privacy-policy", "/services", "/sitemap", ...serviceSlugs.map((slug) => `/services/${slug}`)
];
const failures = [];
const titles = new Map();
const descriptions = new Map();

const fail = (message) => failures.push(message);
const routeFile = (route) => route === "/" ? path.join(dist, "index.html") : path.join(dist, route.slice(1), "index.html");
const exists = async (file) => { try { return (await stat(file)).isFile(); } catch { return false; } };
const decode = (value) => value.replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"');
const tagText = (html, tag) => decode(html.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i"))?.[1]?.replace(/<[^>]+>/g, "").trim() || "");
const attr = (tag, name) => decode(tag.match(new RegExp(`\\s${name}=["']([^"']+)["']`, "i"))?.[1] || "");

for (const route of routes) {
  const file = routeFile(route);
  if (!(await exists(file))) { fail(`${route}: missing built HTML`); continue; }
  const html = await readFile(file, "utf8");
  if (/Edward\s*Walker|edward-walker|Gary\s*(?:\+|&nbsp;)?\s*Sidhu|gary-sidhu/i.test(html)) fail(`${route}: departed dentist remains in page content or structured data`);
  const title = tagText(html, "title");
  const descriptionTag = html.match(/<meta\s+[^>]*name=["']description["'][^>]*>/i)?.[0] || "";
  const description = attr(descriptionTag, "content");
  const canonicalTag = html.match(/<link\s+[^>]*rel=["']canonical["'][^>]*>/i)?.[0] || "";
  const canonical = attr(canonicalTag, "href");
  const robotsTag = html.match(/<meta\s+[^>]*name=["']robots["'][^>]*>/i)?.[0] || "";
  const robots = attr(robotsTag, "content");
  const cardHost = previewBase === "/hart-dental-website" && process.env.EXPECT_INDEXABLE !== "1"
    ? `https://jlsp124.github.io${previewBase}` : origin;
  for (const key of ["og:image", "twitter:image"]) {
    if (!html.includes(`"${key}" content="${cardHost}/og-hart-dental.jpg"`)) fail(`${route}: incorrect ${key} URL`);
  }
  if (!html.includes(`"og:url" content="${cardHost}${route}"`)) fail(`${route}: incorrect sharing URL`);
  const expectedCanonical = route === "/" ? `${origin}/` : `${origin}${route}`;
  const h1Count = (html.match(/<h1(?:\s|>)/gi) || []).length;

  if (!title || title.length < 15 || title.length > 70) fail(`${route}: title length is ${title.length}`);
  if (!description || description.length < 70 || description.length > 175) fail(`${route}: meta description length is ${description.length}`);
  if (canonical !== expectedCanonical) fail(`${route}: canonical is ${canonical || "missing"}; expected ${expectedCanonical}`);
  if (h1Count !== 1) fail(`${route}: expected one H1, found ${h1Count}`);
  if (process.env.EXPECT_INDEXABLE === "1") {
    if (!robots.includes("index, follow") || robots.includes("noindex")) fail(`${route}: production build is not indexable`);
  } else if (!robots.includes("noindex")) fail(`${route}: preview build is missing noindex`);

  if (titles.has(title)) fail(`${route}: duplicate title also used by ${titles.get(title)}`); else titles.set(title, route);
  if (descriptions.has(description)) fail(`${route}: duplicate description also used by ${descriptions.get(description)}`); else descriptions.set(description, route);

  for (const image of html.matchAll(/<img\b[^>]*>/gi)) {
    // Astro serializes an empty alt="" on decorative images as a bare alt attribute.
    if (!/\salt(?:="[^"]*"|='[^']*')?(?=\s|\/?>)/i.test(image[0])) fail(`${route}: image missing alt attribute`);
  }

  const graph = [];
  for (const script of html.matchAll(/<script\s+[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const data = JSON.parse(script[1]);
      graph.push(...data["@graph"]);
      const serialized = JSON.stringify(data);
      if (/"aggregateRating"|"review"|"priceCurrency"/.test(serialized)) fail(`${route}: unsupported review or pricing schema found`);
      if (!serialized.includes('"@context":"https://schema.org"')) fail(`${route}: schema context is missing or incorrect`);
    } catch { fail(`${route}: invalid JSON-LD`); }
  }

  const business = graph.find(item => item["@id"] === `${origin}/#dentist`);
  const page = graph.find(item => item["@id"] === `${expectedCanonical}#webpage`);
  if (!business || business.openingHoursSpecification?.length !== 6 || business.address?.addressLocality !== "Prince George") {
    fail(`${route}: incomplete office information`);
  }
  if (!page || page.url !== canonical || page.about?.["@id"] !== business?.["@id"]) fail(`${route}: missing page or clinic reference`);
  if (route === "/our-team") {
    const people = graph.filter(item => item["@type"] === "Person");
    const verified = ["Dr. Jas Pahal", "Dr. Logan Ozcan"];
    if (people.length !== verified.length || business?.employee?.length !== people.length ||
        !verified.every(name => people.some(person => person.name === name)) ||
        !html.includes('id="dr-mandy"') || !html.includes("Portrait of Mandy, hygienist")) {
      fail("team: check the dentist roster and distinct Mandy profiles");
    }
    for (const person of people) {
      if (!business?.employee?.some(ref => ref["@id"] === person["@id"]) || !html.includes(`id="${new URL(person.url).hash.slice(1)}"`)) {
        fail(`team: missing dentist link for ${person.name}`);
      }
      if (person.name === "Dr. Jas Pahal" && !person.image) fail("team: missing Dr. Pahal’s photo");
      if (person.image && !await exists(path.join(dist, new URL(person.image).pathname))) fail(`team: missing portrait for ${person.name}`);
    }
  }
  if (route === "/services") {
    const list = graph.find(item => item["@type"] === "ItemList");
    const listed = list?.itemListElement?.map(item => item.url) || [];
    if (serviceSlugs.some(slug => !listed.includes(`${origin}/services/${slug}`))) fail("directory: missing service in structured data");
  }
  if (route.startsWith("/services/")) {
    const service = graph.find(item => item["@type"] === "Service");
    if (!service || service.provider?.["@id"] !== business?.["@id"] || page?.mainEntity?.["@id"] !== service["@id"]) {
      fail(`${route}: service, page and clinic must be linked`);
    }
  }
  if (route === "/become-patient" || route.startsWith("/services/")) {
    const questions = graph.find(item => item["@type"] === "FAQPage")?.mainEntity || [];
    const content = decode(html.split("<main ")[1]?.split("</main>")[0].replace(/<[^>]*>/g, "") || "");
    if (!questions.length || questions.some(q => !content.includes(q.name) || !content.includes(q.acceptedAnswer.text))) {
      fail(`${route}: check the visible questions and answers against the structured data`);
    }
  }

  const links = [...html.matchAll(/<(?:a|link)\b[^>]*\shref=["']([^"']+)["']/gi), ...html.matchAll(/<(?:img|script)\b[^>]*\ssrc=["']([^"']+)["']/gi)];
  for (const match of links) {
    const [raw, fragment] = decode(match[1]).split("#");
    if (!raw && fragment && !html.includes(`id="${fragment}"`)) fail(`${route}: missing fragment #${fragment}`);
    const reference = raw.split("?")[0];
    if (!reference || reference.startsWith("http") || reference.startsWith("mailto:") || reference.startsWith("tel:") || reference.startsWith("data:")) continue;
    let normalized = reference.startsWith("/") ? reference : new URL(reference, `${origin}${route.endsWith("/") ? route : `${route}/`}`).pathname;
    if (previewBase && normalized === previewBase) normalized = "/";
    else if (previewBase && normalized.startsWith(`${previewBase}/`)) normalized = normalized.slice(previewBase.length);
    if (normalized.startsWith("/api/")) continue;
    const target = path.extname(normalized)
      ? path.join(dist, normalized.slice(1))
      : normalized === "/" ? path.join(dist, "index.html") : path.join(dist, normalized.slice(1), "index.html");
    if (!(await exists(target))) fail(`${route}: broken internal reference ${reference}`);
    else if (fragment && !(await readFile(target, "utf8")).includes(`id="${fragment}"`)) fail(`${route}: missing destination ${reference}#${fragment}`);
  }

  if (/href=["']\/(?:node\/1|dental-videos)/i.test(html)) fail(`${route}: internal link points at a redirecting URL`);
}

const sitemap = await readFile(path.join(dist, "sitemap.xml"), "utf8");
const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
if (new Set(sitemapUrls).size !== sitemapUrls.length) fail("sitemap: duplicate URLs");
if (sitemapUrls.length !== routes.length) fail(`sitemap: expected ${routes.length} URLs, found ${sitemapUrls.length}`);
for (const route of routes) {
  const expected = route === "/" ? `${origin}/` : `${origin}${route}`;
  if (!sitemapUrls.includes(expected)) fail(`sitemap: missing ${expected}`);
}

const manifest = JSON.parse(await readFile(path.join(dist, "site.webmanifest"), "utf8"));
for (const icon of manifest.icons || []) {
  const iconPath = previewBase && icon.src.startsWith(`${previewBase}/`) ? icon.src.slice(previewBase.length) : icon.src;
  if (!(await exists(path.join(dist, iconPath.replace(/^\//, ""))))) fail(`manifest: missing icon ${icon.src}`);
}
const homepage = await readFile(routeFile("/"), "utf8");
if (!await exists(path.join(dist, "og-hart-dental.jpg"))) fail("missing social image");
if (tagText(homepage, "title") !== "Prince George Dentist | Hart Dental") fail("homepage: legacy search title changed");
if (!homepage.includes(`${previewBase}/favicon.png`)) fail("homepage: official favicon is missing");
for (const legacy of ["/node/1", "/dental-videos"]) {
  if (sitemapUrls.includes(`${origin}${legacy}`)) fail(`sitemap: includes redirecting route ${legacy}`);
}

const robots = await readFile(path.join(dist, "robots.txt"), "utf8");
if (process.env.EXPECT_INDEXABLE === "1") {
  if (!robots.includes("Allow: /") || !robots.includes(`${origin}/sitemap.xml`)) fail("robots.txt: production directives are incomplete");
} else if (!robots.includes("Disallow: /")) fail("robots.txt: preview is not blocked");

const redirects = await readFile(path.join(dist, "_redirects"), "utf8");
for (const expected of ["/node/1 / 301", "/dental-videos /services 301", "/dental-videos/* /services 301"]) {
  if (!redirects.split(/\r?\n/).includes(expected)) fail(`redirects: missing ${expected}`);
}

if (failures.length) {
  console.error(`SEO regression check failed (${failures.length}):\n- ${failures.join("\n- ")}`);
  process.exit(1);
}

console.log(`SEO regression check passed: ${routes.length} preserved routes, unique metadata, canonicals, H1s, schema, links, sitemap, robots and redirects.`);
