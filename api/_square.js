const { authReady, bearer } = require('./_auth');
const { callAs, dbAnonRpc } = require('./_db');
const { accountsOpen } = require('./_open');

const reads = new Set(['list', 'detail']);
const writes = new Set(['create', 'edit', 'delete', 'comment', 'vote', 'report', 'hide', 'hideComment', 'reports', 'resolve']);

module.exports = async function square(req, res, publicList = false) {
  res.setHeader('Cache-Control', 'private, no-store');
  const fail = (status, message) => res.status(status).json({ message });
  if (!authReady()) return fail(503, '광장을 연결하는 중입니다. 잠시 뒤 다시 시도해 주세요.');

  const read = req.method === 'GET';
  if (!read && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return fail(405, '지원하지 않는 요청입니다.');
  }

  const payload = read ? req.query : req.body;
  if (publicList && (!read || !payload || payload.action !== 'list')) return fail(405, '공개 목록 조회만 지원합니다.');
  if (!payload || typeof payload !== 'object' || Array.isArray(payload) ||
      !(read ? reads : writes).has(payload.action) || JSON.stringify(payload).length > 15000) {
    return fail(400, '입력 내용을 확인해 주세요.');
  }
  const token = publicList ? "" : bearer(req);
  if (!read && !accountsOpen()) return fail(503, '지금은 광장에 글을 남길 수 없습니다.');
  if (!token && !read) return fail(401, '로그인 후 이용해 주세요.');
  const searching=read&&payload.action==="list"&&["q","region","industry"].some(k=>payload[k]!=null&&payload[k]!=="");
  if(searching&&(["q","region","industry","category"].some(k=>payload[k]!=null&&(typeof payload[k]!=="string"||payload[k].length>80))||
     payload.q!=null&&payload.q.trim().length<2))return fail(400,"검색 조건을 확인해 주세요.");
  const rpc=searching?"owner_square_search":"owner_square";
  const args=searching?{payload}:{action:payload.action,payload};
  const result = token ? await callAs(token, "POST", "/rpc/"+rpc, args) : await dbAnonRpc(rpc,args);
  if (!result.ok) {
    if (result.status === 401) return fail(401, '다시 로그인해 주세요.');
    if (result.status === 404 && !result.why.includes('PGRST202')) return fail(404, '글이나 신고를 찾을 수 없습니다.');
    if (result.status === 403) return fail(403, '이 작업을 할 권한이 없습니다.');
    if (result.status === 400 || result.status === 409) return fail(400, '입력 내용과 글 상태를 확인해 주세요.');
    return fail(503, '광장을 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.');
  }
  if (result.data === null) return fail(404, '글이 삭제되었거나 공개 상태가 아닙니다.');
  if (publicList) res.setHeader("Vercel-CDN-Cache-Control", "public, s-maxage=20, stale-while-revalidate=40");
  return res.status(200).json(result.data);
};
