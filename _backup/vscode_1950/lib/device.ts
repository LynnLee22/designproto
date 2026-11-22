// 센서(Supabase "Reading" 테이블) 연결. upload.py 가 넣는 값을 250ms마다 가져온다.
import { db } from "./supabase"
import { MAX_POINTS, POLL_MS } from "../product"

export type Reading = { id: number; value: number; created_at: string }
export type Status = "disconnected" | "connecting" | "connected" | "error"

let timer: ReturnType<typeof setInterval> | null = null
let lastId = 0

export async function connectSensor(opts: {
  onInit: (rows: Reading[]) => void
  onReading: (row: Reading) => void
  onStatus: (s: Status) => void
}) {
  await disconnectSensor()
  if (!db) {
    console.warn("[device] .env 에 VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY 가 없습니다")
    opts.onStatus("error")
    return
  }
  opts.onStatus("connecting")
  const { data, error } = await db
    .from("Reading")
    .select("id,value,created_at")
    .order("id", { ascending: false })
    .limit(MAX_POINTS)
  if (error) {
    console.error("[device] 첫 조회 실패", error)
    opts.onStatus("error")
    return
  }
  const rows = ((data ?? []) as Reading[]).reverse()
  lastId = rows.at(-1)?.id ?? 0
  opts.onInit(rows)
  opts.onStatus("connected")

  timer = setInterval(async () => {
    if (!db) return
    const { data: more, error: err } = await db
      .from("Reading")
      .select("id,value,created_at")
      .gt("id", lastId)
      .order("id", { ascending: true })
      .limit(40)
    if (err) {
      console.error("[device] 조회 실패", err)
      opts.onStatus("error")
      return
    }
    for (const r of (more ?? []) as Reading[]) {
      lastId = r.id
      opts.onReading(r)
    }
  }, POLL_MS)
}

export async function disconnectSensor() {
  if (timer) clearInterval(timer)
  timer = null
}
