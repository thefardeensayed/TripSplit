import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    passwordSalt: { type: String, required: true },
    homeCity: { type: String, default: 'Bengaluru', trim: true },
    upiHandle: { type: String, default: '', trim: true },
    travelStyle: { type: String, default: 'Sunlit Explorer', trim: true }
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);