const authorizeRoles = (...allowedRoles) => {
    return (req, res, next) => {

        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "Authentication required"
            });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "Access denied"
            });
        }

        if (req.user.mustChangePassword) {
            return res.status(403).json({
                success: false,
                message: "Change your temporary password first"
            });
        }

        next();
    };
};

module.exports = { authorizeRoles };