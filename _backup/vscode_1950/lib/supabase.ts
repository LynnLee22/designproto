import { createClient } from "@supabase/supabase-js"

// 프로젝트 루트 .env 에 넣기 (anon key만, service_role 키는 절대 넣지 않기)
// VITE_SUPABASE_URL=...
// VITE_SUPABASE_ANON_KEY=...
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const db = url && anon ? createClient(url, anon) : null
