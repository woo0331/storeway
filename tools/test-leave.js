/* 회원 탈퇴 끝까지 눌러 보기 (2026-12-10 · db/migrations/0092_storeway_leave.sql)

       LS_OPEN="quote,close" node tools/local-stack.js   (다른 창)
       node tools/test-leave.js

   ⚠️ 로컬 시험 스택(실제 Postgres + PostgREST)에서만 돕니다 — 운영 · 시험 DB 를 건드리지 않습니다.
      스택이 안 떠 있으면 통과로 치지 않고 exit 2 로 끝냅니다.
   ⚠️ 시험 계정(lv-*@example.test) · 신청 · 업체는 이 로컬 DB 안에서 이 검사가 그 자리에서 만든 것입니다.

   보는 것
     ⚠️⚠️ 운영 DB 는 골프올인원과 로그인을 같이 씁니다. 그래서 "다른 서비스 표" 를 흉내 낸
        lv_other_app(by_user → auth.users on delete cascade)을 이 로컬 DB 에 만들어 둘 다 봅니다.
     ① 고객 — 지워지는 것 · 남는 것 안내 · 진행 중인 신청 알림 · 이유 + 확인 전에는 못 누름
              → 탈퇴 → 계정 · 메모장은 지워지고 · 신청 줄은 남되 "누가" 만 비고 · 이유는 누구인지 없이 남음
              → 이 브라우저의 로그인도 지워짐 · 같은 토큰으로 다시 못 씀
     ② 업체 — 진행 중인 배정이 있으면 막힘 (계정 그대로)
     ③ 직원 — 탈퇴 줄이 아예 없음 · 서버로 직접 보내도 막힘
     ④ 서버 — 이유 · 확인 없이 / 로그인 없이 / 요청에 남의 아이디를 실어도 → 지우지 않음
     ⑤ 360 · 390 · 1440 — 가로 넘침 없음 · 누름 44px · JS 오류 없음 */
const { chromium } = require("/opt/node22/lib/node_modules/playwright");
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const ROOT = path.resolve(__dirname, "..");
const APP = "http://127.0.0.1:8970", GW = "http://127.0.0.1:8971";
let env; try{ env = JSON.parse(fs.readFileSync(path.join(ROOT, "out/local-stack/env.json"), "utf8")); }catch(e){ env = null; }
const PSQL = q => execFileSync("/usr/lib/postgresql/16/bin/psql", ["-h","127.0.0.1","-p","55432","-U","postgres","-At","-c", q]).toString().trim();
const SHOTS = process.env.LV_SHOTS || "";
let bad = 0;
const say = (ok, n, x) => { console.log((ok ? "  ✅ " : "  ❌ ") + n + (x ? "  — " + x : "")); if(!ok) bad++; };

async function sessionFor(email, role, pid){
  const H = { apikey:env.SUPABASE_SERVICE_KEY, authorization:"Bearer " + env.SUPABASE_SERVICE_KEY, "content-type":"application/json" };
  await fetch(GW + "/auth/v1/admin/users", { method:"POST", headers:H, body:JSON.stringify({ email }) });
  const u = PSQL("select id from auth.users where email='" + email + "'");
  PSQL("set session_replication_role = replica; insert into account(id,role,provider_id,name) values('" + u + "','" + role + "'," +
       (pid ? "'" + pid + "'" : "null") + ",'시험 " + role + "') on conflict (id) do update set role=excluded.role, provider_id=excluded.provider_id");
  const g = await (await fetch(GW + "/auth/v1/admin/generate_link", { method:"POST", headers:H, body:JSON.stringify({ type:"magiclink", email }) })).json();
  const s = await (await fetch(GW + "/auth/v1/verify", { method:"POST", headers:{ apikey:env.SUPABASE_ANON_KEY, "content-type":"application/json" },
    body:JSON.stringify({ type:"magiclink", token_hash:g.hashed_token }) })).json();
  s.uid = u; return s;
}
function addRequest(no, uid, state){
  PSQL("set session_replication_role = replica; insert into request(no,user_id,side,cat,name,tel,agree_at,state) values('" + no + "'," +
       (uid ? "'" + uid + "'" : "null") + ",'close','demolish','시험고객','01000000000',now(),'" + state + "') returning id");
  return PSQL("select id from request where no='" + no + "'");
}
const api = (tk, body) => fetch(APP + "/api/auth", { method:"POST",
  headers:Object.assign({ "content-type":"application/json", origin:APP, referer:APP + "/my" }, tk ? { authorization:"Bearer " + tk } : {}),
  body:JSON.stringify(body) }).then(async r => ({ status:r.status, d:await r.json().catch(() => ({})) }));

