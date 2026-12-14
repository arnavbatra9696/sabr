/* The Focus line's weather. Vercel already knows roughly where a request came from (it has the IP to serve the page at all),
   so the lookup happens here: no location service, and Open-Meteo only ever hears from this function, with coordinates
   rounded to about 11 km. Nothing is logged or stored. */
module.exports=async(req,res)=>{
  const h=req.headers,la=parseFloat(h['x-vercel-ip-latitude']),lo=parseFloat(h['x-vercel-ip-longitude']);
  const none=()=>{res.statusCode=204;res.end()};
  if(!isFinite(la)||!isFinite(lo))return none();
  let city='';try{city=decodeURIComponent(h['x-vercel-ip-city']||'')}catch{}
  try{
    const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${la.toFixed(1)}&longitude=${lo.toFixed(1)}&current=temperature_2m,weather_code,is_day`,{signal:AbortSignal.timeout(6000)}).then(r=>r.json());
    if(!r?.current)return none();
    res.setHeader('Content-Type','application/json');
    res.setHeader('Cache-Control','private, max-age=1800'); /* per visitor: never cached for someone else */
    res.end(JSON.stringify({temp:r.current.temperature_2m,code:r.current.weather_code,day:r.current.is_day===1,city}));
  }catch{none()}
};
