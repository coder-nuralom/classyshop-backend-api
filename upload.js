export const uploadProfileImage = async (req, res) => {
  try {
    const userId = req.userId;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded.",
      });
    }
    console.log(req.file);

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "No user found.",
      });
    }

    // delete old image
    if (user.avatar?.public_id) {
      await cloudinary.uploader.destroy(user.avatar.public_id);
    }

    //upload new image
    const result = await cloudinary.uploader.upload(req.file.path, {
      folder: "ecommerce-user-profile",
    });
    console.log(result);

    // save to database
    user.avatar = {
      url: result.secure_url,
      public_id: result.public_id,
    };

    await user.save();

    // delete from localStorage
    fs.unlinkSync(req.file.path);

    return res.status(200).json({
      success: true,
      message: "Image uploaded successfully..!",
      user,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "failed to upload image.",
      error,
    });
  }
};
