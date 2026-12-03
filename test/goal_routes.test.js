const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const routeSource = fs.readFileSync(path.join(__dirname, '../controllers/goal_routes.js'), 'utf8');

function setup({ userId = 7, goal = { id: 12, author_id: 7 }, failIncrement = false } = {}) {
  let handlers;
  const findCalls = [];
  const incrementCalls = [];
  const router = {
    post() {},
    put(routePath, ...routeHandlers) {
      if (routePath === '/editBalance/:goalId') handlers = routeHandlers;
    },
    delete() {},
  };
  const Goal = {
    async findOne({ where }) {
      findCalls.push(where);
      return goal?.id === where.id && goal?.author_id === where.author_id ? goal : null;
    },
    async increment(field, options) {
      incrementCalls.push({ field, options });
      if (failIncrement) throw new Error('database unavailable');
    },
  };
  const User = { async findByPk() { return userId == null ? null : { id: userId }; } };
  const mockRequire = (name) => {
    if (name === 'express') return { Router: () => router };
    if (name === '../models/User') return User;
    if (name === '../models/Goal') return Goal;
    throw new Error('Unexpected import: ' + name);
  };

  vm.runInNewContext(routeSource, { require: mockRequire, module: { exports: {} }, console: { error() {} } });
  assert.equal(handlers.length, 3);
  return { handlers, findCalls, incrementCalls };
}

async function request(setupResult, { sessionUserId = 7, goalId = '12', amount = '5' } = {}) {
  const req = { session: { user_id: sessionUserId }, params: { goalId }, body: { amount } };
  const res = {
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    send(message) { this.message = message; return this; },
    redirect(location) { this.location = location; return this; },
  };
  let nextCalled = false;
  setupResult.handlers[0](req, res, () => { nextCalled = true; });
  if (!nextCalled) return res;
  nextCalled = false;
  await setupResult.handlers[1](req, res, () => { nextCalled = true; });
  if (!nextCalled) return res;
  await setupResult.handlers[2](req, res);
  return res;
}

test('redirects unauthenticated requests without querying goals', async () => {
  const route = setup();
  const res = await request(route, { sessionUserId: null });
  assert.equal(res.location, '/login');
  assert.equal(route.findCalls.length, 0);
  assert.equal(route.incrementCalls.length, 0);
});

test('rejects a stale session without changing a goal', async () => {
  const route = setup({ userId: null });
  const res = await request(route);
  assert.equal(res.statusCode, 401);
  assert.equal(route.incrementCalls.length, 0);
});

test('rejects malformed amounts and ids before querying goals', async () => {
  for (const input of [
    { amount: '1; DROP TABLE goals' },
    { amount: '1.5' },
    { amount: '-1' },
    { amount: '0' },
    { amount: ['5'] },
    { goalId: '12 OR 1=1' },
  ]) {
    const route = setup();
    const res = await request(route, input);
    assert.equal(res.statusCode, 400);
    assert.equal(route.findCalls.length, 0);
    assert.equal(route.incrementCalls.length, 0);
  }
});

test('does not update another user\'s goal', async () => {
  const route = setup({ goal: { id: 12, author_id: 8 } });
  const res = await request(route);
  assert.equal(res.statusCode, 404);
  assert.equal(route.incrementCalls.length, 0);
});

test('increments a signed-in user\'s goal with numeric input and owner scope', async () => {
  const route = setup();
  const res = await request(route, { amount: '25' });
  assert.equal(res.location, '/goals');
  assert.equal(route.findCalls.length, 1);
  assert.equal(route.findCalls[0].id, 12);
  assert.equal(route.findCalls[0].author_id, 7);
  assert.equal(route.incrementCalls.length, 1);
  assert.equal(route.incrementCalls[0].field, 'currentAmount');
  assert.equal(route.incrementCalls[0].options.by, 25);
  assert.equal(route.incrementCalls[0].options.where.id, 12);
  assert.equal(route.incrementCalls[0].options.where.author_id, 7);
});

test('returns a server error when the database update fails', async () => {
  const route = setup({ failIncrement: true });
  const res = await request(route);
  assert.equal(res.statusCode, 500);
});
