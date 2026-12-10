import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
// Supabase accepte la clé publishable sb_publishable_... dans ce paramètre.
const key = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined;

export const hasSupabase = Boolean(url && key && !url.includes("VOTRE-PROJET"));
export const supabase = hasSupabase ? createClient(url!, key!) : null;
