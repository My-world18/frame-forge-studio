import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://dammvsjroxqhpbrfnwav.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "sb_publishable_P-HX7QICaqbrs5X3s3HiHw_xQ8kzLB9";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
