const { authReady, bearer } = require('./_auth');
const { callAs, dbAnonRpc } = require('./_db');
const { accountsOpen } = require('./_open');

const reads = new Set(['list', 'detail', 'photo']);
const writes = new Set(['create', 'edit', 'delete', 'comment', 'vote', 'report', 'hide', 'hideComment', 'reports', 'resolve']);

const photoId = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function validPhotos(photos) {
  if (!Array.isArray(photos) || photos.length > 3) return false;
  return photos.every(photo => {
    if (!photo || typeof photo !== 'object' || Object.keys(photo).length !== 1) return false;
    if (typeof photo.id === 'string') return photoId.test(photo.id);
    if (typeof photo.jpeg !== 'string' || photo.jpeg.length > 400000) return false;
    const jpeg = Buffer.from(photo.jpeg, 'base64');
    return jpeg.length >= 5 && jpeg.toString('base64') === photo.jpeg &&
      jpeg[0] === 255 && jpeg[1] === 216 && jpeg[2] === 255 &&
      jpeg[jpeg.length - 2] === 255 && jpeg[jpeg.length - 1] === 217;
  });
}

module.exports = async function square(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  const fail = (status, message) => res.status(status).json({ message });
  if (!authReady()) return fail(503, '광장을 연결하는 중입니다. 잠시 뒤 다시 시도해 주세요.');

  const read = req.method === 'GET';
  if (!read && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return fail(405, '지원하지 않는 요청입니다.');
  }

  const payload = read ? req.query : req.body;
  if (!payload || typeof payload !== 'object' || Array.isArray(payload) ||
      !(read ? reads : writes).has(payload.action)) {
    return fail(400, '입력 내용을 확인해 주세요.');
  }
  const { photos, ...fields } = payload;
  const image = payload.action === 'photo';
  if (JSON.stringify(fields).length > 15000 || (image &&
      (typeof payload.id !== 'string' || !photoId.test(payload.id)))) {
    return fail(400, '입력 내용을 확인해 주세요.');
  }
  if (photos !== undefined && (!['create','edit'].includes(payload.action) || !validPhotos(photos))) {
    return fail(400, '사진은 최대 3장까지 첨부할 수 있어요. 사진을 다시 선택해 주세요.');
  }
  const token = image ? null : bearer(req);
  if (!read && !accountsOpen()) return fail(503, '지금은 광장에 글을 남길 수 없습니다.');
  if (!token && !read) return fail(401, '로그인 후 이용해 주세요.');
  const action = photos === undefined ? payload.action : payload.action + '_photos';
  const args = { action, payload };
  const result = token ? await callAs(token, 'POST', '/rpc/owner_square', args) :
    await dbAnonRpc('owner_square', args);
  if (!result.ok) {
    if (result.status === 401) return fail(401, '다시 로그인해 주세요.');
    if (result.status === 404 && !result.why.includes('PGRST202')) return fail(404, '글이나 신고를 찾을 수 없습니다.');
    if (result.status === 403) return fail(403, '이 작업을 할 권한이 없습니다.');
    if (result.status === 400 || result.status === 409) return fail(400, '입력 내용과 글 상태를 확인해 주세요.');
    return fail(503, '광장을 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.');
  }
  if (result.data === null) return fail(404, '글이 삭제되었거나 공개 상태가 아닙니다.');
  if (image) {
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.status(200).end(Buffer.from(result.data, 'base64'));
  }
  return res.status(200).json(result.data);
};
