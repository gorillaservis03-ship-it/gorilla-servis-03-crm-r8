const KEY = 'gorilla:margin:rules';
function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
}
async function redis(command, args = []) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error('Server misconfigured: Upstash env missing');
  const r = await fetch(url, { method:'POST', headers:{ 'Authorization':`Bearer ${token}`, 'Content-Type':'application/json' }, body: JSON.stringify({ command, args }) });
  if (!r.ok) throw new Error(`Redis error: ${r.status}`);
  const data = await r.json();
  return data?.result;
}

async function getState() { const raw = await redis('GET', [KEY]); if (!raw) return { defaultPercent:45, rules:[] }; try{return JSON.parse(raw)}catch{return { defaultPercent:45, rules:[] } } }
async function setState(state) { return await redis('SET', [KEY, JSON.stringify(state)]); }
function genId() { return Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8); }
module.exports = async (req, res) => {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method === 'GET') { const state = await getState(); return res.status(200).json({ ok:true, ...state }); }
    if (req.method === 'PATCH') { const body = typeof req.body==='object' ? req.body : JSON.parse(req.body||'{}'); const state = await getState(); if (typeof body.defaultPercent === 'number') state.defaultPercent = body.defaultPercent; await setState(state); return res.status(200).json({ ok:true, ...state }); }
    if (req.method === 'POST') { const body = typeof req.body==='object' ? req.body : JSON.parse(req.body||'{}'); const state = await getState(); const rule = { id: genId(), name: body.name||'Pravidlo', percent: Number(body.percent)||0, applies_to: body.applies_to||'parts' }; state.rules.unshift(rule); await setState(state); return res.status(200).json({ ok:true, rule }); }
    if (req.method === 'DELETE') { const { id } = req.query||{}; const state = await getState(); state.rules = state.rules.filter(r=>r.id!==id); await setState(state); return res.status(200).json({ ok:true, removed:id }); }
    return res.status(405).json({ ok:false, message:'Method not allowed' });
  } catch (err) { return res.status(500).json({ ok:false, message:'Margin error', error:String(err?.message||err) }); }
};
