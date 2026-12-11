import mongoose from 'mongoose';

const expenseSchema = new mongoose.Schema({
  tripId: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip', index: true },
  paidBy: { memberId: String, name: String },
  title: { type: String, required: true },
  category: String,
  amount: { type: Number, required: true },
  currency: { type: String, default: 'INR' },
  splitType: { type: String, enum: ['EQUAL', 'EXACT', 'PERCENTAGE', 'ITEMIZED'], default: 'EQUAL' },
  paidViaPool: { type: Boolean, default: false },
  upiTxnRef: String, // Linked automatically when paid via TripSplit UPI Booking
  receiptUrl: String,

  // Calculated individual shares
  splits: [{
    memberId: String,
    name: String,
    amountOwed: Number,
    isSettled: { type: Boolean, default: false }
  }],

  // Restaurant Bill Tap-to-Claim items
  billItems: [{
    name: String,
    price: Number,
    claimedBy: [String] // Supports sharing a single dish between 2+ people
  }]
}, { timestamps: true });

export default mongoose.model('Expense', expenseSchema);