import { load } from "cheerio";
import { parseFighterProfile } from "./fighter-profile";

export function parseAdminFighterProfile(html: string, expectedName: string) {
  const profile: ReturnType<typeof parseFighterProfile> & { imageUrl?: string } = parseFighterProfile(html, expectedName);
  const page = load(html);
  const portrait = page("img.hero-profile__image").first().attr("src");
  if (portrait) {
    try {
      const url = new URL(portrait, "https://www.ufc.com");
      if (url.protocol === "https:" && ["ufc.com", "www.ufc.com", "media.ufc.tv"].includes(url.hostname)) profile.imageUrl = url.toString();
    } catch { /* Preserve the existing portrait when the source is incomplete. */ }
  }
  return profile;
}
