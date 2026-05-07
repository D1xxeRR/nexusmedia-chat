import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
    },
    username: {
      type: String,
      required: true,
      unique: true,
    },
    email: {
      type: String,
      lowercase: true,
      trim: true,
      index: { unique: true, sparse: true },
    },
    password: {
      type: String,
      minlength: 6,
    },
    googleId: {
      type: String,
      index: { unique: true, sparse: true },
    },
    gender: {
      type: String,
      enum: ["male", "female"],
    },
    profilePic: {
      type: String,
      default: "",
    },
    bio: {
      type: String,
      default: "",
      maxlength: 200,
    },
    lastSeen: {
      type: Date,
      default: null,
    },
    resetPasswordToken: {
      type: String,
      index: true,
    },
    resetPasswordExpires: {
      type: Date,
    },
    pinnedChats: [mongoose.Schema.Types.ObjectId], // stores user IDs and group conversation IDs
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);
export default User;
