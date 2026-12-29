const base = process.env.AGENT_COMPANY_URL || 'http://localhost:3000';
const token = process.env.MAX_BRIDGE_SECRET || process.env.MAX_BRIDGE_TOKEN || '';
if(!token){ console.error('Set MAX_BRIDGE_SECRET in the bridge environment.'); process.exit(1); }
let since = new Date(Date.now() - 60_000).toISOString();
console.log(`Max Bridge watching ${base}/api/bridge/events`);
async function poll(){
  try{
    const res = await fetch(`${base}/api/bridge/events?since=${encodeURIComponent(since)}`, {headers: {authorization: `Bearer ${token}`}});
    if(!res.ok) throw new Error(`bridge ${res.status}`);
    const data = await res.json();
    for(const event of data.events){
      console.log(`[${event.createdAt}] ${event.actor} · ${event.title}${event.detail ? ` — ${event.detail}` : ''}`);
      since = event.createdAt;
    }
  }catch(error){ console.error('Max Bridge waiting:', error.message); }
}
await poll();
setInterval(poll, 3000);
