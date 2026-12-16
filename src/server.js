const http = require('node:http');
const Accounts = require('./accounts');

function sendJson(response, status, value) {
  response.writeHead(status, { 'Content-Type': 'application/json' });
  response.end(JSON.stringify(value));
}

function validEvent(event) {
  if (!event || typeof event !== 'object' || Array.isArray(event)) return false;
  if (typeof event.amount !== 'number' || !Number.isFinite(event.amount) || event.amount < 0) {
    return false;
  }

  const validId = (id) => typeof id === 'string' && id.length > 0;
  switch (event.type) {
    case 'deposit':
      return validId(event.destination);
    case 'withdraw':
      return validId(event.origin);
    case 'transfer':
      return validId(event.origin) && validId(event.destination);
    default:
      return false;
  }
}

function createServer(accounts = new Accounts()) {
  return http.createServer(async (request, response) => {
    try {
      const url = new URL(request.url, 'http://localhost');

      if (request.method === 'POST' && url.pathname === '/reset') {
        accounts.reset();
        response.writeHead(200, { 'Content-Type': 'text/plain' });
        response.end('OK');
        return;
      }

      if (request.method === 'GET' && url.pathname === '/balance') {
        const id = url.searchParams.get('account_id');
        if (!id) {
          sendJson(response, 400, { error: 'account_id is required' });
          return;
        }
        const balance = accounts.balance(id);
        sendJson(response, balance === undefined ? 404 : 200, balance ?? 0);
        return;
      }

      if (request.method === 'POST' && url.pathname === '/event') {
        request.setEncoding('utf8');
        let body = '';
        for await (const chunk of request) body += chunk;

        let event;
        try {
          event = JSON.parse(body);
        } catch (error) {
          if (!(error instanceof SyntaxError)) throw error;
          sendJson(response, 400, { error: 'Invalid JSON' });
          return;
        }

        if (!validEvent(event)) {
          sendJson(response, 400, { error: 'Invalid event' });
          return;
        }

        let result;
        if (event.type === 'deposit') {
          result = { destination: accounts.deposit(event.destination, event.amount) };
        } else if (event.type === 'withdraw') {
          const origin = accounts.withdraw(event.origin, event.amount);
          result = origin && { origin };
        } else {
          result = accounts.transfer(event.origin, event.destination, event.amount);
        }
        sendJson(response, result ? 201 : 404, result || 0);
        return;
      }

      sendJson(response, 404, { error: 'Not found' });
    } catch (error) {
      console.error('Request failed:', error);
      if (!response.headersSent) {
        sendJson(response, 500, { error: 'Internal server error' });
      } else {
        response.destroy();
      }
    }
  });
}

module.exports = createServer;
