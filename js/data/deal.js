/* ════════════════════════════════════════════════════════════════════
   신청 한 건의 상태 열둘 · 누가 어디로 옮길 수 있는가 (지시서 §8)

   ⚠️⚠️ **key 를 바꾸지 마세요.** 영업 상태 아홉(sales.js)과 같은
   까닭입니다 — 이 값이 DB 행과 감사 기록에 그대로 남습니다. 이름만
   바꾸세요. (DB 쪽 값과 어긋나면 빌드가 멈춥니다 — checkDeal())

   ── 이 파일이 지키는 것 ─────────────────────────────────
   § 8  "고객과 업체, 관리자는 자신의 권한에 맞는 상태만 조회하거나
        변경할 수 있다"
   § 8  "모든 중요한 상태 변경에는 변경자, 변경일시, 사유를 기록한다"
   § 8  "업체가 계약 완료를 신고하더라도 **자동으로 수수료를 확정하지
        않는다**"
   §13  "계약이 성사되지 않았는데 수수료가 확정된 것처럼 처리하지 않음"
   §13  "실제 정산 시스템 구축 전 가짜 결제·정산 완료 상태 생성 금지"

   ⚠️⚠️ 마지막 둘이 이 파일의 존재 이유입니다. 업체가 "계약했습니다"
   를 누르면 상태는 **계약 완료(signed)** 까지만 갑니다. 거기서
   **정산 대기(fee_wait)** 로 넘기는 길은 **관리자 하나**이고, 증빙을
   본 뒤입니다. 그리고 **정산 완료(fee_done)** 는 **실제 입금액이 적혀
   있어야만** 됩니다 — 적혀 있지 않으면 amDealMove() 가 거절합니다.
   ════════════════════════════════════════════════════════════════════ */

/* ── 역할 넷 ─────────────────────────────────────────────────
   ⚠️ `staff`(직원)와 `admin`(관리자)을 갈라 둔 까닭 — 영업 직원이
   배정까지는 하지만 **돈을 확정하지는 못해야** 합니다. 한 사람이
   계약을 따고 수수료까지 확정하면 아무도 교차 확인을 안 합니다. */
window.AM_ROLES = [
  { key:"customer", name:"고객",     lead:"신청하신 사장님" },
  { key:"provider", name:"입점업체", lead:"배정받은 업체" },
  { key:"staff",    name:"직원",     lead:"영업·접수 담당" },
  { key:"admin",    name:"관리자",   lead:"증빙 확인과 정산 승인" }
];

/* ── 상태 열둘 (§8 의 차례 그대로) ───────────────────────────
   who   : 이 상태를 **볼 수 있는** 역할
   money : 이 상태가 **수수료와 관련된 것인가** (true 면 관리자만 옮깁니다)
   end   : 더 갈 곳이 없는 상태 */
