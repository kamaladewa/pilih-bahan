import { useState } from 'react';

const PRODUCTS = ['Kaos','Kemeja','Blouse','Gaun/ Dress','Celana','Rok','Hoodie/ Sweater','Jaket Fashion','Jaket Outdoor','Blazer/ Jas','Seragam','Olahraga/ Athleisure'];
const FUNCTIONS = ['Casual','Formal','Olahraga','Outdoor','Seragam','Pesta'];
const CLIMATES = ['tropis','sedang','dingin','lembap'];
const CHARACTERISTICS = [
  { key:'nyaman', label:'Tingkat kenyamanan' },
  { key:'hangat', label:'Tingkat kehangatan' },
  { key:'menyerap', label:'Menyerap keringat' },
  { key:'elastis', label:'Elastisitas' },
  { key:'jatuh', label:'Tingkat jatuh/drape' }
];
const BUDGETS = ['low','mid','high'];
const CARES = ['mudah dicuci','tahan lama','tidak mudah kusut'];

export default function Home(){
  const [product,setProduct] = useState(PRODUCTS[0]);
  const [func,setFunc] = useState(FUNCTIONS[0]);
  const [climate,setClimate] = useState(CLIMATES[0]);
  const [characteristics,setCharacteristics] = useState([]);
  const [budget,setBudget] = useState('mid');
  const [care,setCare] = useState([]);
  const [results,setResults] = useState(null);
  const [loading,setLoading] = useState(false);

  function toggle(arr,setter,val){
    if(arr.includes(val)) setter(arr.filter(x=>x!==val)); else setter([...arr,val]);
  }

  async function handleSubmit(e){
    e.preventDefault();
    setLoading(true);
    setResults(null);
    try{
      const res = await fetch('/api/recommend', {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ product, func, climate, characteristics, budget, care })
      });
      const j = await res.json();
      setResults(j);
    }catch(err){
      setResults({ error: err.message });
    }finally{
      setLoading(false);
    }
  }

  return (
    <div style={{fontFamily:'system-ui,Segoe UI,Roboto,Helvetica,Arial',padding:20}}>
      <header style={{maxWidth:1000,margin:'0 auto 20px'}}>
        <h1 style={{margin:0}}>Fabric Advisor — AI-assisted recommendations</h1>
        <p style={{color:'#555'}}>Isi form untuk mendapat rekomendasi bahan kain yang paling cocok.</p>
      </header>
      <main style={{maxWidth:1000,margin:'0 auto',display:'grid',gridTemplateColumns:'1fr 1fr',gap:20}}>
        <form onSubmit={handleSubmit} style={{padding:20,border:'1px solid #eee',borderRadius:8}}>
          <div style={{marginBottom:12}}>
            <label>Jenis produk</label><br/>
            <select value={product} onChange={e=>setProduct(e.target.value)} style={{width:'100%',padding:8}}>
              {PRODUCTS.map(p=> <option key={p}>{p}</option>)}
            </select>
          </div>
          <div style={{marginBottom:12}}>
            <label>Fungsi pakaian</label><br/>
            <select value={func} onChange={e=>setFunc(e.target.value)} style={{width:'100%',padding:8}}>
              {FUNCTIONS.map(f=> <option key={f}>{f}</option>)}
            </select>
          </div>
          <div style={{marginBottom:12}}>
            <label>Iklim / Cuaca</label><br/>
            <select value={climate} onChange={e=>setClimate(e.target.value)} style={{width:'100%',padding:8}}>
              {CLIMATES.map(c=> <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div style={{marginBottom:12}}>
            <label>Karakteristik bahan (pilih beberapa)</label><br/>
            <div style={{display:'flex',flexWrap:'wrap',gap:8,marginTop:8}}>
              {CHARACTERISTICS.map(ch=> (
                <button key={ch.key} type="button" onClick={()=>toggle(characteristics,setCharacteristics,ch.key)}
                  style={{
                    padding:'8px 10px', border:'1px solid #ddd', borderRadius:6,
                    background: characteristics.includes(ch.key)?'#111':'#fff',
                    color: characteristics.includes(ch.key)?'#fff':'#111'
                  }}>
                  {ch.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{marginBottom:12}}>
            <label>Budget produksi</label><br/>
            <select value={budget} onChange={e=>setBudget(e.target.value)} style={{width:'100%',padding:8}}>
              {BUDGETS.map(b=> <option key={b} value={b}>{b}</option>)}
            </select>
          </div>

          <div style={{marginBottom:12}}>
            <label>Metode perawatan (pilih beberapa)</label><br/>
            <div style={{display:'flex',flexWrap:'wrap',gap:8,marginTop:8}}>
              {CARES.map(c=> (
                <button key={c} type="button" onClick={()=>toggle(care,setCare,c)}
                  style={{
                    padding:'8px 10px', border:'1px solid #ddd', borderRadius:6,
                    background: care.includes(c)?'#111':'#fff',
                    color: care.includes(c)?'#fff':'#111'
                  }}>
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div style={{marginTop:8}}>
            <button type="submit" style={{padding:'10px 14px',background:'#0070f3',color:'#fff',border:'none',borderRadius:6}}>
              {loading? 'Mencari...' : 'Cari Rekomendasi'}
            </button>
          </div>
        </form>

        <section style={{padding:20,border:'1px solid #eee',borderRadius:8}}>
          <h3>Hasil Rekomendasi</h3>
          {!results && <p style={{color:'#777'}}>Belum ada hasil. Isi form dan klik Cari Rekomendasi.</p>}
          {results && results.error && <div style={{color:'red'}}>{results.error}</div>}
          {results && Array.isArray(results.top) && results.top.length===0 && <p>Tidak ada rekomendasi yang cocok.</p>}
          {results && Array.isArray(results.top) && results.top.map((r,idx)=> (
            <div key={r.name||idx} style={{padding:12,marginBottom:12,border:'1px solid #f0f0f0',borderRadius:6}}>
              <div style={{fontWeight:600}}>{r.name} <span style={{fontWeight:400,color:'#666'}}>({r.category})</span></div>
              <div style={{color:'#555',fontSize:13}}>{r.note}</div>
              <div style={{marginTop:8,fontSize:13}}>Harga perkiraan: Rp {new Intl.NumberFormat('id-ID').format(r.price_per_m)}</div>
              <div style={{marginTop:6,fontSize:13,color:'#333'}}>Skor: {r.score}</div>
              <div style={{marginTop:6,fontSize:13,color:'#333'}}><strong>Alasan:</strong> {r.reasons.join('; ')}</div>
            </div>
          ))}
        </section>
      </main>
      <footer style={{maxWidth:1000,margin:'20px auto',color:'#777'}}>© Fabric Advisor</footer>
    </div>
  );
}
