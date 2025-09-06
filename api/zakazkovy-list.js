module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ ok:false, message:'Method not allowed' });
  try {
    const body = typeof req.body==='object' ? req.body : JSON.parse(req.body||'{}');
    const company = body.company || { name: 'Gorilla Servis 03 CRM', email:'gorillaservis03@gmail.com', phone:'+420 720 680 646' };
    const client  = body.client  || { name:'', ico:'', dic:'', email:'', phone:'' };
    const vehicle = body.vehicle || { plate:'', vin:'', make:'', model:'', year:'', engine:'', fuel:'', odometer:'', stk:'' };
    const order   = body.order   || { number:'GS-2025-0001', created_at:new Date().toISOString().slice(0,10), description:'', estimate:'' };
    const items   = Array.isArray(body.items)? body.items : [];
    const sum = items.reduce((acc,x)=>acc + (Number(x.qty)||0)*(Number(x.price)||0),0);
    const styles = `<style>@page{{size:A4;margin:14mm}}*{{box-sizing:border-box;font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif}}h1{{font-size:20px;margin:0 0 8px}}h2{{font-size:14px;margin:0 0 6px}}.row{{display:flex;gap:16px}}.col{{flex:1}}.card{{border:1px solid #e5e7eb;border-radius:10px;padding:10px;margin-bottom:10px}}.muted{{color:#6b7280;font-size:12px}}table{{width:100%;border-collapse:collapse}}th,td{{border:1px solid #e5e7eb;padding:6px 8px;font-size:12px}}th{{background:#f8fafc;text-align:left}}.right{{text-align:right}}.total{{font-weight:700}}.footer{{margin-top:14px;font-size:11px;color:#374151}}.brand{{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}}.brand-badge{{background:#111827;color:#fff;padding:4px 8px;border-radius:8px;font-weight:700}}</style>`;
    const html = `<!doctype html><html lang="cs"><meta charset="utf-8"/><title>Zakázkový list ${order.number}</title>${styles}<body>
      <div class="brand"><div class="brand-badge">Gorilla Servis 03 CRM</div><div class="muted">${company.name}</div></div>
      <h1>Zakázkový list č. ${order.number}</h1><div class="muted">Datum: ${order.created_at||''}</div>
      <div class="row"><div class="col"><div class="card"><h2>Objednatel</h2><div>${client.name||'-'}</div><div class="muted">${client.email||''} ${client.phone?' • '+client.phone:''}</div><div class="muted">${client.ico?'IČO: '+client.ico:''} ${client.dic?' • DIČ: '+client.dic:''}</div></div></div>
      <div class="col"><div class="card"><h2>Dodavatel</h2><div>${company.name}</div><div class="muted">${company.email} • ${company.phone}</div></div></div></div>
      <div class="card"><h2>Vozidlo</h2><div class="muted">${vehicle.make||''} ${vehicle.model||''} • ${vehicle.year||''} • motor: ${vehicle.engine||''} • palivo: ${vehicle.fuel||''}</div><div>SPZ: <b>${vehicle.plate||'-'}</b> &nbsp; VIN: <b>${vehicle.vin||'-'}</b> &nbsp; STK do: <b>${vehicle.stk||'-'}</b></div><div class="muted">Stav km: ${vehicle.odometer||'-'}</div></div>
      <div class="card"><h2>Popis zakázky</h2><div>${order.description||'-'}</div><div class="muted">Odhadovaná cena: ${order.estimate||'-'}</div></div>
      <div class="card"><h2>Položky</h2><table><thead><tr><th>Typ</th><th>Název</th><th>Kód</th><th class="right">Množství</th><th>MJ</th><th class="right">Cena</th><th class="right">Mezisoučet</th></tr></thead><tbody>
      ${items.map(x=>{const qty=Number(x.qty)||0, price=Number(x.price)||0, sub=qty*price, type=x.type==='labor'?'Práce':'Materiál'; return `<tr><td>${type}</td><td>${x.title||''}</td><td>${x.code||''}</td><td class="right">${qty}</td><td>${x.unit||''}</td><td class="right">${price.toFixed(2)}</td><td class="right">${sub.toFixed(2)}</td></tr>`}).join('')}
      <tr><td colspan="6" class="right total">Celkem</td><td class="right total">${sum.toFixed(2)}</td></tr></tbody></table></div>
      <div class="footer">UPOZORNĚNÍ: Po ujetí 30–50 km je nutná kontrola dotažení šroubů kol!<br/>GDPR: Svěřená osobní data zpracováváme dle pravidel dostupných v provozovně. Podepsáním souhlasíte se zpracováním pro účely servisní zakázky.</div>
    </body></html>`;
    res.setHeader('Content-Type','text/html; charset=utf-8'); return res.status(200).send(html);
  } catch (err) {
    return res.status(500).json({ ok:false, message:'Render error', error:String(err?.message||err) });
  }
};