window.AM_DEAL_ST = [
  { key:"new",      n:1,  name:"신청 접수",         lead:"접수되었습니다. 내용을 확인하고 있습니다.",
    /* ⚠️ 아직 업체가 정해지지 않았습니다 — provider 가 없습니다 */
    who:["customer","staff","admin"] },
  { key:"check",    n:2,  name:"정보 확인 중",      lead:"적어 주신 내용을 확인하고 있습니다.",
    who:["customer","staff","admin"] },
  { key:"assigned", n:3,  name:"업체 배정",         lead:"조건에 맞는 업체에 요청을 보냈습니다.",
    who:["customer","provider","staff","admin"] },
  { key:"accepted", n:4,  name:"업체 수락",         lead:"업체가 요청을 받았습니다.",
    who:["customer","provider","staff","admin"] },
  { key:"consult",  n:5,  name:"상담 진행",         lead:"업체가 상담을 진행하고 있습니다.",
    who:["customer","provider","staff","admin"] },
  { key:"quoted",   n:6,  name:"견적 전달",         lead:"업체가 견적을 전달했습니다.",
    who:["customer","provider","staff","admin"] },
  { key:"nego",     n:7,  name:"계약 협의",         lead:"조건을 협의하고 있습니다.",
    who:["customer","provider","staff","admin"] },
  { key:"signed",   n:8,  name:"계약 완료",         lead:"계약이 체결되었습니다.",
    who:["customer","provider","staff","admin"] },
  { key:"done",     n:9,  name:"서비스 완료",       lead:"설치·이행이 끝났습니다.",
    who:["customer","provider","staff","admin"] },
  /* ⚠️⚠️ `off` — **번호 순서의 옆길**입니다. 취소와 보류는 번호가
     `signed`(8)보다 뒤인데 **계약이 아닙니다.** 번호만 보고 "계약까지
     간 건" 을 세면 **보류가 계약으로 집계됩니다** — 관리자 화면의
     전환율이 부풀려집니다 (찍어 보고 알았습니다). */
  { key:"lost",     n:10, name:"취소 · 실패",        lead:"이 건은 진행되지 않았습니다.",
    who:["customer","provider","staff","admin"], end:true, off:true },
  /* ⚠️⚠️ **보류는 끝이 아닙니다** (2026-10-09 최종 통합 지시서 §8-3 —
     "취소 · 실패 · 보류 상태를 별도로 관리한다"). `lost` 에는 `end:true` 가
     있고 여기에는 **없습니다** — 다시 돌아올 수 있어야 보류입니다.
     보류를 취소로 써 버리면 "다음 달에 다시 연락주세요" 라고 하신 분의
     건이 **실패로 집계됩니다** — 영업 숫자가 거짓말이 됩니다.
     ⚠️⚠️ **계약 뒤로는 보류가 없습니다.** `signed` · `done` · 정산 쌍은
     돈이 얽혀 있어서 멈추는 것이 아니라 **취소 · 환수**입니다 (§10-3).
     길 표에 그 길을 적지 마세요. */
  { key:"hold",     n:11, name:"보류",              lead:"잠시 멈춰 두었습니다. 다시 진행하실 수 있습니다.",
    who:["customer","provider","staff","admin"], off:true },
  /* ⚠️⚠️ 아래 둘은 **돈** 입니다. 고객 화면에 내지 않습니다 — 손님에게
     "정산" 은 우리와 업체 사이의 일이고, 보여 주면 자기 돈으로 읽힙니다. */
  { key:"fee_wait", n:12, name:"정산 대기",         lead:"수수료가 확정되어 정산을 기다립니다.",
    who:["provider","admin"], money:true },
  { key:"fee_done", n:13, name:"정산 완료",         lead:"입금이 확인되었습니다.",
    who:["provider","admin"], money:true, end:true }
];

/* ── 옮길 수 있는 길 ─────────────────────────────────────────
   [어디서, 어디로, 누가 옮길 수 있나, 무엇을 같이 적어야 하나]

   ⚠️⚠️ **여기에 없는 길은 못 갑니다.** 지어내지 말고 여기에 적으세요.
   ⚠️⚠️ `money:true` 인 상태로 들어가는 길은 **admin 하나**입니다 —
   checkDeal() 이 빌드마다 그것을 봅니다 (§8 · §13). */
window.AM_DEAL_MOVE = [
  ["new",      "check",    ["staff","admin"]],
  ["new",      "lost",     ["staff","admin","customer"], ["why"]],
  ["check",    "assigned", ["staff","admin"],            ["providerId","agree3rd"]],
  ["check",    "lost",     ["staff","admin","customer"], ["why"]],
  /* ⚠️ 2026-11-18 (0084) — 초기에는 운영자가 업체와 통화하고 **대신**
     넘깁니다(업체 계정 없이 수동 운영). 그래서 아래 네 걸음에 직원 ·
     관리자가 들어갔습니다. 0084 의 insert 와 같아야 합니다.
     업체가 거절하면 **실패가 아니라 다시 배정**입니다 — 손님 쪽에서
     보면 아직 진행 중인 건입니다 */
  ["assigned", "accepted", ["provider","staff","admin"]],
  ["assigned", "check",    ["provider","staff","admin"], ["why"]],
  ["assigned", "lost",     ["staff","admin","customer"], ["why"]],
  ["accepted", "consult",  ["provider","staff","admin"]],
  ["accepted", "lost",     ["staff","admin","customer"], ["why"]],
  ["consult",  "quoted",   ["provider","staff","admin"]],
  ["consult",  "lost",     ["staff","admin","customer"], ["why"]],
  ["quoted",   "nego",     ["provider","customer","staff","admin"]],
  ["quoted",   "lost",     ["staff","admin","customer"], ["why"]],
  /* ⚠️⚠️ 업체가 "계약했습니다" 를 누르는 자리입니다. 계약금액을 같이
     적게 합니다 — 안 받으면 수수료를 계산할 근거가 없습니다.
     ⚠️ 여기서 수수료는 **확정되지 않습니다** (§8 마지막 문장). */
  ["nego",     "signed",   ["provider","staff","admin"], ["amount"]],
  ["nego",     "lost",     ["staff","admin","customer"], ["why"]],
  ["signed",   "done",     ["provider","staff","admin"]],
  ["signed",   "lost",     ["admin"],                    ["why"]],
  /* ⚠️⚠️ **수수료가 확정되는 유일한 길** — 관리자만, 증빙을 보고.
     `proof` 는 계약 완료 증빙(§9 "계약 완료 증빙 확인")입니다. */
  ["done",     "fee_wait", ["admin"],                    ["proof","feeId"]],
  ["done",     "lost",     ["admin"],                    ["why"]],
  /* ⚠️⚠️ **실제 입금액이 적혀 있어야만** 됩니다 (§13 가짜 정산 금지) */
  ["fee_wait", "fee_done", ["admin"],                    ["paid"]],
  /* 환수 · 취소 (§9 "취소·환불·환수 조건") */
  ["fee_wait", "lost",     ["admin"],                    ["why"]],

  /* ══ 보류 (§8-3) ═══════════════════════════════════
     ⚠️⚠️ **계약 전까지만** 보류할 수 있습니다 — `signed` 부터는 돈이
     얽혀 있어서 멈추는 것이 아니라 취소 · 환수입니다 (§10-3).
     ⚠️ 왼에 **사유를 받습니다**(`why`) — 왜 멈췄는지가 안 남으면
     다음 사람이 그 건을 어떻게 다루어야 할지 모릅니다 (§8 기록).
     ⚠️⚠️ **보류에서 돈 상태로 가는 길이 없습니다.** 나가는 길은 둘
     — 다시 확인(`check`)하거나 접는 것(`lost`)입니다. */
  ["new",      "hold",     ["staff","admin","customer"], ["why"]],
  ["check",    "hold",     ["staff","admin","customer"], ["why"]],
  ["assigned", "hold",     ["staff","admin","customer"], ["why"]],
  ["accepted", "hold",     ["staff","admin","customer"], ["why"]],
  ["consult",  "hold",     ["staff","admin","customer"], ["why"]],
  ["quoted",   "hold",     ["staff","admin","customer"], ["why"]],
  ["nego",     "hold",     ["staff","admin","customer"], ["why"]],
  /* 다시 진행 — ⚠️ 멈췄던 자리가 아니라 **다시 확인부터** 입니다.
     몇 달 전 조건으로 그대로 이어 붙이면 업체도 가격도 바뎀 수 있습니다. */
  ["hold",     "check",    ["staff","admin"]],
  ["hold",     "lost",     ["staff","admin","customer"], ["why"]]
];

