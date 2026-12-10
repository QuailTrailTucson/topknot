// One place for Topknot's own contact details and address.
export const SUPPORT_EMAIL = "quailtrailtucson@gmail.com";
export const APP_URL = "https://app.topknottrades.com";

export function mailto(subject: string) {
  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}`;
}
