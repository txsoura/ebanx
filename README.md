# Account API

A small in-memory API for the EBANX engineering challenge. It uses Node.js built-in modules and has no dependencies.

## Run

Requires Node.js 18 or newer.

```sh
npm start
```

The server listens on port 3000 by default; set `PORT` to change it. All account data is lost when the process stops.

Run the local tests with:

```sh
npm test
```

## API

- `POST /reset`: clear all accounts; returns `200 OK`.
- `GET /balance?account_id=100`: return the balance as a JSON number, or `404` and `0` if the account does not exist.
- `POST /event`: process a JSON event; successful events return `201`.
  - Deposit: `{"type":"deposit","destination":"100","amount":10}`. Creates the destination account if necessary.
  - Withdraw: `{"type":"withdraw","origin":"100","amount":5}`. Returns `404` and `0` if the origin does not exist.
  - Transfer: `{"type":"transfer","origin":"100","destination":"300","amount":5}`. Returns `404` and `0` if the origin does not exist; creates the destination if necessary.

The challenge does not specify an insufficient-funds rule, so withdrawals and transfers can make a balance negative. Amounts must be non-negative numbers and account IDs must be non-empty strings. Invalid events return `400`.

## Official tester

Start the server and expose its port using a public tunnel, such as `ngrok http 3000`. Enter the tunnel URL in the [official tester](https://ipkiss.ebanx.ninja/) and run its test script. `/reset` clears the in-memory state, so do not use this API for real accounts.