/* ── 읽기 ─────────────────────────────────────────────────── */
window.amDealSt = function(key){
  var L = window.AM_DEAL_ST, i;
  for(i = 0; i < L.length; i++) if(L[i].key === key) return L[i];
  return null;
};

window.amDealStName = function(key){
  var s = window.amDealSt(key);
  return s ? s.name : "";
};

/* 계약이 선 뒤인가 — ⚠️⚠️ **번호만 보고 자르지 마세요.** 취소(10)와
   보류(11)가 `signed`(8)보다 번호가 뒤라 같이 걸립니다. 둘은 계약이
   아니라 옆길(`off`)입니다. 관리자 화면의 "계약까지 간 비율" 이
   이것을 씁니다 — 틀리면 숫자가 조용히 부풀려집니다. */
window.amDealAfterSign = function(key){
  var s = window.amDealSt(key), g = window.amDealSt("signed");
  if(!s || !g || s.off) return false;
  return s.n >= g.n;
};

/* 이 역할이 이 상태를 볼 수 있는가 (§8 "자신의 권한에 맞는 상태만 조회") */
window.amDealCanSee = function(key, role){
  var s = window.amDealSt(key);
  if(!s) return false;
  if(role === "admin") return true;
  return s.who.indexOf(role) >= 0;
};

/* 이 역할이 여기서 갈 수 있는 길들 */
window.amDealMoves = function(from, role){
  return (window.AM_DEAL_MOVE || []).filter(function(m){
    return m[0] === from && m[2].indexOf(role) >= 0;
  });
};

/* ── 옮기기 ───────────────────────────────────────────────────
   ⚠️⚠️ **여기가 §8 을 기계로 지키는 자리입니다.** 변경자 · 사유 ·
   필요한 값이 없으면 **거절합니다.** 돌려주는 것은 "되는가" 가
   아니라 **왜 안 되는가**까지입니다 — 화면이 손님에게 그대로 적을 수
   있어야 합니다.

   ctx : { by, role, why, amount, paid, proof, providerId, agree3rd, feeId }
   돌려주는 것 : { ok:true, log:{...} }  또는  { ok:false, why:"..." } */
