var SQUARE_TABS = {
  today:"자유 이야기", question:"질문·고민", review:"후기·노하우", diary:"장사 일기", startup:"창업 준비",
  operation:"매장 운영", support:"지원사업·정보", transfer:"매장·집기 거래", closure:"폐업·정리"
};
var SQUARE_INDUSTRIES = [
  "외식업", "카페·베이커리", "주점", "정육·식품", "소매업", "편의점·무인매장",
  "미용·뷰티", "교육업", "운동·여가", "숙박업", "온라인 판매", "도매업", "제조·가공업", "서비스업", "기타"
];


function HomeSquare(){
  return '<section class="w square-home" aria-labelledby="square-home-title"><div class="square-home-card home-square-board">'+
    '<div class="square-home-copy"><h2 id="square-home-title">사장님 광장</h2>'+
      '<p>장사 고민을 물어보고 다른 사장님의 경험을 살펴보세요.</p>'+
      '<div class="square-actions">'+squareLink("/square?tab=question&write=1","질문 남기기")+
        squareLink("/square","광장 전체 보기","square-outline")+'</div>'+
      '<nav class="home-square-topics" aria-label="광장 주제">'+
        ["question","review","operation","support"].map(function(topic){
          return squareLink(squareBoardPath(topic),SQUARE_TABS[topic],"square-outline");
        }).join("")+'</nav></div>'+
    '<div class="home-square-recent"><h3>최근 글</h3><div id="home-square-recent" aria-live="polite">'+
      '<p>게시글을 불러오는 중입니다.</p></div></div></div></section>';
}

async function homeSquareLoad(){
  var feed = document.getElementById("home-square-recent");
  if(!feed) return;
  try{
    var data = await squareApi("list",{offset:0});
    if(!Array.isArray(data.posts)) throw new Error("게시글 응답 오류");
    if(!feed.isConnected) return;
    var posts = data.posts.slice(0,3);
    feed.innerHTML = posts.length ? '<ul>'+posts.map(function(post){
      return '<li><a href="'+squarePostPath(post.id)+'"><span>'+
        esc(SQUARE_TABS[post.category] || "사장님 이야기")+'</span><b>'+esc(post.title)+'</b></a></li>';
    }).join("")+'</ul>' : '<p>아직 게시글이 없어요. 첫 질문을 남겨주세요.</p>';
  }catch(error){
    if(feed.isConnected) feed.innerHTML = '<p>최근 글을 불러오지 못했어요.</p>'+squareLink("/square","광장에서 다시 보기","square-outline");
  }
}

function PageSquare(){
  return '<div class="square-surface"><section class="square" id="square">'+
    squareList(null, squareCategory(new URLSearchParams(location.search)), 0)+
    '</section></div>';
}

function squareCategory(query){
  return Object.keys(SQUARE_TABS).includes(query.get("tab")) ? query.get("tab") : "";
}

function squareBoardPath(category, options){
  var query = new URLSearchParams(options);
  if(category) query.set("tab",category);
  return "/square" + (query.size ? "?" + query.toString() : "");
}

function squareAuth(){
  var timer;
  return Promise.race([
    amAuthAsk(),
    new Promise(function(resolve, reject){
      timer = setTimeout(function(){ reject(new Error("로그인 확인이 지연되고 있습니다.")); }, 10000);
    })
  ]).finally(function(){ clearTimeout(timer); });
}

function squarePostPath(id){ return "/square/post/" + encodeURIComponent(id); }
function squareLogin(next){ return '/my?next='+encodeURIComponent(next); }
function squareLink(href, label, kind){
  return '<a class="square-button '+(kind || "")+'" href="'+esc(href)+'">'+esc(label)+'</a>';
}
function squareButton(label, action, value){
  return '<button type="button" class="square-button square-outline" data-square-action="'+action+
    '" data-value="'+esc(String(value == null ? "" : value))+'">'+esc(label)+'</button>';
}
function squareDate(iso){
  return new Intl.DateTimeFormat("ko-KR", { dateStyle:"medium", timeZone:"Asia/Seoul" }).format(new Date(iso));
}
function squareTags(post){
  return [post.operator && "운영자", post.sponsored && "협찬", post.region, post.industry]
    .filter(Boolean).map(function(tag){ return '<span class="square-tag">'+esc(tag)+'</span>'; }).join("");
}

