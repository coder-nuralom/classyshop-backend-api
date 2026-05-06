import jwt from "jsonwebtoken";

export const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "All fields are required.",
      });
    }

    if (
      email === process.env.ADMIN_EMAIL &&
      password === process.env.ADMIN_PASSWORD
    ) {
      let token = jwt.sign({ email }, process.env.ADMIN_JWT_SECRET_KEY, {
        expiresIn: "7d",
      });

      res.cookie("adminAccessToken", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      return res.status(200).json({
        success: false,
        message: "LoggedIn successfully..!",
        adminAccessToken: token,
      });
    } else {
      return res.status(400).json({
        success: false,
        message: "Invalid Credentials",
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to Admin Login.",
      error: error.message,
    });
  }
};

export const adminLogout = async (req, res) => {
  try {
    res.clearCookie("adminAccessToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
    });

    return res.status(200).json({
      success: true,
      message: "Logged out successfully..",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to logout.",
    });
  }
};