window.amDealMove = function(from, to, ctx){
  ctx = ctx || {};
  if(!window.amDealSt(from)) return { ok:false, why:"없는 상태입니다 — " + from };
  if(!window.amDealSt(to))   return { ok:false, why:"없는 상태입니다 — " + to };
  if(from === to)            return { ok:false, why:"같은 상태입니다" };

  var ok = (window.AM_DEAL_MOVE || []).filter(function(m){
    return m[0] === from && m[1] === to;
  });
  if(!ok.length)
    /* ⚠️ 변수 뒤에 조사를 붙이지 않습니다 — 상태 이름이 "취소 · 실패"
       처럼 가운뎃점으로 끝나면 "취소 · 실패 에서" 가 됩니다 (이 저장소가
       "원상복구 에서" 로 겪은 자리). 화살표로 받습니다. */
    return { ok:false, why:"갈 수 없는 길입니다 — " +
      window.amDealStName(from) + " → " + window.amDealStName(to) };

  var move = ok[0];
  if(move[2].indexOf(ctx.role) < 0)
    return { ok:false, why:"이 변경은 " +
      move[2].map(function(r){ return window.amRoleName(r); }).join(" · ") +
      " 만 할 수 있습니다" };

  /* §8 "변경자, 변경일시, 사유를 기록한다" — 변경자가 없으면 기록이
     아닙니다. ⚠️ 나중에 "누가 바꿨지" 를 물을 수 없는 기록은 없는
     기록과 같습니다. */
  if(!ctx.by) return { ok:false, why:"누가 바꾸는지가 없습니다" };

  var need = move[3] || [], miss = [], i, k;
  for(i = 0; i < need.length; i++){
    k = need[i];
    /* ⚠️ `0` 은 값입니다 — 계약금액 0 과 입금액 0 은 "적지 않은 것" 이
       아닙니다 (권리금 "무권리" 에서 겪은 자리). `!x` 로 보면 사라집니다. */
    if(ctx[k] === undefined || ctx[k] === null || ctx[k] === "") miss.push(k);
  }
  if(miss.length)
    return { ok:false, why:"같이 적어야 하는 것이 빠졌습니다 — " +
      miss.map(function(x){ return window.AM_DEAL_NEED[x] || x; }).join(" · ") };

  /* ⚠️⚠️ 제3자 제공 재동의 (개인정보보호법 제17조 제2항).
     배정은 "업체에게 손님 연락처를 넘기는 일" 입니다. 접수 단계의
     동의에는 그것이 **포함되지 않습니다** — 방침 제4조 제3항이 그렇게
     적혀 있습니다. 동의 없이 배정하면 그 자리에서 법 위반입니다. */
  if(to === "assigned" && ctx.agree3rd !== true)
    return { ok:false, why:"업체에 연락처를 전달하는 별도 동의를 받지 못했습니다" };

  return { ok:true, log:{
    from:from, to:to, by:ctx.by, role:ctx.role,
    at:new Date().toISOString(),
    why:ctx.why || ""
  }};
};

/* 빠진 값의 이름 — 화면에 그대로 나갑니다 */
window.AM_DEAL_NEED = {
  why:        "사유",
  amount:     "계약금액",
  paid:       "실제 입금액",
  proof:      "계약 완료 증빙",
  providerId: "배정할 업체",
  agree3rd:   "제3자 제공 동의",
  feeId:      "적용할 수수료 정책"
};

/* ── 배정 한 건의 상태 셋 (`assignment.state`) ────────────────────
   ⚠️⚠️ **신청 상태 열셋과 다른 것입니다.** 이쪽은 "그 업체가 이 건에
   어떻게 답했는가" 이고, 한 신청에 여러 줄이 생길 수 있습니다.
   ⚠️⚠️ **화면에 key 를 그대로 찍지 마세요.** 이 저장소가 포트폴리오에
   `gyeonggi` 를, 자산에 `espresso` 를 그대로 찍은 자리입니다 — 이름을
   찾는 함수가 아예 없어서 났던 사고입니다.
   ⚠️ **거절은 실패가 아닙니다** — 신청은 다시 확인(`check`)으로
   돌아가고, 손님 쪽에서 보면 아직 진행 중인 건입니다.
   ⚠️ key 는 `db/migrations/0001_init.sql` 의 `assignment.state` 이고,
   `checkDealSql()` 이 SQL 이 실제로 쓰는 값과 맞춰 봅니다. */
window.AM_ASSIGN_ST = [
  { key:"sent",     name:"보냈습니다" },
  { key:"accepted", name:"업체가 받았습니다" },
  { key:"declined", name:"업체가 거절했습니다" }
];
window.amAssignName = function(key){
  var L = window.AM_ASSIGN_ST, i;
  for(i = 0; i < L.length; i++) if(L[i].key === key) return L[i].name;
  return "";
};

