const mod = require('../dist/src/main');
const handler = mod.default || mod;

module.exports = (req, res) => {
  const url = new URL(req.url || '/', 'http://localhost');
  const targetPath = url.searchParams.get('__path');
  if (targetPath !== null) {
    url.searchParams.delete('__path');
    const qs = url.searchParams.toString();
    const normalized =
      targetPath === '/' || targetPath === '' ? '/api/v1/health' : targetPath;
    req.url = qs ? `${normalized}?${qs}` : normalized;
  } else if (!req.url || req.url === '/' || req.url === '/api') {
    req.url = '/api/v1/health';
  }
  req.originalUrl = req.url;
  return handler(req, res);
};
