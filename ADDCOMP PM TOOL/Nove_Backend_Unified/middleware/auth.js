const jwt = require('jsonwebtoken');
const config = require('../config/environment');
const { createApiError } = require('../utils/apiResponse');

/**
 * Authentication middleware to verify JWT token
 * Attaches decoded user info to req.user
 */
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json(
      createApiError('UNAUTHORIZED', 'Access token required')
    );
  }

  try {
    const decoded = jwt.verify(token, config.jwt.secret);
    req.user = decoded; // Contains { user_uuid, email, role_value, etc. }
    next();
  } catch (error) {
    console.error('❌ [AUTH] Token verification failed:', error.message);
    return res.status(403).json(
      createApiError('FORBIDDEN', 'Invalid or expired token')
    );
  }
};

/**
 * Authorization middleware to verify user_uuid matches authenticated user
 * Use after authenticateToken middleware
 */
const authorizeUser = (req, res, next) => {
  const requestedUserUuid = req.query.user_uuid || req.body.user_uuid || req.params.user_uuid;
  const authenticatedUserUuid = req.user?.user_uuid;

  if (!authenticatedUserUuid) {
    return res.status(401).json(
      createApiError('UNAUTHORIZED', 'Authentication required')
    );
  }

  if (requestedUserUuid && requestedUserUuid !== authenticatedUserUuid) {
    console.warn(`⚠️ [AUTH] Authorization failed: User ${authenticatedUserUuid} attempted to access data for ${requestedUserUuid}`);
    return res.status(403).json(
      createApiError('FORBIDDEN', 'You can only access your own data')
    );
  }

  next();
};

module.exports = {
  authenticateToken,
  authorizeUser
};
