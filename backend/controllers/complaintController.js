import Complaint from '../models/Complaint.js';
import { getIO } from '../config/socket.js';

/**
 * @desc    Submit a new customer complaint & notify admin instantly
 * @route   POST /api/complaints
 */
export const fileComplaint = async (req, res) => {
  try {
    // Passing req.body directly automatically captures customerName, phoneNumber, area, etc.
    const newComplaint = new Complaint(req.body);

    // Save the complaint record to MongoDB Atlas
    await newComplaint.save();

    // Grab the live socket instance and blast it to the admin dashboard instantly
    const io = getIO();
    io.emit('new_complaint_received', newComplaint);

    // Respond to the client making the request
    res.status(201).json({ success: true, data: newComplaint });
  } catch (error) {
    console.error("❌ Error in fileComplaint controller:", error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Fetch all complaints so the admin page isn't blank on load
 * @route   GET /api/complaints
 */
export const getAllComplaints = async (req, res) => {
  try {
    // Fetch all records sorted by the newest submission first
    const complaints = await Complaint.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: complaints });
  } catch (error) {
    console.error("❌ Error in getAllComplaints controller:", error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Admin allocates an engineer and updates call status (Fallback HTTP Route)
 * @route   PUT /api/complaints/:id
 */
export const updateComplaintStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { allottedEngineer, callStatus } = req.body;

    // Find the complaint and update it with new admin inputs
    const updatedComplaint = await Complaint.findByIdAndUpdate(
      id,
      { allottedEngineer, callStatus },
      { new: true, runValidators: true }
    );

    if (!updatedComplaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

    // Notify all active dashboard instances that an update occurred
    const io = getIO();
    io.emit('complaint_updated', updatedComplaint);

    res.status(200).json({ success: true, data: updatedComplaint });
  } catch (error) {
    console.error("❌ Error in updateComplaintStatus controller:", error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};