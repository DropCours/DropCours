const jwt = require('jsonwebtoken');
const User = require('../models/User');

const verifierToken = async (req, res, next) => {
  const entete = req.headers.authorization;
  if (!entete || !entete.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Token manquant' });
  }
  try {
    const decode = jwt.verify(entete.split(' ')[1], process.env.JWT_SECRET);
    const user = await User.findById(decode.id);
    if (!user || !user.actif) {
      return res.status(401).json({ message: 'Compte invalide ou désactivé' });
    }
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Token invalide' });
  }
};

const autoriser = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ message: 'Accès refusé' });
  }
  next();
};

module.exports = { verifierToken, autoriser };
