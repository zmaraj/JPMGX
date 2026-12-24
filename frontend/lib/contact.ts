/**
 * Published contact details for AGX Technologies.
 *
 * Kept in one place so the contact page, the footer and anywhere else that needs
 * them cannot drift apart. These are real, published details: changing them here
 * changes them everywhere they appear.
 */
export const CONTACT = {
  name: "Dilip Maraj",
  role: "Founder, AGX Technologies",
  email: "dmaraj12@yahoo.com",
  /** Digits only, for the tel: link. */
  phoneE164: "+16786449494",
  /** As displayed to a reader. */
  phoneDisplay: "(678) 644-9494",
} as const;

/** `mailto:` link, optionally with a subject line already filled in. */
export function mailto(subject?: string): string {
  return subject
    ? `mailto:${CONTACT.email}?subject=${encodeURIComponent(subject)}`
    : `mailto:${CONTACT.email}`;
}
