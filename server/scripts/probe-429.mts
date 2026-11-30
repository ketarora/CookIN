/**
 * One-off diagnostic: sends a single `tools/list` and prints the raw status and
 * headers, so a 429 can be told apart from a quota wall. Not part of the app.
 */
import { accessToken } from '../src/mcp/oauth';
import { config } from '../src/config';

const userId = process.argv[2];
if (!userId) {
  console.error('usage: tsx scripts/probe-429.mts <userId>');
  process.exit(1);
}

const token = await accessToken(userId);
const res = await fetch(config.SWIGGY_MCP_INSTAMART_URL, {
  method: 'POST',
  headers: {
    'content-type': 'application/json',
    accept: 'application/json, text/event-stream',
    authorization: `Bearer ${token}`,
    'mcp-protocol-version': '2025-06-18',
  },
  body: JSON.stringify({
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'probe', version: '1' } },
  }),
});

console.log('status', res.status);
for (const [k, v] of res.headers) console.log(' ', k, ':', v.slice(0, 200));
console.log('body', (await res.text()).slice(0, 400));
process.exit(0);
