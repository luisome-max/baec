const jwt = require('jsonwebtoken');

function authenticateAdmin(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Autenticacion requerida' });
  }
  try {
    const decoded = jwt.verify(header.slice(7), process.env.JWT_SECRET);
    if (decoded.role !== 'admin') return res.status(403).json({ error: 'Acceso restringido' });
    req.admin = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Sesion invalida o expirada' });
  }
}

function authenticateParticipant(req, res, next) {
  const id = req.headers['x-participant-id'];
  if (!id) return res.status(401).json({ error: 'Identificador de participante requerido' });
  req.participantId = id;
  next();
}

module.exports = { authenticateAdmin, authenticateParticipant };