/* 딱지 색 — ⚠️⚠️ **한 곳입니다.** `/my`(고객 · 업체)와 `/admin`(접수 ·
   배정)이 같은 상태를 서로 다른 색으로 내면 같은 시스템으로 안 읽힙니다.
   처음에 `js/pages/my.js` 안에 적어 두었다가, /admin 이 같은 딱지를
   내면서 **두 벌이 될 자리**라 여기로 올렸습니다 (이 저장소가
   `amCatTo`/`catTo` · 랜딩 아이콘 · 도구 아이콘 표로 겪은 자리).
   ⚠️⚠️ **보류를 취소와 같은 색으로 두지 마세요.** 멈춘 것과 접은 것은
   다른 일이고, 같은 색이면 사장님이 끝난 줄 압니다 (§8-3).
   ⚠️ 쓰는 쪽은 `.myq-st .myq-<이 값>` 입니다 — 글자는 전부 짙은
   단계라 AA 를 넘깁니다 (상태색은 배지 **바탕**용입니다). */
window.amDealTone = function(key){
  var s = window.amDealSt(key);
  if(!s)                return "gray";
  if(s.key === "hold")  return "warn";
  if(s.key === "lost")  return "gray";
  if(s.end)             return "ok";
  return "on";
};

/* ── 운영 단계 여섯 (2026-11-18 STOREWAY 1차 · 관리자 접수함) ─────────
   ⚠️⚠️ **새 상태를 만들지 않습니다.** 상태 열셋(AM_DEAL_ST)과 담당자
   (owner_id)를 직원이 보는 말 여섯으로 **묶어 보기만** 합니다 — 0001 의
   enum · 0004 의 길 표 · 손님 화면이 그대로입니다.
     미배정       new · check 인데 담당자 없음
     연락 대기     new · check 인데 담당자 있음 · 보류(다시 연락할 건)
     업체 응답 대기 assigned · accepted · consult (업체를 연결했고 견적 전)
     견적 · 협의   quoted · nego
     계약          signed · done · fee_wait · fee_done
     종료          lost
   ⚠️ 차례를 바꾸면 접수함 칩 차례가 바뀝니다 (검사가 여섯을 셉니다). */
window.AM_DEAL_STAGE = [
  { key:"unassigned", name:"미배정" },
  { key:"contact",    name:"연락 대기" },
  { key:"vendor",     name:"업체 응답 대기" },
  /* 2026-11-30 — 이 묶음에는 협의(nego)도 들어갑니다. '견적 도착' 이라고만 적어 두면 협의 중인 건이
     '견적 도착' 칩 아래에 보여 "상태가 잘못 나온다" 로 읽혔습니다 (시험판 실검수). key 는 그대로입니다. */
  { key:"quoted",     name:"견적 · 협의" },
  { key:"signed",     name:"계약" },
  { key:"closed",     name:"종료" }
];
window.amDealStage = function(r){
  var st = r && r.state;
  if(st === "lost") return "closed";
  if(st === "signed" || st === "done" || st === "fee_wait" || st === "fee_done") return "signed";
  if(st === "quoted" || st === "nego") return "quoted";
  if(st === "assigned" || st === "accepted" || st === "consult") return "vendor";
  if(st === "hold") return "contact";
  return (r && r.owner_id) ? "contact" : "unassigned";
};

window.amRoleName = function(key){
  var L = window.AM_ROLES || [], i;
  for(i = 0; i < L.length; i++) if(L[i].key === key) return L[i].name;
  return key;
};

/* ════════════════════════════════════════════════════════════════════
   견적 상태 넷 (0008 · 최종 통합 지시서 §4 · §6)

   ⚠️⚠️ **`db/migrations/0008_quote.sql` 의 check 와 같아야 합니다.**
   `build-pages.js` 의 `checkQuoteSql()` 이 빌드마다 맞춰 봅니다 —
   한쪽만 고치면 화면이 모르는 상태가 와서 딱지가 **빈 칸**이 되거나,
   화면이 내는 값을 DB 가 거절합니다 (이 저장소가 배정 상태 ·
   `deal_move` 로 겪은 자리).

   ⚠️ `passed`(고르지 않음)와 `withdrawn`(업체가 거둠)을 **한 가지로
   묶지 마세요.** 앞은 고객이 다른 곳을 고른 것이고 뒤는 업체가 말을
   거둔 것입니다 — 같은 말로 덮으면 "왜 이 견적이 없어졌나" 를 아무도
   못 댑니다. 그래서 거둔 견적은 고객 화면에 아예 안 보이고(RLS),
   고르지 않은 견적은 그대로 보입니다.
   ════════════════════════════════════════════════════════════════════ */
