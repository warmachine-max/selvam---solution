import express from 'express';
import { 
  fileComplaint, 
  getAllComplaints, 
  updateComplaintStatus 
} from '../controllers/complaintController.js';

const router = express.Router();

// 1. Route to handle fetching all complaints and creating a new one
// Path: /api/complaints
router.route('/')
  .get(getAllComplaints)   // Admin dashboard hits this on page load
  .post(fileComplaint);    // Customer hits this to submit a query

// 2. Route to handle updating a specific complaint (Allotting engineer / Changing status)
// Path: /api/complaints/:id
router.route('/:id')
  .put(updateComplaintStatus); // Admin hits this to update allocation/status

export default router;