/* 알림 작업 — 저장이 끝난 뒤 따로 보냅니다 (W02 ⑤ · 지시서 9장)

   ⚠️⚠️ 운영자 알림에 성함 · 연락처 · 자유서술 · 이메일을 싣지 않습니다.
   알림은 슬랙 · 메일 같은 바깥 서비스를 지나가고(수탁자), 채널은 보는 사람이
   넓습니다. 접수번호 · 양식 · 서비스 이름 · 지역만 보내고 원문은 /admin 에서
   권한 있는 사람이 봅니다.
   ⚠️ 결과는 mark_notify() 로 DB 에 적습니다. 실패해도 접수는 그대로이고,
   due_notify() 가 다시 보낼 것을 꺼내 줍니다 (api/notify-retry.js).
   ⚠️ 오류 글은 짧은 코드만 남깁니다 — 바깥 응답 본문에는 무엇이 섞여 있을지
   모릅니다. */

const { deliver, customerAck } = require("./_send.js");
const { dbCallService } = require("./_db.js");

const FORM_NAME = { quote: "견적 요청", sell: "매물 등록", join: "업체 입점" };

/* 바깥 오류를 짧은 코드로 — 사람 정보 · 주소 · 키가 섞이지 않게 */
function errCode(why){
  const s = String(why || "");
  if (s === "nowhere") return "nowhere";
  if (s === "off") return "off";
  const m = s.match(/(webhook|resend)[^0-9]*(\d{3})/);
  if (m) return m[1] + "_" + m[2];
  if (/시간 초과|timeout|abort/i.test(s)) return "timeout";
  return "error";
}

/* ⚠️⚠️ 2026-12-03 — 알림 본문은 **접수번호와 관리자 링크 두 줄뿐**입니다.
   서비스 이름 · 지역도 뺐습니다. 알림은 메일함 · 슬랙을 지나가고 거기는 보는
   사람이 넓습니다 — 무엇이든 /admin 에서 권한 있는 사람이 봅니다.
   ⚠️ 링크는 그 배포의 /admin 입니다. 시험판(Preview)은 그 브랜치 주소를 씁니다 —
   운영 주소를 박아 두면 시험 접수 알림을 눌렀을 때 운영 관리자 화면이 열립니다.
   ADMIN_URL 을 넣으시면 그것을 씁니다. */
function adminUrl(){
  const set = String(process.env.ADMIN_URL || "").trim();
  if (/^https:\/\/[^\s"<>]+$/.test(set)) return set;
  const br = String(process.env.VERCEL_BRANCH_URL || "").trim();
  if (process.env.VERCEL_ENV === "preview" && /^[a-z0-9.-]+$/i.test(br)) return "https://" + br + "/admin";
  return "https://storeway.co.kr/admin";
}
/* info: { form, no, ... } — 쓰는 것은 form 과 no 뿐 */
function opsMessage(info){
  const no = String(info.no || "").replace(/[^A-Z0-9-]/gi, "").slice(0, 20);
  const subject = "[새 접수] " + no;
  const text = ["접수번호  " + no, "관리자    " + adminUrl()].join("\n");
  return { subject: subject, text: text, payload: { no: no, form: info.form } };
}

/* 작업 하나를 보내고 결과를 적습니다. 실패를 던지지 않습니다.
   돌려주는 것: { kind, ok, state } */
async function runJob(job, info){
  const claimed=await dbCallService("claim_notify",{p_job:job.id});
  if(!claimed.ok)return {kind:job.kind,ok:false,state:"unavailable"};
  if(!claimed.data)return {kind:job.kind,ok:false,skipped:true,state:"skip"};
  const claim=claimed.data;
  let ok = false, why = "", uncertain=false;
  try{
  if (job.kind === "customer_ack") {
    if (!info.email) { why = "no_email"; }
    else {
      const r = await customerAck(info.email, info.no);
      ok = !!r.ok; why = r.ok ? "" : r.why; uncertain=!!r.uncertain;
    }
  } else {
    const m = opsMessage(info);
    const r = await deliver(info.form === "join" ? "partner" : "quote", m.payload, m.subject, m.text);
    ok = !!r.ok; why = r.ok ? "" : r.why; uncertain=!!r.uncertain;
  }
  }catch(_){uncertain=true;why="error";}
  const code = ok ? null : errCode(why);
  const mk = await dbCallService("finish_notify", {p_job:job.id,p_claim:claim,p_ok:ok,p_err:code,p_uncertain:uncertain});
  if (!mk.ok) console.error("[site] 알림 결과를 적지 못했습니다 — " + job.id);
  if (!ok) console.warn("[site] 알림을 보내지 못했습니다 (" + job.kind + " · " + info.no + ") — " + code);
  return { kind: job.kind, ok: ok && mk.ok && mk.data==="sent", state: mk.ok ? mk.data : "unknown" };
}

module.exports = { runJob, opsMessage, adminUrl, errCode, FORM_NAME };
