/* ════════════════════════════════════════════════════════════════════
   앱 안에서만 켜지는 다리 (2026-12-10)

   인수인계 앱(app/ · Capacitor)은 이 사이트를 그대로 띄웁니다.
   앱은 사용자 에이전트 끝에 "StorewayApp/<판>" 을 붙이고, 이 파일은
   그 글자가 있을 때만 일합니다 — 브라우저 손님에게는 아무 일도 안 합니다.

   하는 일 둘
   ① <html> 에 is-app — 앱에서 안 맞는 것을 CSS 로 고를 수 있게
   ② 공유 — 안드로이드 앱 화면(WebView)에는 navigator.share 가 없습니다.
      앱의 공유 창(Capacitor Share)으로 이어 줍니다. 광장의 공유 단추가
      navigator.share 를 먼저 찾기 때문에 화면 코드는 안 고칩니다.

   ⚠️ 사용자 에이전트는 꾸밀 수 있습니다. 여기서 켜는 것은 **생김새와
      편의**뿐이고, 권한 · 접수 판단에는 절대 쓰지 마세요.
   ════════════════════════════════════════════════════════════════════ */
(function(){
  var ua = "";
  try{ ua = String(navigator.userAgent || ""); }catch(e){}
  var m = /StorewayApp\/([0-9.]+)/.exec(ua);
  if(!m) return;
  window.AM_APP = { ver: m[1] };
  try{ document.documentElement.classList.add("is-app"); }catch(e){}

  function nativeShare(){
    var C = window.Capacitor;
    return C && C.Plugins && C.Plugins.Share && typeof C.Plugins.Share.share === "function" ? C.Plugins.Share : null;
  }
  if(!navigator.share){
    try{
      navigator.share = function(d){
        var S = nativeShare();
        if(!S) return Promise.reject(new Error("share unavailable"));
        d = d || {};
        return S.share({ title: d.title || "", text: d.text || "", url: d.url || "", dialogTitle: "공유하기" })
          .then(function(){ return undefined; });
      };
    }catch(e){}
  }
})();
