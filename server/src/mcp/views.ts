/**
 * Turns a Swiggy business rejection into something the UI can explain.
 * A delivery-zone miss is not a bug in the app, and saying so is more useful
 * than a generic "checkout failed".
 */
export function blockReason(message: string | undefined): { reason: string; message: string } {
  const text = message ?? 'Swiggy rejected the request';
  if (/serviceable|delivery address/i.test(text)) {
    return {
      reason: 'address_not_serviceable',
      message:
        'None of the saved Swiggy addresses is inside an Instamart delivery zone right now, so the cart cannot be written. Live prices and SKUs are real; add a serviceable address in Swiggy to check out.',
    };
  }
  return { reason: 'tool_error', message: text };
}

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] ?? ch,
  );
}

/** Renders the lightweight OAuth completion tab returned to the browser. */
export function oauthResultPage(title: string, body: string, ok: boolean): string {
  return `<!doctype html>
<html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  body{margin:0;min-height:100vh;display:grid;place-items:center;background:#fff7f5;
    font-family:'Nunito Sans',system-ui,sans-serif;color:#454545}
  .card{max-width:420px;padding:32px;border-radius:14px;background:#fff;
    box-shadow:0 0 0 1px rgba(252,93,75,.25),0 12px 40px -24px rgba(0,0,0,.3);text-align:center}
  h1{font-size:22px;margin:0 0 8px;letter-spacing:-.02em;color:#2f3033}
  p{font-size:13.5px;line-height:1.5;color:#878787;margin:0}
  .dot{width:44px;height:44px;border-radius:99px;display:grid;place-items:center;margin:0 auto 14px;
    background:${ok ? '#cbf263' : '#fff2ef'};color:${ok ? '#4b5a14' : '#d8402c'};font-size:22px;font-weight:800}
</style></head>
<body><div class="card"><div class="dot">${ok ? '✓' : '!'}</div>
<h1>${escapeHtml(title)}</h1><p>${escapeHtml(body)}</p></div></body></html>`;
}

