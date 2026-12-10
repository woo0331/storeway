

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