window.AM_QUOTE_ST = [
  { key:"open",      name:"받은 견적",   tone:"on"   },
  { key:"chosen",    name:"고른 견적",   tone:"ok"   },
  { key:"passed",    name:"고르지 않음", tone:"gray" },
  { key:"withdrawn", name:"업체가 거둠", tone:"gray" }
];
window.amQuoteSt = function(key){
  var L = window.AM_QUOTE_ST, i;
  for(i = 0; i < L.length; i++) if(L[i].key === key) return L[i];
  return null;
};
window.amQuoteName = function(key){
  var s = window.amQuoteSt(key);
  return s ? s.name : "";
};
window.amQuoteTone = function(key){
  var s = window.amQuoteSt(key);
  return s ? s.tone : "gray";
};

/* ════════════════════════════════════════════════════════════════════
   업체 입점 신청 상태 넷 (0016 · 2026-10-25 진단 P1-7)

   `/join` 으로 들어온 입점 신청이 어디까지 갔는지입니다.

   ⚠️⚠️ **신청(`request`) 상태 열셋과 다른 것입니다.** 이쪽은 **업체가
   우리에게** 등록을 신청한 것이고, 그쪽은 **손님이 서비스를** 신청한
   것입니다 — 같은 딱지로 섞으면 접수 목록과 입점 목록이 한 통이 됩니다.

   ⚠️⚠️ **`db/migrations/0016_provider_apply.sql` 의 enum 과 같아야
   합니다.** 어긋나면 화면이 모르는 값이 와서 딱지가 **빈 칸**이 되거나
   (`amApplyName()` 이 빈 문자열을 돌려줍니다), 화면이 내는 값을 DB 가
   거절합니다 — `checkDealSql()` 이 빌드마다 맞춰 봅니다.

   ⚠️ **`drop`(진행 안 함)을 끝으로 닫지 않았습니다.** 다시 `called` 로
   되돌릴 수 있습니다 — "지금은 생각이 없다" 가 반 년 뒤에도 그런 것은
   아닙니다 (보류에 `end:true` 를 안 붙인 그 자리).
   ════════════════════════════════════════════════════════════════════ */
window.AM_APPLY_ST = [
  { key:"new",    name:"새 신청",     tone:"on"   },
  { key:"called", name:"통화함",      tone:"warn" },
  { key:"done",   name:"등록 완료",   tone:"ok"   },
  { key:"drop",   name:"진행 안 함",  tone:"gray" }
];
window.amApplySt = function(key){
  var L = window.AM_APPLY_ST, i;
  for(i = 0; i < L.length; i++) if(L[i].key === key) return L[i];
  return null;
};
window.amApplyName = function(key){
  var s = window.amApplySt(key);
  return s ? s.name : "";
};
window.amApplyTone = function(key){
  var s = window.amApplySt(key);
  return s ? s.tone : "gray";
};

/* 부가세 표기 — ⚠️ 금액만 적어 두면 둘을 견줄 수가 없습니다
   (한 곳은 별도, 한 곳은 포함이면 실제로 내는 돈이 10% 다릅니다).
   ⚠️⚠️ **여기서 세금을 계산하지 않습니다** — 요율을 박아 두면 바뀌는
   날부터 거짓말입니다 (이 저장소가 4대보험에서 적어 둔 그 규칙).
   적는 것은 **업체가 어떻게 적었는가**까지입니다. */
/* 2026-12-03 대표 결정 — 금액 바로 옆에 '부가세 포함 / 별도 / 확인 필요' 를 **저장값 그대로** 냅니다.
   ⚠️ 값이 없거나 모르는 값이면 '별도' 로 짐작하지 않고 '부가세 확인 필요' 입니다 (전에는 별도로 떨어졌습니다).
   ⚠️ free(면세)는 저장값이 실제로 있는 선택지라 그대로 '면세' 입니다. */
window.amQuoteVat = function(key){
  if(key === "incl") return "부가세 포함";
  if(key === "add")  return "부가세 별도";
  if(key === "free") return "면세";
  return "부가세 확인 필요";
};
/* 금액 옆 딱지 — 글자 + 색(상태를 색만으로 말하지 않습니다) */
window.amQuoteVatTag = function(key){
  var k = (key === "incl" || key === "add" || key === "free") ? key : "ask";
  return '<span class="vat-tag vat-'+k+'">'+window.amQuoteVat(key)+'</span>';
};

