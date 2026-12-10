/* 앱 아이콘 · 스플래시 원본을 그립니다 (사이트 아이콘과 같은 벡터 로고 · js/data/brand.js 의 mark).
   node app/tools/make-assets.js   (저장소 뿌리에서)
   → app/assets/ 에 1024 · 2732 원본 → npx @capacitor/assets generate 가 크기별로 나눕니다 */
const { chromium } = require("/opt/node22/lib/node_modules/playwright");
const fs = require("fs"), path = require("path");
const ROOT = process.cwd();
const sb = { window:{} }; new Function("window", fs.readFileSync(path.join(ROOT,"js/data/brand.js"),"utf8"))(sb.window);
const B = sb.window.AM_BRAND || {};
if(!B.mark) throw new Error("brand.js 에 mark 가 없습니다");
const WAL = "#6A4B3B", CRM = "#FFFCF7", BG = "#F5F0E7";
function mark(x, y, w, fill){
  return '<svg x="'+x+'" y="'+y+'" width="'+w+'" height="'+w+'" viewBox="'+B.markBox+'">'+
    '<path fill="'+fill+'" fill-rule="evenodd" d="'+B.mark+'"/></svg>';
}
function svg(size, bg, inner){
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+size+'" height="'+size+'" viewBox="0 0 '+size+' '+size+'">'+
    (bg ? '<rect width="'+size+'" height="'+size+'" fill="'+bg+'"/>' : '') + inner + '</svg>';
}
const S = 1024, SP = 2732;
const JOBS = [
  ["icon-only.png",        S,  svg(S, WAL, mark(S*.22, S*.22, S*.56, CRM))],
  ["icon-foreground.png",  S,  svg(S, null, mark(S*.30, S*.30, S*.40, CRM))],   /* 안드로이드 적응형: 안전 영역 66% 안 */
  ["icon-background.png",  S,  svg(S, WAL, "")],
  ["splash.png",           SP, svg(SP, BG, mark(SP*.40, SP*.40, SP*.20, WAL))],
  ["splash-dark.png",      SP, svg(SP, BG, mark(SP*.40, SP*.40, SP*.20, WAL))]  /* 밝은 화면만 씁니다 (color-scheme only light) */
];
(async () => {
  const br = await chromium.launch(); const pg = await br.newPage();
  for(const [name, size, s] of JOBS){
    await pg.setViewportSize({ width:size, height:size });
    await pg.setContent('<style>html,body{margin:0;background:transparent}</style>' + s);
    const buf = await pg.screenshot({ type:"png", omitBackground:true, clip:{ x:0, y:0, width:size, height:size } });
    fs.writeFileSync(path.join(ROOT, "app/assets", name), buf);
    console.log("✅ " + name + " " + size);
  }
  await br.close();
})();
