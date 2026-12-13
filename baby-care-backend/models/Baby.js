// const mongoose = require('mongoose');

// const babySchema = new mongoose.Schema({
//   name: { type: String, required: true },
//   dob: { type: Date, required: true },
//   bloodGroup: { type: String, default: 'Unknown' },
//   parentEmail: { type: String, required: true },
//   caregivers: [{ type: String }], // Nanny, Dad, Dada-Dadi na emails
  
//   // Live Status (Dashboard par direct batavva mate)
//   currentTemp: { type: Number, default: 98.6 }, // Fahrenheit ma
//   isFever: { type: Boolean, default: false },
//   isSleeping: { type: Boolean, default: false },
  
//   // Live GPS & Safe Zone (Geo-fencing)
//   location: {
//     lat: { type: Number, default: 23.0225 },
//     lng: { type: Number, default: 72.5714 },
//     updatedAt: { type: Date, default: Date.now }
//   },
//   safeZone: {
//     lat: { type: Number, default: 23.0225 },
//     lng: { type: Number, default: 72.5714 },
//     radiusMeters: { type: Number, default: 100 } // 100 meter ni safe boundary
//   }
// }, { timestamps: true });

// module.exports = mongoose.model('Baby', babySchema);
const mongoose = require('mongoose');

const babySchema = new mongoose.Schema({
  name: { type: String, required: true },
  dob: { type: String, required: true },
  parentEmail: { type: String, required: true },
  currentTemp: { type: Number, default: 98.6 },
  isFever: { type: Boolean, default: false },
  isLowTemp: { type: Boolean, default: false },
  isSleeping: { type: Boolean, default: false },
  autoSensorMode: { type: Boolean, default: true },
  autoPilotDemo: { type: Boolean, default: false },
  weightKg: { type: Number, default: 4.5 },
  heightCm: { type: Number, default: 54 },
  growthHistory: { type: Array, default: [] },
  vaccines: { type: Array, default: [] },
  milestones: { type: Array, default: [] },
  teeth: { type: Array, default: [] }
}, { timestamps: true });

module.exports = mongoose.model('Baby', babySchema);