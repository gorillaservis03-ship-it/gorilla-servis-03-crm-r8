const KEY = 'gorilla:clients:list';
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

function genId() { return Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8); }
async function getList() { const raw = await redis('GET', [KEY]); if (!raw) return []; try{return JSON.parse(raw)}catch{return []} }
async function setList(list) { return await redis('SET', [KEY, JSON.stringify(list)]); }
module.exports = async (req, res) => {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    const list = await getList();
    if (req.method === 'GET') {
      const { id } = req.query||{}; if (id) { const f = list.find(x=>x.id===id); if(!f) return res.status(404).json({ok:false,message:'Client not found'}); return res.status(200).json({ok:true, client:f}); }
      return res.status(200).json({ ok:true, list });
    }
    if (req.method === 'POST') {
      const body = typeof req.body==='object' ? req.body : JSON.parse(req.body||'{}');
      const client = { id: genId(), name: body.name||'', phone: body.phone||'', email: body.email||'', ico: body.ico||'', dic: body.dic||'', note: body.note||'' };
      list.unshift(client); await setList(list); return res.status(200).json({ ok:true, client });
    }
    if (req.method === 'PATCH') {
      const { id } = req.query||{}; if(!id) return res.status(400).json({ok:false,message:'id required'});
      const body = typeof req.body==='object' ? req.body : JSON.parse(req.body||'{}');
      const i = list.findIndex(x=>x.id===id); if(i<0) return res.status(404).json({ok:false,message:'Client not found'});
      const m = { ...list[i], ...body }; list[i]=m; await setList(list); return res.status(200).json({ ok:true, client:m });
    }
    if (req.method === 'DELETE') {
      const { id } = req.query||{}; if(!id) return res.status(400).json({ok:false,message:'id required'});
      const filtered = list.filter(x=>x.id!==id); await setList(filtered); return res.status(200).json({ ok:true, removed:id });
    }
    return res.status(405).json({ ok:false, message:'Method not allowed' });
  } catch (err) { return res.status(500).json({ ok:false, message:'Clients error', error:String(err?.message||err) }); }
};
