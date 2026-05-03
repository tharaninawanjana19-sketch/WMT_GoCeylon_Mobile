const mongoose = require('mongoose');

const ProviderVerificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },

    // ─── Business Info ────────────────────────────────────────────────────────
    businessName: {
      type: String,
      required: [true, 'Business name is required'],
      trim: true,
    },
    businessType: {
      type: String,
      enum: [
        'adventure_tourism',
        'cultural_experience',
        'culinary_tourism',
        'accommodation',
        'transport',
        'community_experience',
        'other',
      ],
      required: true,
    },
    businessRegistrationNumber: { type: String, trim: true },
    taxIdentificationNumber: { type: String, trim: true },
    yearsInOperation: { type: Number, min: 0 },
    description: {
      type: String,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },

    // ─── Contact & Location ───────────────────────────────────────────────────
    businessAddress: {
      street: { type: String },
      city: { type: String, required: true },
      district: { type: String },
      province: { type: String },
      postalCode: { type: String },
    },
    businessPhone: { type: String },
    businessEmail: { type: String },
    website: { type: String },

    // ─── Banking & Payout ─────────────────────────────────────────────────────
    bankAccountName: { type: String, select: false },
    bankAccountNumber: { type: String, select: false },
    bankName: { type: String, select: false },
    bankBranch: { type: String, select: false },

    // ─── Documents ────────────────────────────────────────────────────────────
    documents: [
      {
        type: {
          type: String,
          enum: ['business_license', 'id_card', 'tax_cert', 'insurance', 'other'],
        },
        url: { type: String },
        publicId: { type: String },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],

    // ─── Verification Status ──────────────────────────────────────────────────
    status: {
      type: String,
      enum: ['pending', 'under_review', 'approved', 'rejected', 'suspended'],
      default: 'pending',
    },
    adminNote: { type: String },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
    submittedAt: { type: Date, default: Date.now },

    // ─── Commission ───────────────────────────────────────────────────────────
    commissionRate: { type: Number, default: 10, min: 0, max: 50 }, // platform commission %
  },
  { timestamps: true }
);

ProviderVerificationSchema.index({ user: 1 });
ProviderVerificationSchema.index({ status: 1 });

module.exports = mongoose.model('ProviderVerification', ProviderVerificationSchema);
