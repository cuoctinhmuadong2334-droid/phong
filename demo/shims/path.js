exports.join = (...a) => a.join('/').replace(/\/+/g, '/');
exports.dirname = (p) => p.replace(/\/[^/]*$/, '') || '/';
