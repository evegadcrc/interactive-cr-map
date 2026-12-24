/** Set NEXT_PUBLIC_SITE_URL once there is a domain. Until then search engines are told to stay out. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
export const IS_PUBLIC = Boolean(process.env.NEXT_PUBLIC_SITE_URL);
