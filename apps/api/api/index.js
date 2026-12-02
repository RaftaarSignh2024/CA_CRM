const mod = require('../dist/src/main');
const handler = mod.default || mod;

module.exports = (req, res) => {
  if (!req.url || req.url === '/' || req.url === '/api') {
    req.url = '/api/v1/health';
  }
  return handler(req, res);
};
