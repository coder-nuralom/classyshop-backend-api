import jwt from "jsonwebtoken";

export const userAuth = async (req, res, next) => {
  try {
    let token = req.cookies.accessToken;

    if (!token && req.headers.authorization?.startsWith("Bearer ")) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Please Login first.",
      });
    }

    const decodedToken = jwt.verify(token, process.env.ACCESSTOKEN_SECRET_KEY);
    req.userId = decodedToken.id;
    next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Token has expired.",
      });
    }
    return res.status(401).json({
      success: false,
      message: "Invalid Token.",
    });
  }
};
