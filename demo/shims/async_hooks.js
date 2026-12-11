// AsyncLocalStorage tối giản cho trình duyệt (bản demo chỉ có 1 người dùng)
class AsyncLocalStorage {
  constructor() { this.store = undefined; }
  getStore() { return this.store; }
  async run(store, fn) { const prev = this.store; this.store = store; try { return await fn(); } finally { this.store = prev; } }
}
module.exports = { AsyncLocalStorage };