async function squareApi(action, payload, write){
  var headers = amAuthHeaders();
  var url = !write && action === "list" && !headers.authorization ? "/api/square-public" : "/api/square";
  var options = { headers:headers };
  var data = Object.assign({action:action}, payload);
  if(write){
    options.method = "POST";
    options.headers["content-type"] = "application/json";
    options.body = JSON.stringify(data);
  }else{
    url += "?" + new URLSearchParams(data).toString();
  }
  var controller = new AbortController();
  var timer = setTimeout(function(){ controller.abort(); }, 12000);
  var response, value;
  try{
    options.signal = controller.signal;
    response = await fetch(url, options);
    if(response.status === 401 && !write && headers.authorization){
      response = await fetch(url, { signal:controller.signal });
    }
    value = await response.json().catch(function(){ return null; });
  }catch(error){
    throw new Error(write ? "글을 저장했는지 확인하지 못했습니다. 목록에서 확인해 주세요." :
      "광장을 불러오지 못했습니다. 다시 시도해 주세요.");
  }finally{
    clearTimeout(timer);
  }
  if(!response.ok || value === null){
    var error = new Error(value && value.message || "광장을 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.");
    error.status = response.status;
    throw error;
  }
  return value;
}

function squareSidebar(category){
  var boards = Object.entries(Object.assign({"":"전체 글"},SQUARE_TABS)).map(function(entry){
    return '<a href="'+squareBoardPath(entry[0])+'"'+(category === entry[0] ? ' aria-current="page"' : '')+
      '>'+esc(entry[1])+'</a>';
  }).join("");
  return '<nav class="square-sidebar" aria-label="광장 게시판">'+boards+'</nav>';
}

function squareFilters(query){
  var filter={};
  var q=(query.get("q")||"").trim().slice(0,80);
  var regions=["전국"].concat((window.AM_REGIONS||[]).map(r=>r.name));
  if(q.length>=2)filter.q=q;
  if(regions.includes(query.get("region")))filter.region=query.get("region");
  if(SQUARE_INDUSTRIES.includes(query.get("industry")))filter.industry=query.get("industry");
  return filter;
}
function squareSearchForm(category,filters){
  var opt=function(values,current){return '<option value="">전체</option>'+values.map(function(v){return '<option value="'+esc(v)+'"'+(v===current?' selected':'')+'>'+esc(v)+'</option>';}).join("");};
  return '<form class="square-search daily-card" action="/square" method="get" data-square-search><h2>광장 검색</h2>'+
    (category?'<input type="hidden" name="tab" value="'+esc(category)+'">':'')+
    '<div class="daily-fields"><label>검색어<input type="search" name="q" minlength="2" maxlength="80" value="'+esc(filters.q||"")+'" placeholder="제목 또는 내용"></label>'+
    '<label>지역<select name="region">'+opt(["전국"].concat((window.AM_REGIONS||[]).map(r=>r.name)),filters.region)+'</select></label>'+
    '<label>업종<select name="industry">'+opt(SQUARE_INDUSTRIES,filters.industry)+'</select></label></div>'+
    '<div class="daily-actions"><button class="daily-btn daily-primary">검색</button>'+squareLink(squareBoardPath(category),"초기화","square-outline")+'</div></form>';
}
function squareList(data, category, offset, failure){
  var filters=squareFilters(new URLSearchParams(location.search));
  var poll = data && !Object.keys(filters).length && (!category || category === "today") && data.poll;
  var pollLink = poll && squarePostPath(poll.id);
  var write = squareBoardPath(category,{write:"1"});
  return '<p class="square-community-label">자영업자 커뮤니티</p><h1>사장님 광장</h1>'+
    '<div class="square-actions square-write-actions">'+squareLink(write,"광장 글쓰기")+squareLink("/square?tab=question&write=1","질문 남기기","square-outline")+squareLink("/square?tab=diary&write=1&diary=1","장사 일기 쓰기","square-outline")+'</div>'+
    '<div class="square-layout">'+squareSidebar(category)+'<div class="square-list-main">'+squareSearchForm(category,filters)+
    (!data ? '<p class="square-state" role="'+(failure ? 'alert' : 'status')+'">'+
      (failure ? esc(failure) : '게시글을 불러오는 중입니다.')+'</p>'+
      (failure ? squareButton("다시 시도","retry") : '') :
    (poll ? '<section class="square-poll"><p class="square-kicker">오늘의 투표</p>'+
      '<h2><a href="'+pollLink+'">'+esc(poll.title)+'</a></h2>'+
      (poll.pollDate === squareToday() ? '' : '<p>최근 투표 · '+esc(poll.pollDate)+'</p>')+
      '<div class="square-actions">'+poll.choices.map(function(choice,i){
        return squareLink(pollLink+"?vote="+i, choice, i ? "square-outline" : "");
      }).join("")+'</div></section>' : '')+
    "<h2>"+(SQUARE_TABS[category] || "전체 글")+"</h2>"+
    (data.posts.length ? '<ul class="square-feed">'+data.posts.slice(0,20).map(function(post){
      return '<li><a href="'+squarePostPath(post.id)+'"><strong>'+esc(post.title)+'</strong>'+
        '<div>'+(!category && SQUARE_TABS[post.category] ? '<span class="square-tag">'+esc(SQUARE_TABS[post.category])+'</span>' : '')+
        squareTags(post)+'<time datetime="'+esc(post.createdAt)+'">'+squareDate(post.createdAt)+'</time></div></a></li>';
    }).join("")+'</ul>' : '<p class="square-state">아직 이야기가 없어요. 첫 글을 남겨보세요.</p>')+
    '<div class="square-actions">'+
    (offset ? squareLink(squareBoardPath(category,Object.assign({page:offset/20},filters)),"이전 목록","square-outline") : "")+
    (data.posts.length > 20 ? squareLink(squareBoardPath(category,Object.assign({page:offset/20+2},filters)),"다음 목록","square-outline") : "")+
    (data.admin ? squareLink("/square?reports=1","신고 관리","square-outline") : "")+'</div>')+'</div></div>';
}

