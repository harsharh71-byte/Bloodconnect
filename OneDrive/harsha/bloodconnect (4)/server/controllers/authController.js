import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { User } from "../models/User.js";
import { Donor } from "../models/Donor.js";
import {
  signAuthToken,
  setAuthCookie,
  clearAuthCookie
} from "../middleware/auth.js";
import { HttpError } from "../middleware/errorHandler.js";
import { sendEmailNotification } from "../services/emailService.js";
import { DEMO_DONOR_EMAIL, DEMO_RECIPIENT_EMAIL } from "../services/seedService.js";
import { env } from "../config/env.js";
function serializeUser(user) {
  return {
    id: user._id.toString(),
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    city: user.city,
    state: user.state,
    role: user.role,
    status: user.status,
    avatarUrl: user.avatarUrl || null,
    isDemoData: Boolean(user.isDemoData),
    createdAt: user.createdAt
  };
}
async function getBootstrapStatus(_req, res, next) {
  try {
    const adminCount = await User.countDocuments({ role: "admin" });
    res.json({
      adminSetupRequired: adminCount === 0,
      demoAccountsAvailable: true
    });
  } catch (err) {
    next(err);
  }
}
async function bootstrapAdmin(req, res, next) {
  try {
    const existingAdminCount = await User.countDocuments({ role: "admin" });
    if (existingAdminCount > 0) {
      throw new HttpError(
        403,
        "An administrator account has already been configured. Please sign in normally."
      );
    }
    const { fullName, email, phone, password, city, state } = req.body;
    const normalizedEmail = String(email).trim().toLowerCase();
    const duplicate = await User.findOne({ email: normalizedEmail });
    if (duplicate) {
      throw new HttpError(409, "An account with this email already exists.");
    }
    const passwordHash = await bcrypt.hash(String(password), 10);
    const admin = await User.create({
      fullName: String(fullName).trim(),
      email: normalizedEmail,
      phone: String(phone).trim(),
      passwordHash,
      city: String(city).trim(),
      state: String(state).trim(),
      role: "admin",
      status: "active",
      isDemoData: false
    });
    const token = signAuthToken(admin);
    setAuthCookie(res, token);
    res.status(201).json({
      message: "Administrator account created and signed in.",
      token,
      user: serializeUser(admin)
    });
  } catch (err) {
    next(err);
  }
}
async function register(req, res, next) {
  try {
    const { fullName, email, phone, password, city, state, role } = req.body;
    const normalizedEmail = String(email).trim().toLowerCase();
    const safeRole = role === "recipient" ? "recipient" : "donor";
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      throw new HttpError(409, "An account with this email already exists.");
    }
    const passwordHash = await bcrypt.hash(String(password), 10);
    const user = await User.create({
      fullName: String(fullName).trim(),
      email: normalizedEmail,
      phone: String(phone).trim(),
      passwordHash,
      city: String(city).trim(),
      state: String(state).trim(),
      role: safeRole,
      status: "active",
      isDemoData: false
    });
    const token = signAuthToken(user);
    setAuthCookie(res, token);
    res.status(201).json({
      message: "Account registered successfully.",
      token,
      user: serializeUser(user)
    });
  } catch (err) {
    next(err);
  }
}
async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select("+passwordHash");
    if (!user) {
      throw new HttpError(401, "Invalid email or password.");
    }
    if (user.status === "suspended") {
      throw new HttpError(403, "This account has been suspended by an administrator.");
    }
    const valid = await bcrypt.compare(String(password), user.passwordHash);
    if (!valid) {
      throw new HttpError(401, "Invalid email or password.");
    }
    const token = signAuthToken(user);
    setAuthCookie(res, token);
    const donorProfile = await Donor.findOne({ userId: user._id }).select("_id bloodGroup isAvailable isVerified");
    res.json({
      message: "Signed in successfully.",
      token,
      user: serializeUser(user),
      hasDonorProfile: Boolean(donorProfile)
    });
  } catch (err) {
    next(err);
  }
}
async function demoLogin(req, res, next) {
  try {
    const { role } = req.body;
    if (role !== "donor" && role !== "recipient") {
      throw new HttpError(
        400,
        "Quick demo login is available only for the demonstration Donor or Recipient accounts."
      );
    }
    const email = role === "donor" ? DEMO_DONOR_EMAIL : DEMO_RECIPIENT_EMAIL;
    const user = await User.findOne({ email, isDemoData: true });
    if (!user) {
      throw new HttpError(404, "Demonstration account not found.");
    }
    if (user.status === "suspended") {
      throw new HttpError(403, "This demonstration account is currently suspended.");
    }
    const token = signAuthToken(user);
    setAuthCookie(res, token);
    const donorProfile = await Donor.findOne({ userId: user._id }).select("_id");
    res.json({
      message: `Signed into demonstration ${role} account.`,
      token,
      user: serializeUser(user),
      hasDonorProfile: Boolean(donorProfile)
    });
  } catch (err) {
    next(err);
  }
}
async function logout(_req, res) {
  clearAuthCookie(res);
  res.json({ message: "Signed out successfully." });
}
async function getMe(req, res, next) {
  try {
    if (!req.user) {
      throw new HttpError(401, "Not authenticated.");
    }
    const donorProfile = await Donor.findOne({ userId: req.user._id }).select(
      "_id bloodGroup isAvailable isVerified"
    );
    const token = signAuthToken(req.user);
    res.json({
      user: serializeUser(req.user),
      token,
      hasDonorProfile: Boolean(donorProfile)
    });
  } catch (err) {
    next(err);
  }
}
async function getSession(req, res, next) {
  try {
    if (!req.user) {
      res.json({ authenticated: false, user: null, token: null, hasDonorProfile: false });
      return;
    }
    const donorProfile = await Donor.findOne({ userId: req.user._id }).select("_id");
    const token = signAuthToken(req.user);
    res.json({
      authenticated: true,
      user: serializeUser(req.user),
      token,
      hasDonorProfile: Boolean(donorProfile)
    });
  } catch (err) {
    next(err);
  }
}
async function updateAccountProfile(req, res, next) {
  try {
    if (!req.user) throw new HttpError(401, "Authentication required.");
    const { fullName, phone, city, state } = req.body;
    if (fullName) req.user.fullName = String(fullName).trim();
    if (phone) req.user.phone = String(phone).trim();
    if (city) req.user.city = String(city).trim();
    if (state) req.user.state = String(state).trim();
    await req.user.save();
    res.json({
      message: "Account profile updated.",
      user: serializeUser(req.user)
    });
  } catch (err) {
    next(err);
  }
}
async function forgotPassword(req, res, next) {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const user = await User.findOne({ email }).select(
      "+resetPasswordTokenHash +resetPasswordExpiresAt"
    );
    if (!user) {
      res.json({
        message: "If an account matches that email, password reset instructions have been prepared.",
        emailDelivered: false
      });
      return;
    }
    const rawToken = crypto.randomBytes(24).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    user.resetPasswordTokenHash = tokenHash;
    user.resetPasswordExpiresAt = new Date(Date.now() + 30 * 60 * 1e3);
    await user.save();
    const resetUrl = `${env.appUrl}/reset-password?token=${rawToken}`;
    const emailResult = await sendEmailNotification({
      to: user.email,
      subject: "BloodConnect Password Reset Request",
      text: `You requested a password reset for BloodConnect.

Use this link within 30 minutes:
${resetUrl}

Reset code: ${rawToken}`
    });
    res.json({
      message: emailResult.delivered ? "Password reset instructions have been sent to your email address." : "Password reset token generated. SMTP is not configured in this environment, so use the reset token below for local testing.",
      emailDelivered: emailResult.delivered,
      smtpConfigured: emailResult.configured,
      ...env.nodeEnv !== "production" && !emailResult.delivered ? { previewResetToken: rawToken } : {}
    });
  } catch (err) {
    next(err);
  }
}
async function resetPassword(req, res, next) {
  try {
    const rawToken = String(req.body.token || "").trim();
    const newPassword = String(req.body.password || "");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const user = await User.findOne({
      resetPasswordTokenHash: tokenHash,
      resetPasswordExpiresAt: { $gt: /* @__PURE__ */ new Date() }
    }).select("+passwordHash +resetPasswordTokenHash +resetPasswordExpiresAt");
    if (!user) {
      throw new HttpError(400, "Reset token is invalid or has expired.");
    }
    user.passwordHash = await bcrypt.hash(newPassword, 10);
    user.resetPasswordTokenHash = void 0;
    user.resetPasswordExpiresAt = void 0;
    await user.save();
    res.json({
      message: "Your password has been updated. You can now sign in with your new password."
    });
  } catch (err) {
    next(err);
  }
}
export {
  bootstrapAdmin,
  demoLogin,
  forgotPassword,
  getBootstrapStatus,
  getMe,
  getSession,
  login,
  logout,
  register,
  resetPassword,
  updateAccountProfile
};
