const MAX_LIMIT = 100;
const MAX_OFFSET = 10000;

function parsePagination(req, _res, next) {
  let limit = parseInt(req.query.limit, 10);
  let offset = parseInt(req.query.offset, 10);

  if (isNaN(limit) || limit < 1) limit = MAX_LIMIT;
  if (isNaN(offset) || offset < 0) offset = 0;

  if (limit > MAX_LIMIT) limit = MAX_LIMIT;
  if (offset > MAX_OFFSET) offset = MAX_OFFSET;

  req.pagination = { limit, offset };
  next();
}

function sanitizeInput(req, _res, next) {
  if (req.body && req.body.title) {
    req.body.title = String(req.body.title).trim();
  }
  if (req.body && req.body.description) {
    req.body.description = String(req.body.description).trim();
  }
  next();
}

module.exports = { parsePagination, sanitizeInput, MAX_LIMIT, MAX_OFFSET };
