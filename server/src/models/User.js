import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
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

    avatar: {
      type: String,
      default: "",
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    // Email verification status
    emailVerificationStatus: {
      type: String,
      enum: ["pending", "verified", "legacy"],
      // Never backfill old accounts as pending during hydration or save.
      default: function () {
        return this?.isNew === false ? undefined : "pending";
      },
    },

    // Email verification token hash
    emailVerificationTokenHash: {
      type: String,
      select: false,
    },

    // Email verification token expiration
    emailVerificationExpiresAt: {
      type: Date,
      select: false,
    },

    // Email verification timestamp
    emailVerifiedAt: {
      type: Date,
      default: null,
    },

    // Last verification email sent timestamp
    emailVerificationSentAt: {
      type: Date,
      select: false,
    },

    // A different browser verified an account with a pre-set password.
    passwordSetupRequired: {
      type: Boolean,
      select: false,
    },

    // Password reset token hash
    passwordResetTokenHash: {
      type: String,
      select: false,
    },

    // Password reset expiration
    passwordResetExpiresAt: {
      type: Date,
      select: false,
    },

    // Last password change timestamp
    passwordChangedAt: {
      type: Date,
      select: false,
    },
    // JWT session version
    sessionVersion: {
      type: Number,
      default: 0,
      min: 0,
      select: false,
    },
  },
  {
    timestamps: true,

    toJSON: {
      transform(doc, ret) {
        delete ret.password;
        delete ret.passwordSetupRequired;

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

// Hash password before saving
userSchema.pre("save", async function () {
  if (!this.isModified("password")) {
    return;
  }

  if (Buffer.byteLength(this.password, "utf8") > 72) {
    throw new Error("Password exceeds bcrypt byte limit");
  }

  this.password = await bcrypt.hash(this.password, 12);
});

// Compare entered password with stored hash
userSchema.methods.comparePassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model("User", userSchema);

export default User;
