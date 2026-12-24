// models/Vendor.js - COMPLETE UPDATED
const mongoose = require("mongoose");

const VendorSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, unique: true, required: true },
    password: { type: String, required: true },
    role: { type: String, enum: ["vendor"], default: "vendor" },
    phone: { type: String, default: "" },
    company: { type: String, default: "" },

    plan: {
      type: String,
      enum: ["none", "founding", "starter", "growth", "premium"],
      default: "none",
    },
    planName: { type: String, default: "None" },
    commissionRate: { type: Number, default: 0 },

    status: {
      type: String,
      enum: ["active", "inactive", "pending", "suspended"],
      default: "pending",
    },
    planUpdatedAt: { type: Date, default: Date.now },
    totalOrders: { type: Number, default: 0 },

    // STATUS HISTORY
    statusHistory: [
      {
        status: { type: String },
        previousStatus: { type: String },
        changedBy: { type: String },
        changedByName: { type: String },
        reason: { type: String },
        timestamp: { type: Date, default: Date.now },
      },
    ],
    suspendedAt: { type: Date },
    suspensionReason: { type: String },
    suspendedBy: { type: String },
    reactivatedAt: { type: Date },
    lastStatusChange: { type: Date },
    statusChangeCount: { type: Number, default: 0 },
    planExpiresAt: { type: Date, default: null },
    planStartedAt: { type: Date, default: null },

    // PASSWORD RESET
    resetPasswordToken: { type: String, default: undefined, index: true },
    resetPasswordExpires: { type: Date, default: undefined },
    passwordLastChanged: { type: Date, default: undefined },

    // FREE TRIAL
    freeOrdersUsed: { type: Number, default: 0, min: 0 },
    freeOrdersLimit: { type: Number, default: 3 },
    isFreeTrialActive: { type: Boolean, default: true },
    hasCompletedFreeTrial: { type: Boolean, default: false },

    // PAYMENT
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
      index: true,
    },

    // ✅ NGO FOUNDER FLAG
    isNgoFounder: {
      type: Boolean,
      default: false,
    },

    lastRazorpayOrderId: { type: String, default: null, index: true },
    lastRazorpayPaymentId: { type: String, default: null, index: true },
    paymentAmountPaise: { type: Number, default: 0 },
    paymentCapturedAt: { type: Date, default: null },
    onboardingCompletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// ============================================================
// 🎁 HELPER METHOD — Can vendor create orders?
// ============================================================
VendorSchema.methods.canCreateOrder = function () {
  // ✅ NGO Founder માટે કાયમી મંજૂરી — કોઈ commission કે plan નહીં
  if (this.isNgoFounder === true || this.plan === "founding") {
    return {
      allowed: true,
      reason: "ngo_founder",
      isFreeTrial: false,
      isNgoFounder: true,
      remaining: Infinity,
      commissionRate: 0,
    };
  }

  const used = this.freeOrdersUsed || 0;
  const limit = this.freeOrdersLimit || 3;

  if (used < limit) {
    return {
      allowed: true,
      reason: "free_trial",
      isFreeTrial: true,
      remaining: limit - used,
      used,
      limit,
    };
  }

  const paidPlans = ["starter", "growth", "premium"];
  const hasPlan = this.plan && paidPlans.includes(this.plan.toLowerCase());

  if (hasPlan) {
    return {
      allowed: true,
      reason: "has_plan",
      isFreeTrial: false,
      remaining: Infinity,
    };
  }

  return {
    allowed: false,
    reason: "trial_exhausted",
    isFreeTrial: false,
    remaining: 0,
    used,
    limit,
  };
};

// ============================================================
// 🎁 HELPER METHOD — Increment free order counter
// ============================================================
VendorSchema.methods.incrementFreeOrder = async function () {
  // NGO Founder ના counter વધારવાની જરૂર નથી
  if (this.isNgoFounder === true || this.plan === "founding") {
    return this;
  }

  const used = this.freeOrdersUsed || 0;
  const limit = this.freeOrdersLimit || 3;
  if (used >= limit) return this;

  this.freeOrdersUsed = used + 1;
  if (this.freeOrdersUsed >= limit) {
    this.isFreeTrialActive = false;
    this.hasCompletedFreeTrial = true;
  }
  return this.save();
};

module.exports =
  mongoose.models.Vendor || mongoose.model("Vendor", VendorSchema);