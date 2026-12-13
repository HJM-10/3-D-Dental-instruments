import test from 'node:test';
import assert from 'node:assert/strict';
import api from '../src/services/api.js';

function simulate(t, status, detail) {
  const storage = new Map([['token', 'test'], ['user', '{}']]);
  const events = [];
  const previous = { window: globalThis.window, sessionStorage: globalThis.sessionStorage };
  t.after(() => Object.assign(globalThis, previous));
  globalThis.sessionStorage = {
    getItem: key => storage.get(key),
    removeItem: key => storage.delete(key),
  };
  globalThis.window = {
    dispatchEvent: event => events.push(event),
    location: { pathname: '/orders', replace: url => events.push(url) },
  };
  const response = { status, data: { detail } };
  const request = api.get('/orders/', {
    adapter: async () => { throw Object.assign(new Error('Failed'), { response }); },
  });
  return { storage, events, request };
}

test('role denial keeps the user signed in', async t => {
  const { storage, events, request } = simulate(t, 403, 'Not enough permissions');
  await assert.rejects(request);
  assert.equal(storage.get('token'), 'test');
  assert.equal(events[0].detail, 'Not enough permissions');
});

test('expired session is cleared', async t => {
  const { storage, events, request } = simulate(t, 401, 'Invalid credentials');
  await assert.rejects(request);
  assert.equal(storage.size, 0);
  assert.equal(events.at(-1), '/login');
});

test('FastAPI validation issues are displayable as text', async t => {
  const issues = [{ loc: ['body', 'quantity'], msg: 'Must be positive' }];
  const { events, request } = simulate(t, 422, issues);
  await assert.rejects(request, error => error.validationDetail === issues);
  assert.equal(events[0].detail, 'quantity: Must be positive');
});
