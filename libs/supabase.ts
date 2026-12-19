import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl) throw new Error("NEXT_PUBLIC_SUPABASE_URL is not set");
if (!supabaseKey) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");

// Server-side client using service role key — bypasses RLS for API routes.
// Force no-store on every request so the Next.js App Router Data Cache never
// serves stale rows (public pages like /[slug] would otherwise show old data
// after an edit until revalidation).
const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { autoRefreshToken: false, persistSession: false },
  global: {
    fetch: (input: any, init: any = {}) => fetch(input, { ...init, cache: "no-store" }),
  },
});

export default supabase;

// Escape LIKE wildcards so a slug is matched literally by ilike()
const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

// Release page by URL slug, ignoring case — older pages kept mixed-case slugs
// (e.g. "GENESIS"), and address bars often lowercase what people type. Prefers
// an exact match so a case-only twin can never shadow the page that was linked.
export async function findReleasePageBySlug(slug: string, columns = "*"): Promise<{ data: any; error: any }> {
  // Route params can arrive URL-encoded or not; a stray "%" must not throw
  try { slug = decodeURIComponent(slug); } catch { /* already decoded */ }
  const exact = await supabase.from("release_pages").select(columns).eq("slug", slug).maybeSingle();
  if (exact.data || exact.error) return exact;
  return supabase.from("release_pages").select(columns).ilike("slug", escapeLike(slug)).limit(1).maybeSingle();
}

// ── Mappers: DB row (snake_case) → API response (camelCase) ──────────────────

export function mapUser(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    username: row.username,
    email: row.email,
    displayEmail: row.display_email,
    image: row.image,
    location: row.location,
    bio: row.bio,
    category: row.category ?? [],
    website: row.website,
    etsy: row.etsy,
    instagram: row.instagram,
    twitter: row.twitter,
    discord: row.discord,
    telegram: row.telegram,
    facebook: row.facebook,
    linkedin: row.linkedin,
    youtube: row.youtube,
    bluesky: row.bluesky,
    upscrolled: row.upscrolled,
    tiktok: row.tiktok,
    github: row.github,
    spotify: row.spotify,
    appleMusic: row.apple_music,
    tidal: row.tidal,
    amazonMusic: row.amazon_music,
    soundcloud: row.soundcloud,
    deezer: row.deezer,
    pandora: row.pandora,
    bandcamp: row.bandcamp,
    muso: row.muso,
    beatstars: row.beatstars,
    airbit: row.airbit,
    traktrain: row.traktrain,
    youtubeMusic: row.youtube_music,
    patreon: row.patreon,
    substack: row.substack,
    customerId: row.customer_id,
    priceId: row.price_id,
    hasAccess: row.has_access,
    printifyShopId: row.printify_shop_id,
    printifyConnected: row.printify_connected,
    printifyStoreUrl: row.printify_store_url,
    printifyStoreName: row.printify_store_name,
    printifyAccessToken: row.printify_access_token,
    printifyShopUrl: row.printify_shop_url,
    metaPixelId: row.meta_pixel_id,
    birthDate: row.birth_date ?? null, // private: never on public pages
    hasMetaCapiToken: !!row.meta_capi_token, // never expose the token itself
    newsletterStyle: row.newsletter_style ?? {},
    epkLink: row.epk_link ?? {}, // { enabled, pageId (one of their EPKs) | url (custom) }
    businessCard: row.business_card ?? {},
    onboardingSeen: row.onboarding_seen ?? false,
    newsletterLimitNotified: row.newsletter_limit_notified ?? false,
    newsletterLimitBannerDismissed: row.newsletter_limit_banner_dismissed ?? false,
  };
}

// For public pages (link in bio, release pages): drops tokens, billing ids and
// account state, and only includes the email when the artist chose to show it.
export function mapPublicUser(row: any) {
  const user = mapUser(row);
  if (!user) return null;
  const {
    customerId, priceId, printifyAccessToken, hasMetaCapiToken, birthDate,
    onboardingSeen, newsletterLimitNotified, newsletterLimitBannerDismissed,
    businessCard, ...rest
  } = user;
  return { ...rest, email: user.displayEmail ? user.email : undefined };
}

export function mapLinkInBio(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    bgColor: row.bg_color,
    textColor: row.text_color,
    linksColor: row.links_color,
    cardBgColor: row.card_bg_color,
    font: row.font,
    bgImage: row.bg_image,
    bgMode: row.bg_mode,
    bgImageCustom: row.bg_image_custom,
    patternId: row.pattern_id,
    patternFg: row.pattern_fg,
    patternBg: row.pattern_bg,
    patternOpacity: row.pattern_opacity,
    selectedProducts: row.selected_products ?? [],
    customMerchLinks: row.custom_merch_links ?? [],
    links: row.links ?? [],
    brandLogoUrl: row.brand_logo_url ?? null,
    newsletterEnabled: row.newsletter_enabled ?? false,
    newsletterFields: row.newsletter_fields ?? ["name", "email"],
    autoplayUrl: row.autoplay_url ?? "",
  };
}

