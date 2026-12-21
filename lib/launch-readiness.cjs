"use strict";
// One read-only, administrator-scoped overview of the existing operating data.
// Never expose applicant identities, message text, credentials or settlement records.
const CATEGORIES=['internet','mobile','rental','moving','travel'];
const integer=v=>typeof v!=='boolean'&&v!==null&&v!==undefined&&v!==''&&Number.isSafeInteger(Number(v))?Number(v):null;
const count=v=>{const n=integer(v);return n!==null&&n>=0?n:null};
const sum=(rows,k,signed=false)=>{const values=rows.map(r=>(signed?integer:count)(r[k]));if(values.some(v=>v===null))return null;const n=values.reduce((a,b)=>a+b,0);return Number.isSafeInteger(n)?n:null};
const asArray=v=>Array.isArray(v)?v:null;
const localDay=now=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
const apiSources=(month)=>({pilot:['admin_pilot_dashboard',{month}],ledger:['admin_plus_dashboard',{month}],launch:['admin_partner_launch_list',{summary_only:true}],studio:['admin_studio_queue',{}],growth:['admin_growth_dashboard',{}],leads:['admin_lead_desk',{}]});
function summarize(s,now=new Date()){
 const today=localDay(now),month=today.slice(0,7),pilot=asArray(s.pilot?.rows),offers=asArray(s.growth?.offers),leads=asArray(s.leads?.rows),referrals=asArray(s.growth?.referrals);
 const goodPilot=s.pilot?.month===month&&pilot&&pilot.length===14&&new Set(pilot.map(r=>r.category)).size===14&&['internet','mobile','rental','moving','home','car','jobs','visa','shopping','used','community','benefits','general','unclassified'].every(k=>pilot.some(r=>r.category===k));
 const p=goodPilot?pilot:null;
 const verifiedTerm=o=>Date.parse(o.terms_verified_at)>now.getTime()-30*86400000&&Array.isArray(o.languages)&&o.languages.length>0&&String(o.conditions||'').trim()&&(!['internet','mobile','rental'].includes(o.category)||[o.monthly_krw,o.setup_krw,o.contract_months].every(v=>count(v)!==null));
 const isOpen=l=>!['agreement','rejected'].includes(l.status);
 const categoryRows=CATEGORIES.map(category=>{
   const travel=category==='travel',row=p?.find(r=>r.category===category),ls=leads?.filter(l=>l.source_category===category&&isOpen(l));
   // Travel is guide/manual inquiry only; never present 'benefits' as travel inventory.
   return {category,candidates:ls?ls.length:null,followup:ls?ls.filter(l=>!l.next_date||l.next_date<=today).length:null,
     available:travel?null:count(row?.available),reviewed:travel?null:offers?offers.filter(o=>o.category===category&&verifiedTerm(o)).length:null,
     net:travel?null:integer(row?.net_receipts),pending:travel?null:count(row?.pending_at_end),direct_cost:travel?null:count(row?.direct_cost),manual:travel};
 });
 const last=s.ledger?.maintenance_last_run??null,validLast=typeof last==='string'&&Number.isFinite(Date.parse(last))&&Date.parse(last)<=now.getTime()+60000;
 const ledgerGood=s.ledger&&count(s.ledger.collected_gross)!==null&&count(s.ledger.refunds)!==null&&count(s.ledger.pending)!==null;
 const heartbeat=ledgerGood?(validLast?(now-Date.parse(last)<=36*3600000?'current':'late'):'missing'):'unknown';
 const pendingReferral=referrals?referrals.filter(r=>r.status==='pending'&&r.eligible===true).length:null;
 const referralPending=referrals?referrals.filter(r=>r.status==='pending').length:null;
 const tasks={
  cs_reply:p?sum(p,'reply_late'):null,acceptance:p?sum(p,'acceptance_late'):null,expired:p?sum(p,'expired_latest'):null,
  service_stale:p?sum(p,'service_stale'):null,confirmation:p?sum(p,'confirmation_late'):null,disputes:p?sum(p,'disputes'):null,
  proposals:count(s.studio?.pending),partner_due:count(s.launch?.summary?.due),partner_unscheduled:count(s.launch?.summary?.unscheduled),
  lead_followup:leads?leads.filter(l=>isOpen(l)&&(!l.next_date||l.next_date<=today)).length:null,
  renewals:asArray(s.ledger?.renewals)?.length??null,appointment_requests:asArray(s.ledger?.appointments)?.filter(a=>a.status==='requested').length??null,
  referral_pending:referralPending,referral_eligible:pendingReferral
 };
 const sources={pilot:!!p,ledger:!!ledgerGood,launch:count(s.launch?.summary?.due)!==null&&count(s.launch?.summary?.unscheduled)!==null,studio:count(s.studio?.pending)!==null,growth:!!offers&&!!referrals,leads:!!leads};
 const net=p?sum(p,'net_receipts',true):null;
 const costs=p&&p.every(r=>count(r.direct_cost)!==null)?sum(p,'direct_cost'):null;
 return {month,today,as_of:now.toISOString(),sources,tasks,categoryRows,finance:{net,pending_at_end:p?sum(p,'pending_at_end'):null,current_pending:ledgerGood?count(s.ledger.pending):null,reviewed_direct_costs:p?p.filter(r=>count(r.direct_cost)!==null).length:null,all_direct_costs:costs,contribution:costs!==null&&net!==null?net-costs:null},heartbeat:{status:heartbeat,last_run:validLast?last:null}};
}
module.exports={localDay,apiSources,summarize};