function squareToday(){
  var parts = new Intl.DateTimeFormat("en", {
    year:"numeric", month:"2-digit", day:"2-digit", timeZone:"Asia/Seoul"
  }).formatToParts();
  return ["year","month","day"].map(function(type){
    return parts.find(function(part){ return part.type === type; }).value;
  }).join("-");
}

function squareOptions(values, current){
  return Object.keys(values).map(function(key){
    return '<option value="'+esc(key)+'"'+(key === current ? ' selected' : '')+'>'+esc(values[key])+'</option>';
  }).join("");
}

function squareForm(post, category, admin, back){
  var editing = !!post;
  post = post || {};
  var regions = ["전국"].concat(window.AM_REGIONS.map(function(region){ return region.name; }));
  if(post.region && !regions.includes(post.region)) regions.push(post.region);
  var topics = post.pollDate ? {today:SQUARE_TABS.today} : SQUARE_TABS;
  var currentTopic = post.category || category || "today";
  var diary = !editing && (category==="diary" || new URLSearchParams(location.search).get("diary")==="1");
  var tags = function(names){
    return Object.fromEntries([""].concat(names).map(function(name){ return [name,name || "선택 안 함"]; }));
  };
  return squareLink(back,"← 돌아가기","square-outline")+'<h1>'+(editing ? "글 수정" : diary ? "장사 일기 쓰기" : "글쓰기")+'</h1>'+
    '<form class="square-form" data-square-form="'+(editing ? "edit" : "create")+'">'+
    '<div class="square-fields"><label>글 주제<select name="category" required>'+squareOptions(topics,currentTopic)+'</select></label>'+
    '<label>업종 (선택)<select name="industry">'+squareOptions(tags(SQUARE_INDUSTRIES),post.industry || "")+'</select></label></div>'+
    '<label>제목<input name="title" maxlength="100" required value="'+esc(post.title || "")+'"></label>'+
    '<label>본문<textarea name="body" rows="7" maxlength="5000" required'+(diary ? ' placeholder="오늘 장사에서 배운 점, 잘된 일, 다음에 시도할 일. 개인 연락처와 고객 정보는 제외해 주세요."' : '')+'>'+esc(post.body || "")+'</textarea></label>'+
    '<label>지역 (선택)<select name="region">'+squareOptions(tags(regions),post.region || "")+'</select></label>'+
    '<label class="square-check"><input type="checkbox" name="sponsored" value="true"'+(post.sponsored ? ' checked' : '')+'> 협찬받은 글</label>'+
    (admin ? '<label>관련 도구 (선택)<select name="resource">'+
      squareOptions({"":"선택 안 함",cost:"원가율 · 마진 계산",closure:"폐업 · 철거 상담"},post.resource || "")+'</select></label>' : '')+
    (admin && !editing ? '<details data-square-poll'+(currentTopic === "today" ? '' : ' hidden')+'><summary>투표 추가 (운영자)</summary>'+
      '<fieldset'+(currentTopic === "today" ? '' : ' disabled')+'><label>게시일 (한국 시간)<input name="pollDate" type="date"></label>'+
      '<label>선택지 1<input name="choiceA" maxlength="40"></label>'+
      '<label>선택지 2<input name="choiceB" maxlength="40"></label></fieldset></details>' : '')+
    '<button class="square-button">'+(editing ? "수정하기" : "게시하기")+'</button></form>';
}