/* ── 쪽(side) 이름 넷 ────────────────────────────────────────────
   > `db/migrations/0001_init.sql` 133줄 — `side` 는
   > **start | ops | transfer | close** 넷입니다.

   ⚠️⚠️ **세 곳이 이것을 손으로 적고 있었고 셋 다 틀렸습니다.**
   2026-10-18 전체 점검에서 재서 찾았습니다 —

   | 어디 | 어떻게 틀렸나 |
   |---|---|
   | 신청 화면의 고르개 | `transfer` 선택지가 **없었습니다** |
   | 접수 글의 "상황" 칸 | `close` 가 아니면 전부 **"창업 · 시작"** |
   | 관리자 접수 목록 | `ops` · `transfer` 가 **빈 칸** |

   운영 중인 사장님이 "창업" 으로, 양도양수가 "창업" 으로 접수되면
   배정하는 직원이 그것을 보고 **엉뚱한 업체**를 찾습니다 — 2026-10-18
   에 `ops` 하나를 고치고도 `transfer` 가 같은 자리에 남아 있었습니다.
   ⚠️ **이제 이름은 여기 한 곳입니다.** 화면에 적지 마세요. */
window.AM_SIDES = [
  { key:"start",    name:"창업 · 시작",   short:"창업",   pick:"/startup#pick",
    say:"창업 — 시작하려고 합니다" },
  { key:"ops",      name:"운영",          short:"운영",   pick:"/operation#pick",
    say:"운영 — 장사하면서 필요합니다" },
  { key:"transfer", name:"인수 · 양도",   short:"양도양수", pick:"/transfer#pick",
    say:"인수 · 양도 — 매장을 받거나 넘깁니다" },
  { key:"close",    name:"폐업·철거",   short:"폐업",   pick:"/closure#pick",
    say:"폐업 — 정리하려고 합니다" }
];
window.amSide = function(key){
  var L = window.AM_SIDES, i;
  for(i = 0; i < L.length; i++) if(L[i].key === key) return L[i];
  return null;
};
/* ⚠️ 모르는 값에는 **빈 문자열**입니다 — 자리표시자를 찍지 않습니다
   (절대 규칙 2). 옛 접수에 없는 값이 들어 있을 수 있습니다. */
window.amSideName = function(key){
  var s = window.amSide(key);
  return s ? s.name : "";
};

/* ════════════════════════════════════════════════════════════════════
   고객에게 보이는 상태 — 신청 전체 + 서비스별 (2026-11-26)

   ⚠️⚠️ **신청 단위로 배정하면 서비스 항목의 상태는 움직이지 않습니다.**
   move_state() 는 request.state 만 바꾸고 request_item.state 는 'new'
   그대로입니다. 그래서 계약까지 간 건을 고객이 조회하면 "진행 중 ·
   서비스 둘 다 신청 접수" 로 보였습니다 — 신청 전체 상태를 화면이 아예
   안 쓰고 있었습니다.

   규칙은 둘뿐입니다.
   ① 맨 위 상태는 **신청 전체 상태**입니다.
   ② 항목이 'new' 인데 신청 전체는 그보다 나아갔으면 그 항목은 **따로
      진행된 기록이 없는 것**이라 신청 전체 상태를 따라 보입니다
      (own:false). 항목이 'new' 가 아니면 **실제로 따로 진행된 것**이라
      그 상태를 그대로 냅니다 (own:true).

   ⚠️⚠️ **정산 상태(fee_wait · fee_done)를 고객에게 보이지 마세요.**
   우리와 업체 사이의 일이라 보이면 자기가 내는 돈으로 읽힙니다 —
   고객 화면에서는 '서비스 완료' 로 접습니다.
   ⚠️ 비회원 본인 조회(myLkView)와 회원 /my(MyReqList)가 **둘 다**
   이것을 부릅니다 — 한쪽에만 적으면 같은 건이 두 화면에서 다르게 보입니다. */
window.amCustSt = function(key){
  return (key === "fee_wait" || key === "fee_done") ? "done" : (key || "new");
};
window.amReqItemsView = function(reqState, items){
  var rs = window.amCustSt(reqState);
  return (items || []).map(function(it){
    var own = !!(it && it.state && it.state !== "new");
    var st  = own ? window.amCustSt(it.state) : (rs === "new" ? "new" : rs);
    /* rec — 항목에 따로 진행된 기록이 실제로 있는가 · own — 딱지를 안 붙여도 되는가 */
    return { service_id: it && it.service_id, state: st, rec: own, own: own || rs === "new" };
  });
};
/* 서비스 여럿일 때의 셈 — 위 규칙을 지난 상태로 셉니다 (DB 의 rollup 은
   항목 상태만 세서 신청 단위 진행을 못 봅니다). */
