/**
 * The company's social accounts, shown in the footer of every page. One
 * line per account; the order here is the order shown. Addresses carry no
 * tracking parameters. Nothing is loaded from these sites.
 */
export interface SocialAccount {
  id: string;
  /** The platform's own name, kept in Latin letters in both languages. */
  name: string;
  url: string;
}

export const SOCIAL: readonly SocialAccount[] = [
  { id: "instagram", name: "Instagram", url: "https://www.instagram.com/quotesdone.technologies" },
  { id: "linkedin", name: "LinkedIn", url: "https://www.linkedin.com/company/quotesdone/" },
  { id: "tiktok", name: "TikTok", url: "https://www.tiktok.com/@quotesdone.technologies" },
  { id: "youtube", name: "YouTube", url: "https://youtube.com/@quotesdone.technologies" },
  // A share address, as the owner sent it. Replace it with the page's own
  // address once the lead can open it.
  { id: "facebook", name: "Facebook", url: "https://www.facebook.com/share/1Bm84ttJGy/" },
  { id: "x", name: "X", url: "https://x.com/QuotesdoneUAE" },
];
