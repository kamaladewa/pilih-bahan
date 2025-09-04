import fs from 'fs';
import path from 'path';

function normalizePrefs(prefs){
  if(!Array.isArray(prefs)) return [];
  return prefs;
}

function desiredWeights({ product, func, climate, characteristics, budget, care }){
  // base weights
  const w = {
    comfort: 1,
    warmth: 1,
    absorbency: 1,
    elasticity: 0.5,
    drape: 0.5,
    durability: 0.8
  };
  if(climate === 'tropis'){ w.absorbency += 1.5; w.warmth -= 0.6; }
  if(climate === 'dingin'){ w.warmth += 1.8; w.durability += 0.2; }
  if(climate === 'lembap'){ w.absorbency += 1.0; w.durability += 0.2; }
  // product adjustments
  if(['Kaos','Kemeja','Blouse','Rok','Gaun/ Dress'].includes(product)){
    w.comfort += 1.2; w.drape += 0.8;
  }
  if(['Jaket Fashion','Jaket Outdoor','Hoodie/ Sweater'].includes(product)){
    w.warmth += 1.5; w.durability += 1.0;
  }
  if(['Celana','Blazer/ Jas'].includes(product)){
    w.durability += 0.8; w.drape += 0.3;
  }
  // user characteristic preferences
  (characteristics||[]).forEach(c=>{
    if(c==='nyaman') w.comfort += 1.2;
    if(c==='hangat') w.warmth += 1.5;
    if(c==='menyerap') w.absorbency += 1.5;
    if(c==='elastis') w.elasticity += 1.2;
    if(c==='jatuh') w.drape += 1.2;
  });
  // budget affects price sensitivity (used later)
  return w;
}

function scoreFabric(fab, weights, budget){
  const t = fab.traits || {};
  let score = 0;
  score += (t.comfort||0) * (weights.comfort||0);
  score += (t.warmth||0) * (weights.warmth||0);
  score += (t.absorbency||0) * (weights.absorbency||0);
  score += (t.elasticity||0) * (weights.elasticity||0);
  score += (t.drape||0) * (weights.drape||0);
  score += (t.durability||0) * (weights.durability||0);
  // budget proximity: prefer fabrics within budget
  const price = fab.price_per_m || 100000;
  const band = budget==='low'?80000:budget==='mid'?180000:400000;
  const diff = Math.abs(price - band);
  const budgetAdj = Math.max(0, 1 - diff/(band*1.5));
  score += budgetAdj * 1.2;
  return score;
}

export default async function handler(req, res){
  try{
    if(req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
    const body = await req.json();
    const product = body.product || '';
    const func = body.func || '';
    const climate = body.climate || 'tropis';
    const characteristics = body.characteristics || [];
    const budget = body.budget || 'mid';
    const care = body.care || [];

    const dataPath = path.join(process.cwd(),'data','fabrics.json');
    const raw = await fs.promises.readFile(dataPath,'utf-8');
    const fabrics = JSON.parse(raw);

    const weights = desiredWeights({ product, func, climate, characteristics, budget, care });

    // initial filter: product/function/climate compatibility
    const filtered = fabrics.filter(f => {
      // product match OR function match OR climate match
      const productOk = (f.use || []).some(u => u.toLowerCase().includes(product.toLowerCase())) || product==='' ;
      const funcOk = (f.use || []).length>0 || func==='' ; // basic, can refine
      const climateOk = (f.climate || []).length===0 || (f.climate||[]).includes(climate) || climate==='' ;
      return productOk && climateOk && funcOk;
    });

    // scoring
    const scored = filtered.map(f => {
      const s = scoreFabric(f, weights, budget);
      return { ...f, score: Math.round(s*100)/100 };
    }).sort((a,b)=> b.score - a.score);

    const top = scored.slice(0,10);
    // produce explanations
    const output = top.map(f => {
      const reasons = [];
      if((f.climate||[]).includes(climate)) reasons.push('Cocok untuk iklim target');
      if((f.use||[]).some(u=> u.toLowerCase().includes(product.toLowerCase()))) reasons.push('Cocok untuk produk yang dipilih');
      if(f.traits && f.traits.comfort>=4) reasons.push('Nyaman dipakai');
      if(f.traits && f.traits.drape>=4) reasons.push('Memiliki jatuh yang baik');
      return { name: f.name, category: f.category, price_per_m: f.price_per_m, note: f.note, score: f.score, reasons };
    });

    return res.status(200).json({ top: output, count: output.length });
  }catch(err){
    console.error(err);
    return res.status(500).json({ error: err.message || 'Server error' });
  }
}
