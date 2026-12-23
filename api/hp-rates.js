'use strict';
const SOURCE='https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml';
function parse(xml){
 if(typeof xml!=='string'||xml.length>100000)throw Error('invalid_rates');
 const date=xml.match(/\btime=['"](\d{4}-\d{2}-\d{2})['"]/i)?.[1];if(!date||!Number.isFinite(Date.parse(date)))throw Error('missing_date');
 const rates={EUR:1};for(const match of xml.matchAll(/\bcurrency=['"]([A-Z]{3})['"]\s+rate=['"]([0-9]+(?:\.[0-9]+)?)['"]/g)){const n=Number(match[2]);if(Number.isFinite(n)&&n>0)rates[match[1]]=n;}
 if(!rates.KRW||Object.keys(rates).length<10||Date.parse(date)>Date.now()+86400000||Date.now()-Date.parse(date)>7*86400000)throw Error('missing_or_stale_rates');
 return {date,rates,source:'ECB'};
}
async function handler(req,res){res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('X-Content-Type-Options','nosniff');if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({error:'method'});}try{const r=await fetch(SOURCE,{signal:AbortSignal.timeout(6000),redirect:'error'});if(!r.ok)throw Error('source');const data=parse(await r.text());res.setHeader('Cache-Control','public, max-age=300, s-maxage=3600');return res.status(200).json(data)}catch{res.setHeader('Cache-Control','no-store');return res.status(503).json({error:'reference_rates_unavailable'})}}
module.exports=handler;module.exports.parse=parse;
