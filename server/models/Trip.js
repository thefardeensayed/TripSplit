import mongoose from 'mongoose';

const memberSchema = new mongoose.Schema({
  name: { type: String, required: true },
  userId: { type: String, trim: true },
  email: { type: String, lowercase: true, trim: true },
  role: { type: String, enum: ['ORGANIZER', 'CO_PLANNER', 'MEMBER'], default: 'MEMBER' }
}, { _id: false });

const expenseSchema = new mongoose.Schema({
  id: String,
  title: String,
  amount: Number,
  category: String,
  paidBy: String,
  paidViaPool: { type: Boolean, default: false },
  upiTxnRef: String,
  splits: [{ name: String, amountOwed: Number, _id: false }]
}, { _id: false });

const itinerarySchema = new mongoose.Schema({
  id: String,
  title: String,
  dayNumber: { type: Number, default: 1 },
  lat: Number,
  lng: Number,
  votes: { type: Number, default: 0 },
  vetoes: { type: Number, default: 0 }
}, { _id: false });

const messageSchema = new mongoose.Schema({
  id: String,
  sender: String,
  text: String,
  isSystem: { type: Boolean, default: false }
}, { _id: false });

const vaultDocSchema = new mongoose.Schema({
  id: String,
  title: String,
  isPrivate: { type: Boolean, default: false }
}, { _id: false });

const tripSchema = new mongoose.Schema(
  {
    id: { type: String, index: true },
    createdBy: { type: String, trim: true },
    ownerEmail: { type: String, lowercase: true, trim: true },
    mode: { type: String, enum: ['PERSONAL', 'GROUP'], default: 'GROUP' },
    title: { type: String, required: true },
    destination: { type: String, required: true },
    startDate: String,
    endDate: String,
    inviteCode: { type: String, uppercase: true, trim: true, index: true },
    totalBudget: { type: Number, default: 0 },
    kittyBalance: { type: Number, default: 0 },
    isCompleted: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
    completedBy: { type: String, default: null },
    members: [memberSchema],
    expenses: [expenseSchema],
    itinerary: [itinerarySchema],
    messages: [messageSchema],
    vaultDocs: [vaultDocSchema],
    checklists: [{ id: String, label: String, _id: false }],
    memories: [mongoose.Schema.Types.Mixed],
    splitRules: [mongoose.Schema.Types.Mixed]
  },
  { timestamps: true, strict: false }
);

export default mongoose.model('Trip', tripSchema);