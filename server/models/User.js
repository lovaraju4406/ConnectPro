// PATH: server/models/User.js — REPLACE entire file
// Key fixes:
//  1. name is no longer required (prevents crash when displayName is null)
//  2. Added all new fields: location, githubUrl, portfolioUrl, twitterUrl,
//     skills, techStack, experience, education, followers, following,
//     profileViews, isOpenToWork

const mongoose = require("mongoose");

const experienceSchema = new mongoose.Schema({
  title:       { type: String, trim: true, default: "" },
  company:     { type: String, trim: true, default: "" },
  location:    { type: String, trim: true, default: "" },
  locationType:{ type: String, enum: ["onsite","remote","hybrid"], default: "onsite" },
  startDate:   { type: Date },
  endDate:     { type: Date },
  isCurrent:   { type: Boolean, default: false },
  description: { type: String, trim: true, default: "" },
  skills:      [{ type: String, trim: true }],
}, { _id: true });

const educationSchema = new mongoose.Schema({
  school:     { type: String, trim: true, default: "" },
  degree:     { type: String, trim: true, default: "" },
  field:      { type: String, trim: true, default: "" },
  startYear:  { type: Number },
  endYear:    { type: Number },
  grade:      { type: String, trim: true, default: "" },
  description:{ type: String, trim: true, default: "" },
}, { _id: true });

const userSchema = new mongoose.Schema(
  {
    // ── Identity ───────────────────────────────────────────────────────────
    firebaseUid: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    // ── Basic profile ──────────────────────────────────────────────────────
    name: {
      type: String,
      trim: true,
      default: "",          // ← was required:true — this caused crashes
    },
    headline: {
      type: String,
      trim: true,
      default: "",
      maxlength: 220,
    },
    bio: {
      type: String,
      trim: true,
      default: "",
      maxlength: 2000,
    },
    profilePicture: {
      type: String,
      default: "",
    },
    location: {
      type: String,
      trim: true,
      default: "",
    },

    // ── Skills & tech ──────────────────────────────────────────────────────
    skills: {
      type: [String],
      default: [],
    },
    techStack: {
      type: [String],
      default: [],
    },

    // ── Social links ───────────────────────────────────────────────────────
    githubUrl:    { type: String, default: "" },
    portfolioUrl: { type: String, default: "" },
    twitterUrl:   { type: String, default: "" },
    linkedinUrl:  { type: String, default: "" },

    // ── Career history ─────────────────────────────────────────────────────
    experience: { type: [experienceSchema], default: [] },
    education:  { type: [educationSchema],  default: [] },

    // ── Network ────────────────────────────────────────────────────────────
    followers: { type: [String], default: [] },  // array of firebaseUids
    following: { type: [String], default: [] },

    // ── Analytics ──────────────────────────────────────────────────────────
    profileViews: { type: Number, default: 0 },

    // ── Status ─────────────────────────────────────────────────────────────
    isProfileComplete: { type: Boolean, default: false },
    isOpenToWork:      { type: Boolean, default: false },
  },
  {
    timestamps: true,
    toJSON:  { virtuals: true },
    toObject:{ virtuals: true },
  }
);

// Virtuals
userSchema.virtual("followerCount").get(function () { return this.followers.length; });
userSchema.virtual("followingCount").get(function () { return this.following.length; });

// Text search index
userSchema.index({ name:"text", headline:"text", bio:"text", skills:"text" });
userSchema.index({ skills: 1 });
userSchema.index({ createdAt: -1 });

module.exports = mongoose.model("User", userSchema);