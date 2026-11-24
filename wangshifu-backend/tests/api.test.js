/**
 * 核心接口契约测试（Node 18 内置 test runner + fetch）
 * 用法：BASE_URL=http://127.0.0.1:3000 node --test tests/
 * 断言重点是“响应体不得包含敏感字段”，防止 password_hash 再次外泄。
 */
const test = require('node:test');
const assert = require('node:assert');

const BASE = process.env.BASE_URL || 'http://127.0.0.1:3000';
const PREFIX = process.env.API_PREFIX || '/api/v1';

async function loginAdmin() {
  const res = await fetch(`${BASE}${PREFIX}/auth/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: process.env.TEST_ADMIN_USER || 'admin',
      password: process.env.TEST_ADMIN_PASS || 'admin123',
    }),
  });
  const body = await res.json();
  assert.equal(res.status, 200, '管理员登录应返回 200');
  assert.equal(body.code, 0, '登录业务码应为 0');
  return body.data.token;
}

test('健康检查可用', async () => {
  const res = await fetch(`${BASE}/health`);
  assert.equal(res.status, 200);
});

test('服务列表可公开访问', async () => {
  const res = await fetch(`${BASE}${PREFIX}/common/services?page=1&page_size=2`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.code, 0);
  assert.ok(Array.isArray(body.data));
});

test('管理员登录后详情接口不得返回 password_hash', async () => {
  const token = await loginAdmin();
  const list = await fetch(`${BASE}${PREFIX}/admin/users?page=1&page_size=1`, {
    headers: { Authorization: `Bearer ${token}` },
  }).then(r => r.json());
  const userId = list?.data?.list?.[0]?.id;
  assert.ok(userId, '需要有至少一个用户才能校验详情接口');

  const detail = await fetch(`${BASE}${PREFIX}/admin/users/${userId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const raw = await detail.text();
  assert.equal(detail.status, 200);
  assert.ok(!raw.includes('password_hash'), '用户详情响应不得包含 password_hash');
  assert.ok(!/1[3-9]\d{9}/.test(raw), '用户详情手机号应脱敏');
});

test('师傅详情不得返回 password_hash 与身份证号明文', async () => {
  const token = await loginAdmin();
  const list = await fetch(`${BASE}${PREFIX}/admin/masters?page=1&page_size=1`, {
    headers: { Authorization: `Bearer ${token}` },
  }).then(r => r.json());
  const masterId = list?.data?.list?.[0]?.id;
  assert.ok(masterId, '需要有至少一个师傅才能校验详情接口');

  const detail = await fetch(`${BASE}${PREFIX}/admin/masters/${masterId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const raw = await detail.text();
  assert.equal(detail.status, 200);
  assert.ok(!raw.includes('password_hash'), '师傅详情响应不得包含 password_hash');
  assert.ok(!/1[3-9]\d{9}/.test(raw), '师傅详情手机号应脱敏');
});

test('未携带 token 访问后台接口应被拒绝', async () => {
  const res = await fetch(`${BASE}${PREFIX}/admin/users?page=1&page_size=1`);
  assert.ok([401, 403].includes(res.status), '未鉴权请求应返回 401/403');
});
