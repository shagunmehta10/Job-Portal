// middleware/auth.js
// Two gates: `protect` confirms the request carries a valid JWT.
// `authorize(...roles)` confirms the logged-in user's role is allowed —
// this is the Role-Based Access Control (RBAC) layer. Example:
//
//   router.post('/jobs', protect, authorize('employer'), createJob)
//
// means: must be logged in, AND must be an employer.

const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  let token;
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ message: 'Not authorized, no token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Re-check the user still exists (and grab their current role — in case
    // it changed since the token was issued).
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ message: 'Not authorized, user no longer exists' });
    }

    req.user = { id: user._id.toString(), role: user.role, email: user.email, name: user.name };
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Not authorized, token invalid or expired' });
  }
};

const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Not authorized' });
  }
  if (!allowedRoles.includes(req.user.role)) {
    return res.status(403).json({
      message: `Forbidden — this action requires one of these roles: ${allowedRoles.join(', ')}`,
    });
  }
  next();
};

module.exports = { protect, authorize };
