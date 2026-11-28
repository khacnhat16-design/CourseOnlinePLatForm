export const authorizeRoles = (...allowedRoles) => (req, res, next) => {
  next();
};