window.amReqTally = function(reqState, items){
  var v = window.amReqItemsView(reqState, items), t = { total:v.length, open:0, done:0, hold:0, lost:0,
    rec: v.some(function(x){ return x.rec; }) };
  v.forEach(function(x){
    if(x.state === "done")      t.done++;
    else if(x.state === "hold") t.hold++;
    else if(x.state === "lost") t.lost++;
    else                        t.open++;
  });
  t.phase = t.total === 0 ? "none" : t.open > 0 ? "open" : t.hold > 0 ? "hold" : t.done > 0 ? "done" : "lost";
  return t;
};

/* ════════════════════════════════════════════════════════════════════
   고객에게 보이는 상태 — 2026-11-28 대표 지시 (견적 신청 완료 → 내 기록 → 견적 확인)

   서버 상태(AM_DEAL_ST 열셋)를 고객 말 여섯 갈래로 묶습니다. **새 상태가 아닙니다.**

     new                         → 접수됨
     check                       → 내용 확인 중
     assigned · accepted · consult → 업체 답변 대기
     quoted                      → 견적 도착   ⚠️ **볼 수 있는 견적이 있을 때만** — 없으면 '업체 답변 대기'
     (고객이 하나를 골랐으면)     → 견적 선택함
     nego                        → 조건 협의 중 (2026-12-03 — 견적 선택 · 협의 · 계약 완료를 가릅니다)
     signed · done · fee_*       → 계약 완료   (done 은 '작업 완료')
     hold                        → 잠시 멈춤
     lost                        → 종료

   ⚠️⚠️ 관리자 상태값만 'quoted' 로 바뀌고 고객에게 공개된 견적이 없으면 '견적 도착' 이라 하지 않습니다.
   ⚠️ 수수료 · 정산(fee_*)은 고객에게 안 보입니다 — 계약 완료로 접습니다.
   ⚠️ 모르는 값(옛 상태 · 이력 일부 없음)은 '접수됨' 으로 두지 않고 그 이름을 그대로 냅니다. */
window.AM_CUST_VIEW = {
  new:      { name:"접수됨",         tone:"on",   next:"운영자가 신청 내용을 확인하고 있습니다." },
  check:    { name:"내용 확인 중",   tone:"on",   next:"적어 주신 내용을 확인한 뒤 조건에 맞는 업체를 찾습니다." },
  wait:     { name:"업체 답변 대기", tone:"on",   next:"업체가 내용을 보고 견적을 준비하면 여기에 나옵니다." },
  quote:    { name:"견적 도착",     tone:"warn", next:"받은 견적을 확인하고 고르실 수 있습니다." },
  /* 2026-11-30 — 고객이 '이 견적으로 하겠습니다' 를 누른 뒤 (견적 하나가 chosen · 서버 상태는 quoted/nego 그대로).
     ⚠️ 고른 것이 곧 계약이 아닙니다 — "계약" 이라고 쓰지 않습니다. */
  picked:   { name:"견적 선택함",   tone:"on",   next:"고르신 견적을 업체에 전달했습니다. 업체와 조건을 맞춘 뒤 계약으로 넘어갑니다." },
  /* 2026-12-03 — 서버 상태가 협의(nego)면 '견적 도착' 으로 묶지 않습니다. 고른 뒤 업체와 조건을 맞추는 단계이고
     ⚠️ 아직 계약이 아닙니다. 볼 수 있는 견적이 없으면 위와 같이 '업체 답변 대기' 입니다. */
  nego:     { name:"조건 협의 중", tone:"on",   next:"업체와 금액 · 범위 · 일정을 맞추고 있습니다. 아직 계약 전입니다." },
  signed:   { name:"계약 완료",     tone:"ok",   next:"계약이 체결되었습니다. 일정은 업체와 직접 맞추십니다." },
  done:     { name:"작업 완료",     tone:"ok",   next:"작업이 끝났습니다." },
  hold:     { name:"잠시 멈춤",     tone:"warn", next:"진행을 잠시 멈췄습니다. 다시 시작하시려면 문의해 주세요." },
  lost:     { name:"종료",          tone:"gray", next:"이 신청은 종료되었습니다." }
};
window.amCustView = function(state, visibleQuotes, picked){
  var k = String(state || "");
  var g = { new:"new", check:"check", assigned:"wait", accepted:"wait", consult:"wait",
            quoted:"quote", nego:"nego", signed:"signed", done:"done", fee_wait:"done", fee_done:"done",
            hold:"hold", lost:"lost" }[k];
  if((g === "quote" || g === "nego") && !(visibleQuotes > 0)) g = "wait";
  if(g === "quote" && picked === true) g = "picked";
  if(!g){ return { key:k, name:(typeof amDealStName === "function" ? amDealStName(k) : k) || "확인 중", tone:"gray", next:"" }; }
  var v = window.AM_CUST_VIEW[g];
  return { key:g, name:v.name, tone:v.tone, next:v.next };
};