function squarePoll(post, login, selected, canLogin){
  if(!post.pollDate) return "";
  var voted = post.vote === 0 || post.vote === 1;
  return '<section class="square-poll"><p class="square-kicker">투표</p><div class="square-actions">'+
    post.choices.map(function(choice, i){
      var text = choice + (voted ? " · " + post.results[i]+"표" : "");
      if(voted) return '<span class="square-tag">'+esc(text)+(post.vote === i ? ' (내 선택)' : '')+'</span>';
      if(login) return canLogin ? squareLink(squareLogin(squarePostPath(post.id)+"?vote="+i),choice,"square-outline") :
        '<span class="square-tag">'+esc(choice)+'</span>';
      return '<button class="square-button '+(selected === i ? "" : "square-outline")+
        '" type="button" data-square-action="vote" data-value="'+i+'">'+esc(text)+'</button>';
    }).join("")+'</div></section>';
}

function squareDetail(post, signedIn, canLogin, query, offset){
  var path = squarePostPath(post.id);
  var login = signedIn ? "" : squareLogin(path);
  var selected = query.has("vote") ? Number(query.get("vote")) : -1;
  return '<div class="square-row">'+squareLink(squareBoardPath(post.category),"← 사장님 광장","square-outline")+
    squareButton("공유","share")+(!post.hidden ? DailyHub.bookmarkButton("post",post.id,post.title) : "")+'</div><article class="square-article">'+
    '<span class="square-tag">'+esc(SQUARE_TABS[post.category] || "게시글")+'</span><h1>'+esc(post.title)+'</h1>'+
    '<div class="square-meta">'+squareTags(post)+
    (post.hidden ? '<span class="square-tag">숨김</span>' : '')+
    '<time datetime="'+esc(post.createdAt)+'">'+squareDate(post.createdAt)+'</time></div>'+
    '<div class="square-body">'+esc(post.body)+'</div>'+
    (!post.hidden ? squarePoll(post,login,selected,canLogin) : '')+
    (post.resource === "cost" ? squareLink("/tools/margin","원가 계산하기") : '')+
    (post.resource === "closure" ? squareLink("/closure#pick","폐업 · 철거 상담 보기","square-outline") : '')+
    '<div class="square-actions square-management">'+
    (post.mine && !post.hidden ? squareLink(path+"?edit=1","수정","square-outline") : "")+
    (post.mine ? squareButton("삭제","delete") : "")+
    (post.admin && !post.hidden ? squareButton("글 숨김","hide") : "")+
    (signedIn && !post.mine && !post.hidden ? squareButton("글 신고","report") : "")+
    '</div></article><section class="square-comments" id="square-comments"><h2>댓글</h2>'+
    (post.comments.length ? '<ul class="square-feed">'+post.comments.slice(0,50).map(function(comment){
      return '<li><div class="square-meta">'+
        (comment.operator ? '<span class="square-tag">운영자</span>' : '<strong>사장님</strong>')+
        (comment.hidden ? '<span class="square-tag">숨김</span>' : '')+
        '<time datetime="'+esc(comment.createdAt)+'">'+squareDate(comment.createdAt)+'</time></div>'+
        '<p class="square-body">'+esc(comment.body)+'</p><div class="square-actions">'+
        (!comment.hidden && signedIn && !post.hidden ? squareButton("댓글 신고","report",comment.id) : "")+
        (!comment.hidden && post.admin ? squareButton("댓글 숨김","hideComment",comment.id) : "")+
        '</div></li>';
    }).join("")+'</ul>' : '<p class="square-state">아직 댓글이 없습니다.</p>')+
    '<div class="square-actions">'+
    (offset ? squareLink(path+"?comments="+offset/50,"이전 댓글","square-outline") : "")+
    (post.comments.length > 50 ? squareLink(path+"?comments="+(offset/50+2),"다음 댓글","square-outline") : "")+'</div>'+
    (post.hidden ? '' : login ? (canLogin ? squareLink(squareLogin(path+"?reply=1"),"로그인하고 댓글 남기기","square-outline") :
    '<p>지금은 댓글을 작성할 수 없습니다.</p>') :
    '<form class="square-form" data-square-form="comment"><label>댓글 남기기<textarea name="body" rows="3" maxlength="1000" required></textarea></label>'+
    '<button class="square-button">댓글 등록</button></form>')+'</section>';
}

