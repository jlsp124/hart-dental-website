export const SITE = {
  name: "Hart Dental",
  alternateName: "Hart Dental Centre",
  origin: "https://www.hartdental.ca",
  phoneDisplay: "250-962-5351",
  phoneHref: "tel:+12509625351",
  email: "info@hartdental.ca",
  address: {
    street: "3644 Austin Road W",
    locality: "Prince George",
    region: "BC",
    postalCode: "V2K 2H6",
    country: "Canada"
  },
  geo: {
    latitude: 53.9896046,
    longitude: -122.7879965
  },
  directionsUrl:
    "https://www.google.com/maps/dir/?api=1&destination=Hart+Dental%2C+3644+Austin+Road+W%2C+Prince+George%2C+BC+V2K+2H6",
  googleReviewUrl:
    "https://www.google.com/maps?cid=14887823497644827112",
  facebookUrl: "https://www.facebook.com/HartDental/",
  instagramUrl: "https://www.instagram.com/hart_dental/"
} as const;

export const HOURS = [
  { day: "Monday", shortDay: "Mon", opens: "09:00", closes: "17:00", display: "9:00 a.m.–5:00 p.m." },
  { day: "Tuesday", shortDay: "Tue", opens: "09:00", closes: "17:00", display: "9:00 a.m.–5:00 p.m." },
  { day: "Wednesday", shortDay: "Wed", opens: "08:00", closes: "18:00", display: "8:00 a.m.–6:00 p.m." },
  { day: "Thursday", shortDay: "Thu", opens: "08:00", closes: "18:00", display: "8:00 a.m.–6:00 p.m." },
  { day: "Friday", shortDay: "Fri", opens: "09:00", closes: "16:00", display: "9:00 a.m.–4:00 p.m." },
  { day: "Saturday", shortDay: "Sat", opens: "09:00", closes: "15:00", display: "9:00 a.m.–3:00 p.m." },
  { day: "Sunday", shortDay: "Sun", opens: null, closes: null, display: "Closed" }
] as const;

export const PRIMARY_NAV = [
  { href: "/services", label: "Services" },
  { href: "/become-patient", label: "New patients" },
  { href: "/about-us", label: "About Hart Dental" },
  { href: "/our-team", label: "Meet the team" },
  { href: "/hart-dental-reviews", label: "Patient reviews" },
  { href: "/contact-us", label: "Contact" }
] as const;

export const CORE_ROUTES = [
  "/",
  "/services",
  "/become-patient",
  "/about-us",
  "/our-team",
  "/hart-dental-reviews",
  "/contact-us",
  "/privacy-policy",
  "/sitemap"
] as const;

export function absoluteUrl(path = "/") {
  const normalized = path === "/" ? "/" : `/${path.replace(/^\/+|\/+$/g, "")}`;
  return new URL(normalized, SITE.origin).toString().replace(/\/$/, normalized === "/" ? "/" : "");
}

export function sitePath(path = "/") {
  if (!path.startsWith("/")) return path;
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  // GitHub Pages serves directory indexes. Skip its extra redirect on a
  // treatment click without changing production or canonical paths.
  if (base === "/hart-dental-website" && /^\/services(?:\/[\w-]+)?$/.test(path)) {
    return `${base}${path}/`;
  }
  return `${base}${path}` || "/";
}

export function addressInline() {
  const { street, locality, region, postalCode } = SITE.address;
  return `${street}, ${locality}, ${region} ${postalCode}`;
}
