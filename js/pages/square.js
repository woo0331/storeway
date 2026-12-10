var SQUARE_TABS = { today:"이야기", question:"질문 있어요", review:"써봤어요" };
var SQUARE_BOARDS = { daily:"오늘 장사", startup:"창업·상권", cost:"원가·매출",
  equipment:"장비·시설", staff:"직원·노무", marketing:"배달·홍보",
  handover:"양도양수·폐업", notice:"공지·운영 콘텐츠" };

function HomeSquare(){
  return '<section class="w square-home" aria-labelledby="square-home-title"><div class="square-home-card">'+
    '<div class="square-home-copy"><span class="square-home-label">'+icon("chat",19)+'자영업자 커뮤니티</span>'+
    '<h2 id="square-home-title">사장님 광장</h2>'+
    '<p>전국 사장님과 오늘 장사 이야기, 운영 고민, 직접 써본 경험을 나눠보세요.</p>'+
    '<a href="/square" class="square-button">커뮤니티 둘러보기 '+icon("arrow",18)+'</a></div>'+
    '</div></section>';
}

function PageSquare(){
  return '<div class="square-surface"><section class="square" id="square">'+
    '<div role="status" class="square-state">광장을 불러오는 중입니다.</div></section></div>';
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

function squarePhotoUrl(id){
  return "/api/square?action=photo&id="+encodeURIComponent(id);
}

function squarePhotoField(){
  return '<fieldset class="square-photo-field"><legend>사진 (선택)</legend>'+
    '<p>최대 3장. 영수증이나 거래 내역을 올릴 땐 전화번호와 카드번호를 가려주세요.</p>'+
    '<label>사진 추가<input type="file" accept="image/jpeg,image/png,image/webp" multiple data-square-photo></label>'+
    '<ul class="square-photo-preview" aria-label="첨부 사진"></ul>'+
    '<p data-square-photo-status role="status"></p></fieldset>';
}

function squareDrawPhotos(form){
  var photos = form.squarePhotos;
  var preview = form.querySelector(".square-photo-preview");
  preview.innerHTML = photos.map(function(photo,index){
    var src = photo.id ? squarePhotoUrl(photo.id) : "data:image/jpeg;base64,"+photo.jpeg;
    return '<li><img src="'+esc(src)+'" alt="첨부 사진 '+(index+1)+'">'+
      '<button type="button" data-square-remove-photo="'+index+'" aria-label="사진 '+(index+1)+' 제거">제거</button></li>';
  }).join("");
}

async function squareEncodePhoto(file){
  if(!["image/jpeg","image/png","image/webp"].includes(file.type) || file.size > 12000000){
    throw new Error("JPG, PNG, WebP 사진을 12MB 이하로 선택해 주세요.");
  }
  var bitmap;
  try{
    bitmap = await createImageBitmap(file);
    var canvas = document.createElement("canvas");
    var scale = Math.min(1,1400 / Math.max(bitmap.width,bitmap.height));
    canvas.width = Math.max(1,Math.round(bitmap.width*scale));
    canvas.height = Math.max(1,Math.round(bitmap.height*scale));
    var ctx = canvas.getContext("2d",{alpha:false});
    ctx.fillStyle = "#fff";
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    for(var quality of [.82,.65,.48,.3]){
      var jpeg = canvas.toDataURL("image/jpeg",quality).split(",")[1];
      if(jpeg && jpeg.length <= 400000) return {jpeg:jpeg};
    }
  }catch(error){
    throw new Error("사진을 읽을 수 없어요. 다른 사진을 선택해 주세요.");
  }finally{
    if(bitmap) bitmap.close();
  }
  throw new Error("사진 용량이 커요. 크기를 줄여 다시 선택해 주세요.");
}

function squareBindPhotoField(root,post){
  var input = root.querySelector("[data-square-photo]");
  if(!input) return;
  var form = input.form;
  var status = form.querySelector("[data-square-photo-status]");
  var submit = form.querySelector('button:not([type="button"])');
  form.squarePhotos = ((post && post.photos) || []).map(function(id){ return {id:id}; });
  squareDrawPhotos(form);
  input.onchange = async function(){
    var files = Array.from(input.files);
    input.value = "";
    if(!files.length) return;
    if(files.length + form.squarePhotos.length > 3){
      status.textContent = "사진은 최대 3장까지 추가할 수 있어요.";
      return;
    }
    form.squarePhotosBusy = input.disabled = submit.disabled = true;
    status.textContent = "사진을 준비하는 중이에요.";
    try{
      var photos = [];
      for(var file of files) photos.push(await squareEncodePhoto(file));
      form.squarePhotos.push.apply(form.squarePhotos,photos);
      form.squarePhotosChanged = true;
      squareDrawPhotos(form);
      status.textContent = form.squarePhotos.length+"장 첨부됐어요.";
    }catch(error){
      status.textContent = error.message;
    }finally{
      form.squarePhotosBusy = input.disabled = submit.disabled = false;
    }
  };
  form.addEventListener("click",function(event){
    var button = event.target.closest("[data-square-remove-photo]");
    if(!button || form.squarePhotosBusy || root.dataset.busy) return;
    form.squarePhotos.splice(Number(button.dataset.squareRemovePhoto),1);
    form.squarePhotosChanged = true;
    squareDrawPhotos(form);
    status.textContent = form.squarePhotos.length+"장 첨부됐어요.";
    var next = form.querySelector("[data-square-remove-photo]");
    (next || input).focus();
  });
}

async function squareApi(action, payload, write){
  var url = "/api/square";
  var headers = await amAuthAsk().then(amAuthHeaders);
  var options = { headers:headers, signal:AbortSignal.timeout(12000) };
  var data = Object.assign({action:action}, payload);
  if(write){
    options.method = "POST";
    options.headers["content-type"] = "application/json";
    options.body = JSON.stringify(data);
  }else{
    url += "?" + new URLSearchParams(data).toString();
  }
  var response = await fetch(url, options);
  if(response.status === 401 && !write && headers.authorization){
    response = await fetch(url, { signal:AbortSignal.timeout(12000) });
  }
  var value = await response.json().catch(function(){ return null; });
  if(!response.ok || value === null){
    var error = new Error(value && value.message || "광장을 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.");
    error.status = response.status;
    throw error;
  }
  return value;
}

function squareBoardPath(board){
  return board ? "/square?board="+encodeURIComponent(board) : "/square";
}

function squareList(data, filters, offset){
  var pageTitle = SQUARE_BOARDS[filters.board] || "전체 글";
  var boardLinks = Object.entries(Object.assign({"":"전체 글"},SQUARE_BOARDS)).map(function(entry){
    return '<a href="'+squareBoardPath(entry[0])+'"'+(filters.board === entry[0] ? ' aria-current="page"' : '')+
      '>'+esc(entry[1])+'</a>';
  }).join("");
  var poll = data.poll;
  var pollLink = poll && squarePostPath(poll.id);
  var write = squareBoardPath(filters.board)+(filters.board ? '&' : '?')+'write=1';
  function pagePath(number){
    return '/square?'+new URLSearchParams(Object.assign({},filters,{page:number})).toString();
  }
  return '<header class="square-heading"><div><p class="square-community-label">자영업자 커뮤니티</p>'+
    '<h1>사장님 광장</h1><p>장사 이야기부터 매장 운영 질문까지</p></div>'+squareLink(write,"글쓰기")+'</header>'+
    '<div class="square-layout"><nav class="square-board-nav" aria-label="게시판"><h2>게시판</h2>'+boardLinks+'</nav>'+
    '<div class="square-board-content">'+(poll && !filters.board ?
    '<section class="square-poll square-poll-banner"><div><p class="square-kicker">'+
      (poll.pollDate === squareToday() ? "오늘의 투표" : "최근 투표")+'</p>'+
      '<h2><a href="'+pollLink+'">'+esc(poll.title)+'</a></h2></div>'+
      '<div class="square-actions">'+poll.choices.map(function(choice,i){
        return squareLink(pollLink+"?vote="+i, choice, i ? "square-outline" : "");
      }).join("")+'</div></section>' : '')+
    '<div class="square-list-head"><h2>'+esc(pageTitle)+'</h2>'+
    '<form class="square-filters" action="/square" method="get" data-square-filters>'+
    (filters.board ? '<input type="hidden" name="board" value="'+esc(filters.board)+'">' : '')+
    '<label>글 유형<select name="tab">'+squareOptions({"":"모든 글",question:"질문만",review:"후기만",today:"이야기만"},filters.tab)+'</select></label>'+
    '<label class="square-check"><input type="checkbox" name="photos" value="1"'+(filters.photos ? ' checked' : '')+'> 사진 있는 글</label>'+
    '<div class="square-search"><input name="q" maxlength="80" aria-label="글 검색" placeholder="글 검색" value="'+esc(filters.q)+'"><button class="square-button square-outline">검색</button></div>'+
    '</form></div>'+
    (data.posts.length ? '<ul class="square-feed">'+data.posts.slice(0,20).map(function(post){
      var thumbnail = post.photos && post.photos[0] ?
        '<img class="square-thumb" src="'+squarePhotoUrl(post.photos[0])+'" alt="" width="76" height="76" loading="lazy">' : '';
      var board = SQUARE_BOARDS[post.board] || SQUARE_BOARDS.daily;
      return '<li><a class="square-feed-entry" href="'+squarePostPath(post.id)+'"><div>'+
        '<span class="square-feed-topic">'+esc(board)+(post.category === "question" ? ' · 질문' : post.category === "review" ? ' · 후기' : '')+'</span>'+
        '<strong>'+esc(post.title)+'</strong><div>'+squareTags(post)+'<time datetime="'+esc(post.createdAt)+'">'+squareDate(post.createdAt)+'</time></div></div>'+
        thumbnail+'</a></li>';
    }).join("")+'</ul>' : '<p class="square-state">'+(filters.q || filters.tab || filters.photos ?
      '조건에 맞는 글이 없습니다.' : '아직 이야기가 없어요. 첫 글을 남겨보세요.')+'</p>')+
    '<div class="square-actions">'+
    (offset ? squareLink(pagePath(offset/20),"이전 목록","square-outline") : "")+
    (data.posts.length > 20 ? squareLink(pagePath(offset/20+2),"다음 목록","square-outline") : "")+
    (data.admin ? squareLink("/square?reports=1","신고 관리","square-outline") : "")+'</div></div></div>';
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

function squareForm(post, filters, admin, back){
  var editing = !!post;
  post = post || {};
  var boards = Object.assign({},SQUARE_BOARDS);
  if(!admin) delete boards.notice;
  var regions = ["전국"].concat(window.AM_REGIONS.map(function(region){ return region.name; }));
  if(post.region && !regions.includes(post.region)) regions.push(post.region);
  var industries = ["외식업","소매업","서비스업","도매업","온라인 판매","제조·가공업",
                    "숙박업","미용·뷰티","교육업","운동·여가","기타"];
  var tags = function(names){
    return Object.fromEntries([""].concat(names).map(function(name){ return [name,name || "선택 안 함"]; }));
  };
  return squareLink(back,"← 돌아가기","square-outline")+'<h1>'+(editing ? "글 수정" : "글쓰기")+'</h1>'+
    '<form class="square-form" data-square-form="'+(editing ? "edit" : "create")+'">'+
    '<div class="square-fields"><label>게시판<select name="board">'+squareOptions(boards,post.board || filters.board || "daily")+'</select></label>'+
    '<label>글 유형<select name="category">'+squareOptions(SQUARE_TABS,post.category || filters.tab || "today")+'</select></label></div>'+
    '<label>제목<input name="title" maxlength="100" required value="'+esc(post.title || "")+'"></label>'+
    '<label>본문<textarea name="body" rows="7" maxlength="5000" required>'+esc(post.body || "")+'</textarea></label>'+squarePhotoField()+
    '<div class="square-fields"><label>업종 (선택)<select name="industry">'+
    squareOptions(tags(industries),post.industry || "")+'</select></label>'+
    '<label>지역 (선택)<select name="region">'+squareOptions(tags(regions),post.region || "")+'</select></label></div>'+
    '<label class="square-check"><input type="checkbox" name="sponsored" value="true"'+(post.sponsored ? ' checked' : '')+'> 협찬받은 글</label>'+
    (admin ? '<label>관련 도구 (선택)<select name="resource">'+
      squareOptions({"":"선택 안 함",cost:"원가율 · 마진 계산",closure:"폐업 · 철거 상담"},post.resource || "")+'</select></label>' : '')+
    (admin && !editing ? '<details><summary>투표 추가 (운영자)</summary>'+
      '<p>‘오늘 장사’ 게시판에서 투표를 예약할 수 있어요.</p>'+
      '<label>게시일 (한국 시간)<input name="pollDate" type="date"></label>'+
      '<label>선택지 1<input name="choiceA" maxlength="40"></label>'+
      '<label>선택지 2<input name="choiceB" maxlength="40"></label></details>' : '')+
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
  return '<div class="square-row">'+squareLink(squareBoardPath(post.board),"← 게시판","square-outline")+
    squareButton("공유","share")+'</div><article class="square-article">'+
    '<span class="square-tag">'+esc(SQUARE_BOARDS[post.board] || SQUARE_BOARDS.daily)+' · '+SQUARE_TABS[post.category]+'</span><h1>'+esc(post.title)+'</h1>'+
    '<div class="square-meta">'+squareTags(post)+
    (post.hidden ? '<span class="square-tag">숨김</span>' : '')+
    '<time datetime="'+esc(post.createdAt)+'">'+squareDate(post.createdAt)+'</time></div>'+
    '<div class="square-body">'+esc(post.body)+'</div>'+
    ((post.photos || []).length && !post.hidden ? '<ul class="square-gallery">'+post.photos.map(function(id,index){
      var src = squarePhotoUrl(id);
      return '<li><a href="'+src+'" target="_blank" rel="noopener" aria-label="사진 '+(index+1)+' 크게 보기 (새 탭)">'+
        '<img src="'+src+'" alt="게시글 첨부 사진 '+(index+1)+'" loading="lazy"></a></li>';
    }).join("")+'</ul>' : '')+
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
  var filters = {
    board: Object.keys(SQUARE_BOARDS).includes(query.get("board")) ? query.get("board") : "",
    tab: Object.keys(SQUARE_TABS).includes(query.get("tab")) ? query.get("tab") : "",
    q: (query.get("q") || "").trim().slice(0,80),
    photos: query.get("photos") === "1" ? "1" : ""
  };
  var id = nowPath().split("/")[3];
  var path = nowPath() + location.search;
  var back = id ? squarePostPath(id) : squareBoardPath(filters.board);
  var html;
  try{
    var auth = await amAuthAsk();
    var signedIn = auth.signedIn && !!amAuthToken();
    if(id){
      var commentOffset = squareOffset(query,"comments",50);
      var post = await squareApi("detail",{id:id,offset:commentOffset});
      html = query.has("edit") && post.mine && !post.hidden ?
        squareForm(post,filters,post.admin,back) : squareDetail(post,signedIn,auth.kakao,query,commentOffset);
      if(root.isConnected && root.squareLoading === loading) document.title = window.amTitle(post.title,nowPath());
    }else if(query.has("reports")){
      html = squareReports(await squareApi("reports",{},true));
    }else if(query.has("write") && !signedIn){
      html = squareLink(back,"← 사장님 광장","square-outline")+'<h1>글쓰기</h1>'+
        '<p>로그인하면 사장님 광장에 글을 올릴 수 있어요.</p>'+
        (auth.kakao ? squareLink(squareLogin(path),"로그인 · 회원가입") : '<p>지금은 로그인할 수 없습니다.</p>');
    }else{
      var offset = squareOffset(query,"page",20);
      var list = await squareApi("list",{board:filters.board,category:filters.tab,q:filters.q,photosOnly:filters.photos,offset:offset});
      html = query.has("write") ? squareForm(null,filters,list.admin,back) : squareList(list,filters,offset);
    }
  }catch(error){
    if(error.status === 401 && !signedIn){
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
  squareBindPhotoField(root,post);
  if(query.has("reply") && signedIn){
    var reply = root.querySelector('[data-square-form="comment"] textarea');
    if(reply) reply.focus();
  }
  root.onclick = function(event){
    var button = event.target.closest("[data-square-action]");
    if(button) squareAction(root,button,id,back);
  };
  root.onsubmit = async function(event){
    if(event.target.matches("[data-square-filters]")){
      event.preventDefault();
      go("/square?"+new URLSearchParams(new FormData(event.target)).toString());
      return;
    }
    var form = event.target.closest("[data-square-form]");
    if(!form) return;
    event.preventDefault();
    if(form.squarePhotosBusy) return;
    var data = Object.fromEntries(new FormData(form));
    if(form.squarePhotosChanged) data.photos = form.squarePhotos;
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