function squareReports(reports){
  return squareLink("/square","← 사장님 광장","square-outline")+'<h1>신고 관리</h1>'+
    (reports.length ? '<ul class="square-feed">'+reports.map(function(report){
      return '<li><a href="'+squarePostPath(report.post_id)+'"><strong>'+esc(report.title)+'</strong></a>'+
        (report.comment_body ? '<p class="square-body">'+esc(report.comment_body)+'</p>' : '')+
        '<p class="square-body">신고 사유 · '+esc(report.reason)+'</p><div class="square-actions">'+
        squareButton("숨김 처리","resolveHide",report.id)+squareButton("신고 종료","resolve",report.id)+'</div></li>';
    }).join("")+'</ul>' : '<p class="square-state">처리할 신고가 없습니다.</p>');
}

function squareOffset(query, name, size){
  var page = Number(query.get(name));
  return Number.isSafeInteger(page) && page > 1 ? Math.min(100000,(page-1)*size) : 0;
}

async function squareLoad(){
  var root = document.getElementById("square");
  if(!root) return;
  var loading = {};
  root.squareLoading = loading;
  var query = new URLSearchParams(location.search);
  var category = squareCategory(query);
  var id = nowPath().split("/")[3];
  var path = nowPath() + location.search;
  var back = id ? squarePostPath(id) : squareBoardPath(category);
  var html, signedIn = false;
  var writing = query.has("write"), reports = query.has("reports");
  var offset = squareOffset(query,"page",20);
  try{
    var auth = id || writing || reports ? await squareAuth() : amAuthNow();
    signedIn = auth.signedIn && !!amAuthToken();
    if(id){
      var commentOffset = squareOffset(query,"comments",50);
      var post = await squareApi("detail",{id:id,offset:commentOffset});
      html = query.has("edit") && post.mine && !post.hidden ?
        squareForm(post,category,post.admin,back) : squareDetail(post,signedIn,auth.kakao,query,commentOffset);
      if(root.isConnected && root.squareLoading === loading) document.title = window.amTitle(post.title,nowPath());
    }else if(query.has("reports")){
      html = squareReports(await squareApi("reports",{},true));
    }else if(query.has("write") && !signedIn){
      html = squareLink(back,"← 사장님 광장","square-outline")+'<h1>글쓰기</h1>'+
        '<p>로그인하면 사장님 광장에 글을 올릴 수 있어요.</p>'+
        (auth.kakao ? squareLink(squareLogin(path),"로그인 · 회원가입") : '<p>지금은 로그인할 수 없습니다.</p>');
    }else if(writing){
      html = squareForm(null,category,["staff","admin"].includes(auth.role),back);
    }else{
      var list = await squareApi("list",Object.assign(category ? {category:category,offset:offset} : {offset:offset},squareFilters(query)));
      html = squareList(list,category,offset);
    }
  }catch(error){
    if(!id && !writing && !reports){
      html = squareList(null,category,offset,error.message);
    }else if(error.status === 401 && !signedIn){
      html = '<h1>사장님 광장</h1>'+squareLink(squareLogin(path),"로그인");
    }else{
      html = '<h1>사장님 광장</h1><p class="square-state" role="alert">'+esc(error.message)+'</p>'+
        '<div class="square-actions">'+squareLink("/square","광장으로","square-outline")+
        (error.status === 404 ? '' : squareButton("다시 시도","retry"))+'</div>';
    }
  }
  if(!root.isConnected || root.squareLoading !== loading) return;
  root.innerHTML = '<div id="square-status" role="status" tabindex="-1"></div>'+html;
  if(id && Object.prototype.hasOwnProperty.call(root.dataset,"saved")) squareNotify(root,root.dataset.saved);
  delete root.dataset.saved;
  if(query.has("reply") && signedIn){
    var reply = root.querySelector('[data-square-form="comment"] textarea');
    if(reply) reply.focus();
  }
  root.onclick = function(event){
    var button = event.target.closest("[data-square-action]");
    if(button) squareAction(root,button,id,back);
  };
  root.onchange = function(event){
    if(event.target.name !== "category") return;
    var poll = root.querySelector("[data-square-poll]");
    if(!poll) return;
    poll.hidden = event.target.value !== "today";
    poll.querySelector("fieldset").disabled = poll.hidden;
  };
  root.onsubmit = async function(event){
    var form = event.target.closest("[data-square-form]");
    if(!form) return;
    event.preventDefault();
    var data = Object.fromEntries(new FormData(form));
    if(["title","body"].some(function(key){ return key in data && !data[key].trim(); })){
      squareNotify(root,"제목과 내용을 확인해 주세요.");
      return;
    }
    await squareSave(root,form.querySelector('button:not([type="button"])'),form.dataset.squareForm,Object.assign({id:id},data),back);
  };
}