(async () => {
  try{ PSQL("select count(*) from account_leave"); }
  catch(e){ console.log("⏭  로컬 스택(+ 0092)이 없어 돌리지 않았습니다 — 통과로 치지 않습니다"); process.exit(2); }
  if(!env){ console.log("⏭  out/local-stack/env.json 이 없습니다"); process.exit(2); }

  /* 몇 번 돌려도 같게 — ⚠️ 127.0.0.1:55432 로컬 임시 클러스터 전용 */
  PSQL("set session_replication_role = replica; delete from assignment where provider_id='lv-pv'; delete from request where no like 'LV-%'; " +
       "delete from account_leave; delete from auth.users where email like 'lv-%@example.test'; delete from provider where id='lv-pv'");
  PSQL("set session_replication_role = replica; insert into provider(id,name) values('lv-pv','시험 철거')");
  PSQL("create table if not exists public.lv_other_app (id serial primary key, by_user uuid not null references auth.users(id) on delete cascade, memo text)");
  PSQL("delete from public.lv_other_app; delete from square_post where title like 'LV-%'");

  const br = await chromium.launch();
  const page = async (W, s) => {
    const c = await br.newContext({ viewport:{ width:W, height:W < 900 ? 844 : 900 } });
    if(s) await c.addInitScript(x => { if(!sessionStorage.getItem("lv-seeded")){ localStorage.setItem("am.auth.v1", x); sessionStorage.setItem("lv-seeded","1"); } }, JSON.stringify(s));
    c.on("dialog", d => d.accept());
    const p = await c.newPage(); p.setDefaultTimeout(12000);
    const errs = []; p.on("pageerror", e => errs.push(e.message)); p._errs = errs;
    return { c, p };
  };

  /* ① 고객 */
  for(const W of [360, 390, 1440]){
    console.log("\n① 고객 탈퇴 — " + W + "px");
    const C = await sessionFor("lv-cust-" + W + "@example.test", "customer");
    const rid = addRequest("LV-" + W, C.uid, "consult");
    PSQL("set session_replication_role = replica; insert into user_state(account_id, pick) values('" + C.uid + "','[\"demolish\"]'::jsonb) on conflict do nothing");
    PSQL("insert into square_post(author_id,category,title,body) values('" + C.uid + "','today','LV-" + W + "','시험 글')");
    const spid = PSQL("select id from square_post where title='LV-" + W + "'");
    PSQL("insert into square_comment(post_id,author_id,body,operator) values('" + spid + "','" + C.uid + "','시험 댓글',false)");
    /* 390px 사람만 "다른 서비스" 에도 흔적이 있습니다 → 로그인 계정은 남아야 합니다 */
    const OTHER = W === 390;
    if(OTHER) PSQL("insert into public.lv_other_app(by_user, memo) values('" + C.uid + "','골프 예약 흉내')");
    const { c, p } = await page(W, C);
    await p.goto(APP + "/my"); await p.waitForTimeout(1500);
    say(await p.locator("#my-lv").count() === 1, "내 기록 맨 아래에 '회원 탈퇴' 줄");
    await p.locator("#my-lv summary").click(); await p.waitForTimeout(1200);
    const t = await p.locator("#my-lv-b").innerText();
    say(/지워지는 것/.test(t) && /남는 것/.test(t), "지워지는 것 · 남는 것을 먼저 알림");
    say(/개인정보처리방침/.test(t) && !/5년/.test(t), "보관 기간은 방침과 같은 말 (지어낸 5년 없음)");
    say(/진행 중인 신청이 1건/.test(t), "진행 중인 신청 1건을 알림");
    say(await p.locator("#my-lv-go").isDisabled(), "이유 · 확인 전에는 탈퇴 단추가 안 눌림");
    await p.locator('input[name="my-lv-why"][value="closed"]').check();
    say(await p.locator("#my-lv-go").isDisabled(), "이유만 골라도 아직 안 눌림 (확인 표시가 필요)");
    await p.locator("#my-lv-ok").check();
    say(!(await p.locator("#my-lv-go").isDisabled()), "이유 + 확인이면 눌림");
    const sml = await p.evaluate(() => [].slice.call(document.querySelectorAll("#my-lv summary, .my-lv-r, #my-lv-go"))
      .filter(e => e.getBoundingClientRect().height < 44).length);
    say(sml === 0, "누르는 자리 높이 44px 이상", sml + "개 작음");
    say(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), "가로 넘침 없음");
    if(SHOTS) await p.locator("#my-lv").screenshot({ path:path.join(SHOTS, "leave-panel-" + W + ".png") });
    await p.locator("#my-lv-go").click(); await p.waitForTimeout(1500);
    const done = await p.locator("#my-lv-done").innerText().catch(() => "");
    say(/탈퇴가 끝났습니다/.test(done), "끝났다는 화면");
    if(SHOTS) await p.screenshot({ path:path.join(SHOTS, "leave-done-" + W + ".png") });
    say(await p.evaluate(() => !localStorage.getItem("am.auth.v1")), "이 브라우저의 로그인도 지워짐");
    if(!OTHER){
      say(PSQL("select count(*) from auth.users where id='" + C.uid + "'") === "0", "DB: 다른 서비스에 흔적이 없으면 로그인 계정까지 지워짐");
      say(PSQL("select count(*) from account where id='" + C.uid + "'") === "0", "DB: 회원 정보(account) 지워짐");
    } else {
      say(PSQL("select count(*) from auth.users where id='" + C.uid + "'") === "1", "DB: 다른 서비스에 흔적이 있으면 로그인 계정은 **남김**");
      say(PSQL("select count(*) from public.lv_other_app where by_user='" + C.uid + "'") === "1", "DB: 다른 서비스 데이터 그대로");
      say(PSQL("select coalesce(name,'(비어 있음)') from account where id='" + C.uid + "'") === "(비어 있음)", "DB: 인수인계 표시 이름은 비움");
      say(/다른 서비스가 있어/.test(done), "화면: 다른 서비스 계정은 그대로라고 알림");
    }
    say(PSQL("select count(*) from user_state where account_id='" + C.uid + "'") === "0", "DB: 회원 메모장(user_state) 지워짐");
    say(PSQL("select count(*) from square_post where id='" + spid + "' and author_id is null") === "1", "DB: 광장 글은 남고 작성자 연결만 끊김");
    say(PSQL("select count(*) from square_comment where post_id='" + spid + "' and author_id is null") === "1", "DB: 광장 댓글도 남고 작성자 연결만 끊김");
    say(PSQL("select login_kept::text from account_leave order by id desc limit 1") === String(OTHER), "DB: 탈퇴 기록에 로그인 남김 여부가 맞게 적힘");
    say(PSQL("select coalesce(user_id::text,'(비어 있음)') || '|' || name from request where id='" + rid + "'") === "(비어 있음)|시험고객",
        "DB: 신청 기록은 남고 계정 연결만 끊김");
    say(PSQL("select count(*) from account_leave where reason='closed'") !== "0", "DB: 탈퇴 이유가 남음");
    say(PSQL("select count(*) from information_schema.columns where table_name='account_leave' and column_name ~ '(user|account|email|name)'") === "0",
        "DB: 탈퇴 이유 표에 누구인지 적는 칸이 없음");
    if(!OTHER){ const again = await api(C.access_token, { op:"leave_check" });
      say(again.status === 401, "지운 계정의 토큰으로는 다시 못 씀", String(again.status)); }
    await p.goto(APP + "/my"); await p.waitForTimeout(1200);
    say(await p.locator("#my-lv").count() === 0, "다시 열면 로그인 전 화면 (탈퇴 줄 없음)");
    say(p._errs.length === 0, "JS 오류 없음", p._errs.join(" | "));
    await c.close();
  }

  /* ② 업체 — 진행 중인 배정이 있으면 막힘 */
  console.log("\n② 업체 — 진행 중인 배정");
  const P = await sessionFor("lv-pv@example.test", "provider", "lv-pv");
  const prq = addRequest("LV-PV", null, "assigned");
  PSQL("set session_replication_role = replica; insert into assignment(request_id,provider_id,state,agree3rd_at) values('" + prq + "','lv-pv','accepted',now())");
  { const { c, p } = await page(390, P);
    await p.goto(APP + "/my"); await p.waitForTimeout(1500);
    await p.locator("#my-lv summary").click(); await p.waitForTimeout(1200);
    const t = await p.locator("#my-lv-b").innerText();
    say(/진행 중인 배정 건이 1건/.test(t) && await p.locator("#my-lv-go").count() === 0, "화면: 막는 까닭을 말하고 탈퇴 단추를 안 냄");
    if(SHOTS) await p.locator("#my-lv").screenshot({ path:path.join(SHOTS, "leave-provider-390.png") });
    await c.close(); }
  const pr = await api(P.access_token, { op:"leave", reason:"done", confirm:true });
  say(pr.status === 409 && /배정/.test(pr.d.error || ""), "서버로 직접 보내도 막힘", pr.status + " " + (pr.d.error || ""));
  say(PSQL("select count(*) from auth.users where id='" + P.uid + "'") === "1", "DB: 업체 계정 그대로");

  /* ③ 직원 */
  console.log("\n③ 직원");
  const S = await sessionFor("lv-staff@example.test", "staff");
  { const { c, p } = await page(390, S);
    await p.goto(APP + "/my"); await p.waitForTimeout(1500);
    say(await p.locator("#my-lv").count() === 0, "화면: 탈퇴 줄이 아예 없음");
    await c.close(); }
  const sr = await api(S.access_token, { op:"leave", reason:"done", confirm:true });
  say(sr.status === 409 && /직원/.test(sr.d.error || ""), "서버로 직접 보내도 막힘", sr.status + " " + (sr.d.error || ""));
  say(PSQL("select count(*) from auth.users where id='" + S.uid + "'") === "1", "DB: 직원 계정 그대로");

  /* ④ 서버 */
  console.log("\n④ 서버 자물쇠");
  const X = await sessionFor("lv-x@example.test", "customer");
  const V = await sessionFor("lv-victim@example.test", "customer");
  const n0 = PSQL("select count(*) from account_leave");
  let r = await api(X.access_token, { op:"leave", confirm:true });
  say(r.status === 400, "이유 없이 → 거절", String(r.status));
  r = await api(X.access_token, { op:"leave", reason:"done" });
  say(r.status === 400, "확인 표시 없이 → 거절", String(r.status));
  r = await api(X.access_token, { op:"leave", reason:"hack", confirm:true });
  say(r.status === 400, "모르는 이유 → 거절", String(r.status));
  r = await api(null, { op:"leave", reason:"done", confirm:true });
  say(r.status === 401, "로그인 없이 → 거절", String(r.status));
  r = await api(X.access_token, { op:"leave", reason:"done", confirm:true, uid:V.uid, user_id:V.uid, sub:V.uid });
  say(r.status === 200 && PSQL("select count(*) from auth.users where id='" + V.uid + "'") === "1"
      && PSQL("select count(*) from auth.users where id='" + X.uid + "'") === "0",
      "요청에 남의 아이디를 실어도 **자기 계정만** 지워짐");
  say(PSQL("select count(*) from account_leave") === String(+n0 + 1), "거절된 요청은 이유를 남기지 않음");

  await br.close();
  console.log("\n" + (bad ? "❌ " + bad + "개 실패" : "✅ 전부 통과"));
  process.exit(bad ? 1 : 0);
})().catch(e => { console.log("❌ " + e.message); process.exit(1); });
