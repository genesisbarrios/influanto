import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/libs/next-auth";
import supabase, { mapUser } from "@/libs/supabase";
import { normalizeUrl, normalizeBandcampLink, normalizeLinkedInHandle, normalizeBeatStoreLink } from "@/libs/urls";

// Fields stored as full URLs (as opposed to bare handles like "instagram")
// that need a scheme so the profile page's href works when clicked.
const FULL_URL_FIELDS = new Set(["website", "facebook", "muso"]);

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const id = session.user.id;

  try {
    const formData = await req.formData();

    const { data: existing } = await supabase.from("users").select("id").eq("id", id).single();
    if (!existing) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const updates: Record<string, any> = {};

    // Avatars are uploaded client-side via the shared ImagePicker (Cloudinary
    // widget), so "image" here is already a secure_url string, not a file.
    const imageUrl = formData.get("image") as string | null;
    if (typeof imageUrl === "string" && imageUrl) {
      updates.image = imageUrl;
    }

    // Date of birth (private, optional): YYYY-MM-DD; empty clears it. The Terms
    // require users to be at least 13.
    const birthVal = formData.get("birthDate") as string | null;
    if (birthVal !== null) {
      const v = birthVal.trim();
      if (!v) {
        updates.birth_date = null;
      } else {
        const d = new Date(`${v}T00:00:00Z`);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || isNaN(d.getTime()) || d > new Date() || d.getUTCFullYear() < 1900) {
          return NextResponse.json({ error: "Please enter a valid date of birth." }, { status: 400 });
        }
        const now = new Date();
        let age = now.getUTCFullYear() - d.getUTCFullYear();
        if (now.getUTCMonth() < d.getUTCMonth() || (now.getUTCMonth() === d.getUTCMonth() && now.getUTCDate() < d.getUTCDate())) age--;
        if (age < 13) {
          return NextResponse.json({ error: "You must be at least 13 years old to use Influanto." }, { status: 400 });
        }
        updates.birth_date = v;
      }
    }

    // Meta Pixel ID: an empty value removes the pixel. Accepts the bare ID or a
    // pasted pixel snippet, and stores only the numeric ID.
    const pixelVal = formData.get("metaPixelId") as string | null;
    if (pixelVal !== null) {
      const trimmed = pixelVal.trim();
      const pixelId = trimmed.match(/\d{10,20}/)?.[0];
      if (trimmed && !pixelId) {
        return NextResponse.json({ error: "That doesn't look like a Meta Pixel ID (it should be a 15–16 digit number)." }, { status: 400 });
      }
      updates.meta_pixel_id = pixelId ?? null;
    }

    const textFields: [string, string][] = [
      ["metaCapiToken", "meta_capi_token"],
      ["name", "name"],
      ["username", "username"],
      ["email", "email"],
      ["location", "location"],
      ["website", "website"],
      ["bio", "bio"],
      ["etsy", "etsy"],
      ["instagram", "instagram"],
      ["twitter", "twitter"],
      ["facebook", "facebook"],
      ["linkedin", "linkedin"],
      ["youtube", "youtube"],
      ["bluesky", "bluesky"],
      ["upscrolled", "upscrolled"],
      ["tiktok", "tiktok"],
      ["github", "github"],
      ["patreon", "patreon"],
      ["substack", "substack"],
      ["telegram", "telegram"],
      ["discord", "discord"],
      ["spotify", "spotify"],
      ["appleMusic", "apple_music"],
      ["tidal", "tidal"],
      ["amazonMusic", "amazon_music"],
      ["soundcloud", "soundcloud"],
      ["deezer", "deezer"],
      ["pandora", "pandora"],
      ["youtubeMusic", "youtube_music"],
      ["bandcamp", "bandcamp"],
      ["muso", "muso"],
      ["beatstars", "beatstars"],
      ["airbit", "airbit"],
      ["traktrain", "traktrain"],
    ];

    for (const [formKey, dbKey] of textFields) {
      const val = formData.get(formKey) as string | null;
      if (val !== null && val !== "") {
        updates[dbKey] =
          formKey === "bandcamp" ? normalizeBandcampLink(val)
          : formKey === "beatstars" || formKey === "airbit" || formKey === "traktrain" ? normalizeBeatStoreLink(formKey, val)
          : formKey === "linkedin" ? normalizeLinkedInHandle(val)
          : FULL_URL_FIELDS.has(formKey) ? normalizeUrl(val)
          : val;
      }
    }

    const displayEmail = formData.get("displayEmail");
    if (displayEmail === "true") updates.display_email = true;
    else if (displayEmail === "false") updates.display_email = false;

    const onboardingSeen = formData.get("onboardingSeen");
    if (onboardingSeen === "true") updates.onboarding_seen = true;
    else if (onboardingSeen === "false") updates.onboarding_seen = false;

    const newsletterLimitBannerDismissed = formData.get("newsletterLimitBannerDismissed");
    if (newsletterLimitBannerDismissed === "true") updates.newsletter_limit_banner_dismissed = true;
    else if (newsletterLimitBannerDismissed === "false") updates.newsletter_limit_banner_dismissed = false;

    const newsletterStyle = formData.get("newsletterStyle") as string | null;
    if (newsletterStyle) {
      try { updates.newsletter_style = JSON.parse(newsletterStyle); } catch { /* ignore bad json */ }
    }

    // EPK link on the Link in Bio: one of the user's EPK pages, or a custom URL
    const epkLink = formData.get("epkLink") as string | null;
    if (epkLink) {
      try {
        const e = JSON.parse(epkLink);
        updates.epk_link = {
          enabled: !!e?.enabled,
          pageId: String(e?.pageId ?? "").trim(),
          url: e?.url ? normalizeUrl(String(e.url).trim()) : "",
        };
      } catch { /* ignore bad json */ }
    }

    const businessCard = formData.get("businessCard") as string | null;
    if (businessCard) {
      try { updates.business_card = JSON.parse(businessCard); } catch { /* ignore bad json */ }
    }

    const category = formData.get("category") as string | null;
    if (category !== null) {
      try {
        const parsed = JSON.parse(category);
        if (Array.isArray(parsed)) updates.category = parsed;
      } catch { /* ignore bad json */ }
    }

    const { data: updated, error } = await supabase
      .from("users")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ data: mapUser(updated) }, { status: 200 });
  } catch (error) {
    console.error("Error updating user:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
