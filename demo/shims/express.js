// Express tối giản chạy trong trình duyệt (chỉ những gì server.js dùng)
function compile(path) {
  if (Array.isArray(path)) path = path[0];
  const keys = [];
  const re = new RegExp('^' + path.replace(/\/:(\w+)/g, (_, k) => { keys.push(k); return '/([^/]+)'; }) + '/?$');
  return { re, keys };
}
function Router() {
  const stack = [];
  const r = (req, res, next) => r.handle(req, res, next);
  for (const m of ['get', 'post', 'put', 'delete']) {
    r[m] = (path, ...fns) => { const c = compile(path); fns.forEach((fn) => stack.push({ method: m.toUpperCase(), ...c, fn })); return r; };
  }
  r.use = (path, ...fns) => {
    if (typeof path === 'function') { fns.unshift(path); path = ''; }
    fns.forEach((fn) => stack.push({ use: true, prefix: path, fn }));
    return r;
  };
  r.set = () => r;
  r.handle = (req, res, done) => {
    let i = 0;
    const next = async (err) => {
      const layer = stack[i++];
      if (!layer) return done(err);
      try {
        if (layer.use) {
          if (layer.prefix && !(req.path === layer.prefix || req.path.startsWith(layer.prefix + '/'))) return next(err);
          if (layer.fn.length === 4) return err ? await layer.fn(err, req, res, next) : next();
          if (err) return next(err);
          if (layer.prefix) {
            const saved = req.path;
            req.path = req.path.slice(layer.prefix.length) || '/';
            return await layer.fn(req, res, (e) => { req.path = saved; return next(e); });
          }
          return await layer.fn(req, res, next);
        }
        if (err || layer.method !== req.method) return next(err);
        const m = layer.re.exec(req.path);
        if (!m) return next();
        req.params = Object.fromEntries(layer.keys.map((k, j) => [k, decodeURIComponent(m[j + 1])]));
        return await layer.fn(req, res, next);
      } catch (e) { return next(e); }
    };
    return next();
  };
  return r;
}
function express() { const app = Router(); app.listen = () => {}; return app; }
express.Router = Router;
express.json = () => (req, res, next) => next();
express.static = () => (req, res, next) => next();
module.exports = express;
