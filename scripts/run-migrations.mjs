import pg from 'pg';
import fs from 'fs';
const { Client } = pg;

// Connection string comes from the environment (DATABASE_URL), loaded from
// .env.local if present. Never hard-code credentials here; this repo is public.
if (!process.env.DATABASE_URL && fs.existsSync('.env.local')) {
  for (const line of fs.readFileSync('.env.local', 'utf8').split('\n')) {
    const m = line.match(/^\s*DATABASE_URL\s*=\s*(.+?)\s*$/);
    if (m) process.env.DATABASE_URL = m[1].replace(/^["']|["']$/g, '');
  }
}
if (!process.env.DATABASE_URL) {
  console.error('Set DATABASE_URL (Supabase → Settings → Database → Connection string) in .env.local');
  process.exit(1);
}

const client = new Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

const migrations = [
  // tracks whether the day-1/2 onboarding welcome email has gone out
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS welcome_email_sent_at TIMESTAMPTZ`,

  // tracks whether the user has dismissed the first-run dashboard onboarding popup
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS onboarding_seen BOOLEAN DEFAULT FALSE`,

  // one-time backfill: accounts that already existed before this feature shipped
  // are not "new signups" and should never see the welcome popup. Scoped to a
  // fixed cutoff so it stays a no-op for every account created afterward, safe
  // to leave here permanently.
  `UPDATE users SET onboarding_seen = TRUE WHERE onboarding_seen = FALSE AND created_at < '2026-08-20T00:00:00Z'`,

  // brand logo for link-in-bio
  `ALTER TABLE link_in_bio ADD COLUMN IF NOT EXISTS brand_logo_url TEXT`,

  // split sheet signers (in case not yet run)
  `CREATE TABLE IF NOT EXISTS split_sheet_signers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    split_sheet_id UUID NOT NULL REFERENCES split_sheets(id) ON DELETE CASCADE,
    token UUID NOT NULL UNIQUE DEFAULT gen_random_uuid(),
    contributor_name TEXT NOT NULL DEFAULT '',
    contributor_email TEXT NOT NULL DEFAULT '',
    signed_at TIMESTAMPTZ,
    signature_data TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(split_sheet_id, contributor_email)
  )`,

  // meta pixel for users (in case not yet run)
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS meta_pixel_id TEXT`,

  // release page visits (in case not yet run)
  `CREATE TABLE IF NOT EXISTS release_page_visits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    release_page_id UUID NOT NULL REFERENCES release_pages(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    country TEXT DEFAULT 'Unknown',
    country_code TEXT DEFAULT '',
    city TEXT DEFAULT '',
    device TEXT DEFAULT 'unknown',
    browser TEXT DEFAULT 'Other',
    os TEXT DEFAULT 'Other',
    referrer TEXT DEFAULT 'Direct',
    created_at TIMESTAMPTZ DEFAULT NOW()
  )`,

  // split sheets (in case not yet run)
  `CREATE TABLE IF NOT EXISTS split_sheets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL DEFAULT '',
    date TEXT DEFAULT '',
    artists TEXT DEFAULT '',
    state_country TEXT DEFAULT '',
    contributors JSONB DEFAULT '[]',
    publishing JSONB DEFAULT '[]',
    status TEXT DEFAULT 'draft',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
  )`,

  // newsletter-signup toggle for outreach campaigns, mirroring release pages —
  // links out to the artist's existing hosted signup page (its fields are
  // configured on Link in Bio, not per-campaign, so no fields column here)
  `ALTER TABLE newsletters ADD COLUMN IF NOT EXISTS newsletter_enabled BOOLEAN DEFAULT FALSE`,

  // collaborator contacts (in case not yet run)
  `CREATE TABLE IF NOT EXISTS collaborator_contacts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    role TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
  )`,

  // digital business card settings (display name, background color, avatar override)
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS business_card JSONB DEFAULT '{}'::jsonb`,

  // custom merch links — lets users list their own merch (e.g. a store not on Printify)
  // as simple {name, url} entries, alongside or instead of connected Printify products
  `ALTER TABLE release_pages ADD COLUMN IF NOT EXISTS custom_merch_links JSONB DEFAULT '[]'::jsonb`,
  `ALTER TABLE link_in_bio ADD COLUMN IF NOT EXISTS custom_merch_links JSONB DEFAULT '[]'::jsonb`,

  // profile category tags — the dashboard Profile editor and /api/user route have
  // sent this on every save since the category-tags feature shipped, but the
  // column was never actually created, so every profile save (not just avatar
  // updates) has been failing with a 500 since then.
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS category TEXT[] DEFAULT '{}'`,

  // free-plan newsletter subscriber cap (50 outreach_contacts) — tracks whether
  // we've already emailed the artist about hitting the cap (so it only sends
  // once) and whether they've dismissed the dashboard banner about it.
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS newsletter_limit_notified BOOLEAN DEFAULT FALSE`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS newsletter_limit_banner_dismissed BOOLEAN DEFAULT FALSE`,

  // release_pages.name is now a free-form song title (spaces, punctuation
  // allowed) instead of doubling as the page's URL slug. Split that out into
  // its own unique, URL-safe slug column, backfilled from the existing name
  // (already URL-safe for every current row under the old validation rules).
  `ALTER TABLE release_pages ADD COLUMN IF NOT EXISTS slug TEXT`,
  `UPDATE release_pages SET slug = name WHERE slug IS NULL`,
  `ALTER TABLE release_pages ALTER COLUMN slug SET NOT NULL`,
  `ALTER TABLE release_pages DROP CONSTRAINT IF EXISTS release_pages_name_key`,
  `ALTER TABLE release_pages ADD CONSTRAINT release_pages_slug_key UNIQUE (slug)`,

  // split sheet publishing details remembered per collaborator contact, so
  // picking a saved contact on a new sheet also fills their publishing row
  `ALTER TABLE collaborator_contacts ADD COLUMN IF NOT EXISTS publisher TEXT DEFAULT ''`,
  `ALTER TABLE collaborator_contacts ADD COLUMN IF NOT EXISTS publishing_percent TEXT DEFAULT ''`,
  // writer IPI, PRO and publisher IPI per collaborator (split sheet publishing details)
  `ALTER TABLE collaborator_contacts ADD COLUMN IF NOT EXISTS ipi TEXT DEFAULT ''`,
  `ALTER TABLE collaborator_contacts ADD COLUMN IF NOT EXISTS pro TEXT DEFAULT ''`,
  `ALTER TABLE collaborator_contacts ADD COLUMN IF NOT EXISTS publisher_ipi TEXT DEFAULT ''`,

  // release pages can be an electronic press kit (page_type 'epk') with its
  // EPK content (bio, venues, gallery, press quotes, ...) in one JSON column
  `ALTER TABLE release_pages ADD COLUMN IF NOT EXISTS page_type TEXT DEFAULT 'release'`,
  `ALTER TABLE release_pages ADD COLUMN IF NOT EXISTS epk JSONB DEFAULT '{}'::jsonb`,

  // link-in-bio autoplay song (SoundCloud track or direct audio file URL)
  `ALTER TABLE link_in_bio ADD COLUMN IF NOT EXISTS autoplay_url TEXT`,

  // private date of birth (profile), used to enforce the 13+ rule in the Terms
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS birth_date DATE`,

  // unsubscribe: fans from an artist's newsletter, users from product emails,
  // and curators from artist pitches (suppression list keyed by email)
  `ALTER TABLE outreach_contacts ADD COLUMN IF NOT EXISTS unsubscribed_at TIMESTAMPTZ`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS marketing_unsubscribed_at TIMESTAMPTZ`,
  `CREATE TABLE IF NOT EXISTS email_suppressions (
    email TEXT PRIMARY KEY,
    reason TEXT DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT NOW()
  )`,

  // split sheet delivery tracking: when it was last sent, and per signer when
  // the email was opened / link clicked / page viewed / details edited (signed_at
  // already exists). split_sheet_events keeps the full history for analytics;
  // signer_id NULL means the sheet owner (e.g. edited after sending).
  `ALTER TABLE split_sheets ADD COLUMN IF NOT EXISTS last_sent_at TIMESTAMPTZ`,
  `ALTER TABLE split_sheet_signers ADD COLUMN IF NOT EXISTS last_sent_at TIMESTAMPTZ`,
  `ALTER TABLE split_sheet_signers ADD COLUMN IF NOT EXISTS opened_at TIMESTAMPTZ`,
  `ALTER TABLE split_sheet_signers ADD COLUMN IF NOT EXISTS clicked_at TIMESTAMPTZ`,
  `ALTER TABLE split_sheet_signers ADD COLUMN IF NOT EXISTS viewed_at TIMESTAMPTZ`,
  `ALTER TABLE split_sheet_signers ADD COLUMN IF NOT EXISTS edited_at TIMESTAMPTZ`,
  `CREATE TABLE IF NOT EXISTS split_sheet_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    split_sheet_id UUID NOT NULL REFERENCES split_sheets(id) ON DELETE CASCADE,
    signer_id UUID REFERENCES split_sheet_signers(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS split_sheet_events_sheet_idx ON split_sheet_events(split_sheet_id, created_at DESC)`,

  // when the fully-signed PDF was emailed to everyone, so it goes out once
  // (the owner can still resend it from Analytics)
  `ALTER TABLE split_sheets ADD COLUMN IF NOT EXISTS final_sent_at TIMESTAMPTZ`,

  // link shortener: influanto.com/s/<code>
  `CREATE TABLE IF NOT EXISTS short_links (
    code TEXT PRIMARY KEY,
    url TEXT NOT NULL,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    clicks INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS short_links_user_idx ON short_links(user_id)`,

  // curator pitches sent through Influanto: who, which playlist, the track link
  // and a copy of the message (shown under Curator Search; also used for the
  // free plan's daily send limit)
  `CREATE TABLE IF NOT EXISTS curator_emails (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    curator_email TEXT NOT NULL,
    curator_name TEXT DEFAULT '',
    playlist_name TEXT DEFAULT '',
    playlist_url TEXT DEFAULT '',
    track_link TEXT DEFAULT '',
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS curator_emails_user_idx ON curator_emails(user_id, created_at DESC)`,

  // documents: any PDF sent out for e-signature (Split Sheets & Documents tab).
  // The file lives in the private "documents" storage bucket; file_hash is the
  // SHA-256 of the original, printed on the signature certificate.
  `CREATE TABLE IF NOT EXISTS documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL DEFAULT '',
    message TEXT DEFAULT '',
    file_path TEXT NOT NULL,
    file_hash TEXT NOT NULL,
    file_size INTEGER DEFAULT 0,
    page_count INTEGER DEFAULT 0,
    signed_path TEXT,
    status TEXT DEFAULT 'draft',
    last_sent_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS documents_user_idx ON documents(user_id, created_at DESC)`,
  // beat stores for producers (Profile → Listen → Beat stores)
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS beatstars TEXT`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS airbit TEXT`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS traktrain TEXT`,
  // Muso.ai profile link (Profile → Listen → streaming links)
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS muso TEXT`,

  `CREATE TABLE IF NOT EXISTS document_signers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    token UUID NOT NULL UNIQUE DEFAULT gen_random_uuid(),
    name TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL,
    signature_data TEXT,
    typed_name TEXT,
    signed_at TIMESTAMPTZ,
    signed_ip TEXT,
    signed_user_agent TEXT,
    viewed_at TIMESTAMPTZ,
    last_sent_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(document_id, email)
  )`,

  // signature and text fields placed on a document's pages, and what each
  // signer typed into their text fields
  `ALTER TABLE documents ADD COLUMN IF NOT EXISTS fields JSONB DEFAULT '[]'::jsonb`,
  `ALTER TABLE document_signers ADD COLUMN IF NOT EXISTS field_values JSONB`,
];

async function run() {
  await client.connect();
  console.log('✅ Connected to Supabase PostgreSQL\n');

  for (const sql of migrations) {
    const preview = sql.trim().split('\n')[0].slice(0, 80);
    try {
      await client.query(sql);
      console.log(`  ✅ ${preview}`);
    } catch (e) {
      console.error(`  ✗  ${preview}\n     ${e.message}`);
    }
  }

  await client.end();
  console.log('\n🎉 Migrations complete');
}

run().catch(e => { console.error(e); process.exit(1); });
