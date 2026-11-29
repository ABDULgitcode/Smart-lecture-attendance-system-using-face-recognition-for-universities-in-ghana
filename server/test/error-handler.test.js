import test from 'node:test';
import assert from 'node:assert/strict';
import { errorHandler } from '../src/middleware/error.js';
import { HttpError } from '../src/utils/http.js';

function mockRes() {
  return {
    headersSent: false,
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

test('surfaces intentional 503 HttpError messages', () => {
  const res = mockRes();
  errorHandler(new HttpError(503, 'Database is unavailable. Set MONGO_URI.'), {}, res, () => {});
  assert.equal(res.statusCode, 503);
  assert.equal(res.body.error, 'Database is unavailable. Set MONGO_URI.');
});

test('masks unexpected 500 errors', () => {
  const res = mockRes();
  const err = new Error('boom internals');
  errorHandler(err, {}, res, () => {});
  assert.equal(res.statusCode, 500);
  assert.equal(res.body.error, 'Something went wrong');
});
