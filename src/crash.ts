const seen = new Set<string>()

// Send where the code failed, never the message, room, names or saved game.
export function reportCrash(error: unknown) {
  if (!(error instanceof Error) || error.name === 'AbortError' || error.name === 'TimeoutError') return
  const at = error.stack?.match(/[\w.-]+\.js:\d+:\d+/)?.[0] ?? 'unknown'
  const key = `${error.name} ${at}`
  if (!import.meta.env.PROD || seen.has(key) || seen.size >= 3) return
  seen.add(key)
  void fetch(`${import.meta.env.VITE_ROOM_ORIGIN || ''}/api/crash`, {
    method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: error.name, at }),
  }).catch(() => {})
}

export function watchCrashes() {
  window.addEventListener('error', (e) => reportCrash(e.error))
  window.addEventListener('unhandledrejection', (e) => reportCrash(e.reason))
}
