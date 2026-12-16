const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const createServer = require('../src/server');

test('implements the challenge request and response sequence', async (t) => {
  const server = createServer().listen(0);
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  async function request(path, body) {
    const options = body === undefined ? {} : {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    };
    const response = await fetch(baseUrl + path, options);
    const text = await response.text();
    return { status: response.status, body: text === 'OK' ? text : JSON.parse(text) };
  }

  assert.deepEqual(await request('/reset', {}), { status: 200, body: 'OK' });
  assert.deepEqual(await request('/balance?account_id=1234'), { status: 404, body: 0 });
  assert.deepEqual(await request('/event', { type: 'deposit', destination: '100', amount: 10 }),
    { status: 201, body: { destination: { id: '100', balance: 10 } } });
  assert.deepEqual(await request('/event', { type: 'deposit', destination: '100', amount: 10 }),
    { status: 201, body: { destination: { id: '100', balance: 20 } } });
  assert.deepEqual(await request('/balance?account_id=100'), { status: 200, body: 20 });
  assert.deepEqual(await request('/event', { type: 'withdraw', origin: '200', amount: 10 }),
    { status: 404, body: 0 });
  assert.deepEqual(await request('/event', { type: 'withdraw', origin: '100', amount: 5 }),
    { status: 201, body: { origin: { id: '100', balance: 15 } } });
  assert.deepEqual(await request('/event', { type: 'transfer', origin: '100', destination: '300', amount: 15 }),
    { status: 201, body: { origin: { id: '100', balance: 0 }, destination: { id: '300', balance: 15 } } });
  assert.deepEqual(await request('/event', { type: 'transfer', origin: '200', destination: '300', amount: 15 }),
    { status: 404, body: 0 });

  assert.deepEqual(await request('/balance?account_id=100'), { status: 200, body: 0 });
  assert.deepEqual(await request('/balance?account_id=300'), { status: 200, body: 15 });
  assert.deepEqual(await request('/event', { type: 'transfer', origin: '300', destination: '300', amount: 5 }),
    { status: 201, body: { origin: { id: '300', balance: 15 }, destination: { id: '300', balance: 15 } } });
  assert.deepEqual(await request('/event', { type: 'transfer', origin: '300', destination: '100', amount: 5 }),
    { status: 201, body: { origin: { id: '300', balance: 10 }, destination: { id: '100', balance: 5 } } });
  assert.deepEqual(await request('/event', { type: 'deposit', destination: '300', amount: -1 }),
    { status: 400, body: { error: 'Invalid event' } });
  assert.deepEqual(await request('/balance?account_id=300'), { status: 200, body: 10 });
  assert.deepEqual(await request('/event', { type: 'withdraw', origin: '100', amount: 7 }),
    { status: 201, body: { origin: { id: '100', balance: -2 } } });
  assert.deepEqual(await request('/reset', {}), { status: 200, body: 'OK' });
  assert.deepEqual(await request('/balance?account_id=300'), { status: 404, body: 0 });
});

test('rejects malformed JSON without stopping the server', async (t) => {
  const server = createServer().listen(0);
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const response = await fetch(`${baseUrl}/event`, { method: 'POST', body: '{' });

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'Invalid JSON' });
  const balance = await fetch(`${baseUrl}/balance?account_id=1`);
  assert.equal(balance.status, 404);
  assert.equal(await balance.json(), 0);
});
