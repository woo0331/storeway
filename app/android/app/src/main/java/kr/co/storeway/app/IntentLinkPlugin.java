package kr.co.storeway.app;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import com.getcapacitor.Plugin;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * 카카오 로그인 화면 등이 여는 intent:// 주소를 처리합니다.
 *
 * 앱 화면(WebView)은 intent:// 를 스스로 못 엽니다. 그대로 두면
 * "카카오톡으로 로그인" 을 누른 손님이 아무 반응 없는 화면을 봅니다.
 *  ① 해당 앱(카카오톡 등)이 깔려 있으면 그 앱을 엽니다
 *  ② 없으면 주소에 적힌 대체 웹 주소(browser_fallback_url)를 앱 안에서 엽니다
 *  ③ 그것도 없으면 플레이스토어의 그 앱 화면으로 보냅니다
 *
 * ⚠️ 보안 — 다른 앱의 내부 화면을 몰래 여는 데 쓰이지 않게
 *    selector 를 지우고 BROWSABLE 로 제한합니다 (구글 권장 방식).
 */
@CapacitorPlugin(name = "IntentLink")
public class IntentLinkPlugin extends Plugin {

    @Override
    public Boolean shouldOverrideLoad(Uri url) {
        if (url == null || url.getScheme() == null) return null;
        if (!"intent".equalsIgnoreCase(url.getScheme())) return null;

        Intent intent;
        try {
            intent = Intent.parseUri(url.toString(), Intent.URI_INTENT_SCHEME);
        } catch (Exception e) {
            return true; // 읽을 수 없는 주소 — 아무것도 열지 않습니다
        }
        intent.addCategory(Intent.CATEGORY_BROWSABLE);
        intent.setComponent(null);
        intent.setSelector(null);

        try {
            getActivity().startActivity(intent);
            return true;
        } catch (ActivityNotFoundException ignored) {
            // 앱이 없습니다
        }

        String fallback = intent.getStringExtra("browser_fallback_url");
        if (fallback != null && (fallback.startsWith("https://") || fallback.startsWith("http://"))) {
            getBridge().getWebView().post(() -> getBridge().getWebView().loadUrl(fallback));
            return true;
        }

        String pkg = intent.getPackage();
        if (pkg != null && pkg.matches("[A-Za-z0-9._]+")) {
            try {
                getActivity().startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + pkg)));
            } catch (ActivityNotFoundException e) {
                getActivity().startActivity(new Intent(Intent.ACTION_VIEW,
                    Uri.parse("https://play.google.com/store/apps/details?id=" + pkg)));
            }
        }
        return true;
    }
}
