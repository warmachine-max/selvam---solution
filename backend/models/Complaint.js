import mongoose from 'mongoose';

const complaintSchema = new mongoose.Schema({
  customerName: { type: String, required: true },
  phoneNumber: { type: String, required: true }, // Added field
  area: { type: String, required: true },
  productType: { type: String, required: true },
  productModel: { type: String, required: true },
  problem: { type: String, required: true },
  date: { type: String, required: true },
  time: { type: String, required: true },
  allottedEngineer: { type: String, default: "Not Assigned" },
  callStatus: { type: String, enum: ['Pending', 'Assigned', 'Resolved'], default: 'Pending' }
}, { timestamps: true });

const Complaint = mongoose.model('Complaint', complaintSchema);
export default Complaint;