function squareNotify(root,message){
  if(!root.isConnected) return;
  var status = root.querySelector("#square-status");
  status.textContent = message;
  status.focus();
}

async function squareAction(root,button,id,back){
  var action = button.dataset.squareAction;
  var value = button.dataset.value;
  if(action === "retry") return squareLoad();
  if(action === "share"){
    var url = location.origin + back;
    try{
      if(navigator.share) await navigator.share({title:document.title,url:url});
      else if(navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        squareNotify(root,"공유 링크를 복사했습니다.");
      }else window.prompt("공유 링크",url);
    }catch(error){
      if(error.name !== "AbortError") window.prompt("공유 링크",url);
    }
    return;
  }
  var data = {id:id};
  if(action === "report"){
    if(root.querySelector('[data-square-form="report"]')) return;
    var form = document.createElement("form");
    form.className = "square-form";
    form.dataset.squareForm = "report";
    form.innerHTML = '<input type="hidden" name="comment" value="'+esc(value)+'">'+
      '<label>신고 사유<textarea name="body" maxlength="500" rows="3" required></textarea></label>'+
      '<button class="square-button">신고 접수</button>';
    button.parentElement.after(form);
    form.querySelector("textarea").focus();
    return;
  }
  if(action === "vote") data.choice = Number(value);
  if(action === "hideComment") data.comment = value;
  if(action === "resolveHide" || action === "resolve"){
    data = {id:value,hide:action === "resolveHide"};
    action = "resolve";
  }
  if(["delete","hide","hideComment"].includes(action) && !window.confirm(
    action === "delete" ? "이 글을 삭제할까요?" : "이 내용을 숨길까요?"
  )) return;
  await squareSave(root,button,action,data,back);
}

async function squareSave(root,button,action,data,back){
  if(root.dataset.busy) return;
  root.dataset.busy = "true";
  button.disabled = true;
  try{
    var result = await squareApi(action,data,true);
    if(!root.isConnected) return;
    if(action === "create") go(squarePostPath(result.id));
    else if(action === "edit") go(back);
    else if(action === "delete" || action === "hide") go("/square");
    else if(action === "report"){
      root.querySelector('[data-square-form="report"]').remove();
      squareNotify(root,"신고를 접수했습니다.");
    }else{
      if(action === "comment") root.dataset.saved = "댓글을 등록했습니다.";
      await squareLoad();
    }
  }catch(error){
    squareNotify(root,error.message);
    if(error.status === 401 && root.isConnected){
      root.querySelector("#square-status").insertAdjacentHTML("beforeend",
        squareLink(squareLogin(location.pathname+location.search),"로그인","square-outline"));
    }
  }finally{
    delete root.dataset.busy;
    button.disabled = false;
  }
}
