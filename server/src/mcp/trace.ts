/**
 * Sanitized in-memory ring buffer of live Swiggy MCP calls per user.
 * Never persists bearer tokens, phone numbers, or addresses — exists so
 * teams can export verifiable `research/live-trace.json` proof after OTP.
 */
export type TraceEntry = {
  at: string;
  domain: 'instamart' | 'food' | 'dineout' | 'scenes';
  method: 'tools/list' | 'tools/call';
  tool: string;
  ok: boolean;
  latencyMs: number;
  argKeys: string[];
  summary: string;
};

const MAX_ENTRIES = 60;
const traces = new Map<string, TraceEntry[]>();

function summarize(payload: unknown): string {
  if (Array.isArray(payload)) return `array(${payload.length})`;
  if (payload && typeof payload === 'object') {
    const keys = Object.keys(payload as Record<string, unknown>).slice(0, 6);
    return `object{${keys.join(', ')}}`;
  }
  return typeof payload;
}

export function recordTrace(userId: string, entry: TraceEntry): void {
  const list = traces.get(userId) ?? [];
  list.unshift(entry);
  if (list.length > MAX_ENTRIES) list.length = MAX_ENTRIES;
  traces.set(userId, list);
}

export function readTrace(userId: string): TraceEntry[] {
  return traces.get(userId) ?? [];
}

export function clearTrace(userId: string): void {
  traces.delete(userId);
}

