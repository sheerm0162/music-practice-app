// Connection to our Supabase project (login + database).
// These two values are PUBLIC on purpose – every app that uses Supabase ships them.
// Our data is protected by the "each user sees only their own rows" rule (supabase/01-setup.sql).
// NEVER put the "secret" / "service_role" key here.
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://kqsnwjtmtpkldgxmgzev.supabase.co'
const SUPABASE_KEY = 'sb_publishable_-IU4GDaanF1wk-Zs8WVGKQ_RHYEkpGD'

// The login is remembered on this device (so you don't log in every time).
export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)
