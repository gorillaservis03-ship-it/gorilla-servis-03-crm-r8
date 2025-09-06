const KEY = 'gorilla:orders:list';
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

async function getList() { const raw = await redis('GET', [KEY]); if (!raw) return []; try{return JSON.parse(raw)}catch{return []} }
async function setList(list) { return await redis('SET', [KEY, JSON.stringify(list)]); }
function genId() { return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2,8); }
function genNumber(list) { const year=new Date().getFullYear(); const seq=(list.length+1).toString().padStart(4,'0'); return `GS-${year}-${seq}`; }
module.exports = async (req, res) => {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    const list = await getList();
    if (req.method === 'GET') {
      const { id } = req.query||{}; if (id) { const f=list.find(x=>x.id===id); if(!f) return res.status(404).json({ok:false,message:'Order not found'}); return res.status(200).json({ok:true, order:f}); }
      return res.status(200).json({ ok:true, list });
    }
    if (req.method === 'POST') {
      const body = typeof req.body==='object' ? req.body : JSON.parse(req.body||'{}');
      const now = new Date().toISOString().slice(0,10);
      const order = { id: genId(), number: body.number || genNumber(list), status: body.status || 'draft', created_at: body.created_at || now, client: body.client || { name:'', email:'', phone:'', ico:'', dic:'' }, vehicle: body.vehicle || { plate:'', vin:'', make:'', model:'', year:'', engine:'', fuel:'', odometer:'', stk:'' }, items: Array.isArray(body.items)? body.items : [], note: body.note || '' };
      list.unshift(order); await setList(list); return res.status(200).json({ ok:true, order });
    }
    if (req.method === 'PATCH') {
      const { id } = req.query||{}; if(!id) return res.status(400).json({ok:false,message:'id required'});
      const body = typeof req.body==='object' ? req.body : JSON.parse(req.body||'{}');
      const i=list.findIndex(x=>x.id===id); if(i<0) return res.status(404).json({ok:false,message:'Order not found'});
      const m={ ...list[i], ...body }; if(body.client) m.client={...list[i].client, ...body.client}; if(body.vehicle) m.vehicle={...list[i].vehicle, ...body.vehicle}; if(Array.isArray(body.items)) m.items=body.items;
      list[i]=m; await setList(list); return res.status(200).json({ ok:true, order:m });
    }
    if (req.method === 'DELETE') {
      const { id } = req.query||{}; if(!id) return res.status(400).json({ok:false,message:'id required'});
      const filtered=list.filter(x=>x.id!==id); await setList(filtered); return res.status(200).json({ ok:true, removed:id });
    }
    return res.status(405).json({ ok:false, message:'Method not allowed' });
  } catch (err) { return res.status(500).json({ ok:false, message:'Orders error', error:String(err?.message||err) }); }
};
