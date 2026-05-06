import jwt from "jsonwebtoken";

export const authAdmin = async (req, res, next) => {
  try {
    let token = req.cookies.adminAccessToken;

    if (!token && req.headers.authorization?.startsWith("Bearer ")) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Please Login First.",
      });
    }

    const decodedToken = jwt.verify(token, process.env.ADMIN_JWT_SECRET_KEY);
    if (decodedToken.email !== process.env.ADMIN_EMAIL) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized admin.",
      });
    }
    req.admin = decodedToken;
    next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Token has expired.",
      });
    }
    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({
        success: false,
        message: "Invalid token.",
      });
    }
    return res.status(500).json({
      success: false,
      message: "something went wrong. Network or Server down.",
      error: error.message,
    });
  }
};