export function mapReleasePage(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    slug: row.slug,
    image: row.image,
    description: row.description,
    video: row.video,
    links: row.links ?? [],
    bgColor: row.bg_color,
    textColor: row.text_color,
    linksColor: row.links_color,
    font: row.font,
    selectedProducts: row.selected_products ?? [],
    customMerchLinks: row.custom_merch_links ?? [],
    newsletterEnabled: row.newsletter_enabled ?? false,
    newsletterFields: row.newsletter_fields ?? ["name", "email"],
    brandLogoUrl: row.brand_logo_url ?? null,
    bgMode: row.bg_mode,
    bgImage: row.bg_image,
    bgImageCustom: row.bg_image_custom,
    patternId: row.pattern_id,
    patternFg: row.pattern_fg,
    patternBg: row.pattern_bg,
    patternOpacity: row.pattern_opacity,
    pageBgColor: row.page_bg_color,
    pageType: row.page_type === "epk" ? "epk" : "release",
    epk: row.epk ?? {},
  };
}

export function mapQRCodes(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    codes: row.codes ?? [],
  };
}

// Resolve a list of emails to the Supabase user ids that have an account.
export async function resolveUserIdsByEmails(emails: (string | undefined)[]): Promise<string[]> {
  const clean = Array.from(new Set(
    emails.map((e) => String(e ?? "").trim().toLowerCase())
      .filter((e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e))
  ));
  if (!clean.length) return [];
  const { data } = await supabase.from("users").select("id").in("email", clean);
  return (data ?? []).map((u: any) => u.id);
}

export function mapNewsletter(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title ?? "",
    subject: row.subject ?? "",
    template: row.template ?? "blank",
    image: row.image ?? "",
    description: row.description ?? "",
    links: row.links ?? [],
    bgColor: row.bg_color ?? "",
    textColor: row.text_color ?? "",
    linksColor: row.links_color ?? "",
    urlRedirect: row.url_redirect ?? "",
    newsletterEnabled: row.newsletter_enabled ?? false,
    html: row.html ?? "",
    status: row.status ?? "draft",
    sentCount: row.sent_count ?? 0,
    lastSentAt: row.last_sent_at ?? null,
    createdAt: row.created_at ?? null,
  };
}

// Shared by the outreach save routes (POST/PUT) and the send route, so the
// stored HTML preview and the actually-sent email always show the same
// artist name, photo, and social links instead of a generic fallback.
export async function getNewsletterSenderInfo(userId: string) {
  const { data: sender } = await supabase
    .from("users")
    .select("name, email, username, image, instagram, twitter, facebook, youtube, tiktok, spotify, soundcloud, youtube_music, website")
    .eq("id", userId)
    .single();

  return {
    senderName: sender?.name || "An artist",
    senderEmail: sender?.email || undefined,
    username: sender?.username || undefined,
    artistImage: sender?.image || undefined,
    socials: {
      instagram: sender?.instagram || undefined,
      twitter: sender?.twitter || undefined,
      facebook: sender?.facebook || undefined,
      youtube: sender?.youtube || undefined,
      tiktok: sender?.tiktok || undefined,
      spotify: sender?.spotify || undefined,
      soundcloud: sender?.soundcloud || undefined,
      youtubeMusic: sender?.youtube_music || undefined,
      website: sender?.website || undefined,
    },
  };
}

export function mapOutreachContact(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name ?? "",
    email: row.email ?? "",
    phone: row.phone ?? "",
    instagram: row.instagram ?? "",
    tiktok: row.tiktok ?? "",
    source: row.source ?? "manual",
    createdAt: row.created_at ?? null,
  };
}

export function mapCrosspost(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    kind: row.kind ?? "image",
    media: row.media ?? [],
    caption: row.caption ?? "",
    platforms: row.platforms ?? [],
    settings: row.settings ?? {},
    status: row.status ?? "draft",
    results: row.results ?? {},
    createdAt: row.created_at ?? null,
  };
}

export function mapCrosspostAccount(row: any) {
  if (!row) return null;
  // Never expose stored credentials to the client.
  return {
    id: row.id,
    userId: row.user_id,
    platform: row.platform,
    handle: row.handle ?? "",
    connected: row.connected ?? false,
    createdAt: row.created_at ?? null,
  };
}
