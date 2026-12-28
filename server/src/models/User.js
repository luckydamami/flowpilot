import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    // ========================================
    // BASIC PROFILE INFORMATION
    // ========================================

    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 60,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
      minlength: 8,
      select: false,
    },

    // ========================================
    // PROFILE AVATAR
    // ========================================

    avatar: {
      type: String,
      default: "",
    },

    avatarPublicId: {
      type: String,
      trim: true,
      select: false,
    },

    // ========================================
    // ACCOUNT STATUS
    // ========================================

    isActive: {
      type: Boolean,
      default: true,
    },

    // ========================================
    // EMAIL VERIFICATION
    // ========================================

    emailVerificationStatus: {
      type: String,
      enum: ["pending", "verified", "legacy"],

      default: function () {
        return this?.isNew === false ? undefined : "pending";
      },
    },

    emailVerificationTokenHash: {
      type: String,
      select: false,
    },

    emailVerificationExpiresAt: {
      type: Date,
      select: false,
    },

    emailVerifiedAt: {
      type: Date,
      default: null,
    },

    emailVerificationSentAt: {
      type: Date,
      select: false,
    },

    passwordSetupRequired: {
      type: Boolean,
      select: false,
    },

    // ========================================
    // PASSWORD RESET
    // ========================================

    passwordResetTokenHash: {
      type: String,
      select: false,
    },

    passwordResetExpiresAt: {
      type: Date,
      select: false,
    },

    passwordChangedAt: {
      type: Date,
      select: false,
    },

    // ========================================
    // SESSION SECURITY
    // ========================================

    sessionVersion: {
      type: Number,
      default: 0,
      min: 0,
      select: false,
    },
  },
  {
    timestamps: true,

    // Exclude internal fields from JSON responses
    toJSON: {
      transform(doc, ret) {
        delete ret.password;
        delete ret.passwordSetupRequired;

        // Avatar management
        delete ret.avatarPublicId;

        // Password reset security
        delete ret.passwordResetTokenHash;
        delete ret.passwordResetExpiresAt;
        delete ret.passwordChangedAt;

        // Email verification security
        delete ret.emailVerificationTokenHash;
        delete ret.emailVerificationExpiresAt;
        delete ret.emailVerificationSentAt;

        // Session security
        delete ret.sessionVersion;

        delete ret.__v;

        return ret;
      },
    },
  },
);

// ========================================
// HASH PASSWORD BEFORE SAVING
// ========================================

userSchema.pre("save", async function () {
  if (!this.isModified("password")) {
    return;
  }

  if (Buffer.byteLength(this.password, "utf8") > 72) {
    throw new Error("Password exceeds bcrypt byte limit");
  }

  this.password = await bcrypt.hash(this.password, 12);
});

// ========================================
// COMPARE PASSWORD
// ========================================

userSchema.methods.comparePassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model("User", userSchema);

export default User;
