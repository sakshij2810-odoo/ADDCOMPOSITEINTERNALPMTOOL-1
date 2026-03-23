const axios = require('axios');

class OdooClient {
  constructor({ url, db, email, apiKey }) {
    this.url = url.replace(/\/$/, '');
    this.db = db;
    this.email = email;
    this.apiKey = apiKey;
    this.uid = null;
  }

  async _jsonRpc(service, method, args) {
    const response = await axios.post(
      `${this.url}/jsonrpc`,
      {
        jsonrpc: '2.0',
        method: 'call',
        id: Date.now(),
        params: { service, method, args },
      },
      { timeout: 30000, headers: { 'Content-Type': 'application/json' } }
    );

    const { result, error } = response.data;
    if (error) {
      throw new Error(error.data?.message || error.message || 'Odoo JSON-RPC error');
    }
    return result;
  }

  async authenticate() {
    const uid = await this._jsonRpc('common', 'authenticate', [
      this.db,
      this.email,
      this.apiKey,
      {},
    ]);

    if (!uid || uid === false) {
      throw new Error('Authentication failed — check your Odoo URL, database name, email, and API key.');
    }

    this.uid = uid;
    return uid;
  }

  async executeKw(model, method, args = [], kwargs = {}) {
    if (!this.uid) await this.authenticate();
    return this._jsonRpc('object', 'execute_kw', [
      this.db,
      this.uid,
      this.apiKey,
      model,
      method,
      args,
      kwargs,
    ]);
  }

  async getServerVersion() {
    return this._jsonRpc('common', 'version', []);
  }

  async searchRead(model, domain = [], fields = [], opts = {}) {
    return this.executeKw(model, 'search_read', [domain], {
      fields,
      limit: opts.limit || 1000,
      offset: opts.offset || 0,
      order: opts.order || 'id asc',
    });
  }
}

module.exports = OdooClient;
