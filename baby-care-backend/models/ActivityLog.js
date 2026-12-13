// // const mongoose = require('mongoose');

// // const activityLogSchema = new mongoose.Schema({
// //   babyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Baby', required: true },
// //   type: { 
// //     type: String, 
// //     enum: ['TEMP', 'FEED', 'SLEEP', 'DIAPER', 'VACCINE'], 
// //     required: true 
// //   },
// //   // Specific data fields
// //   temperature: { type: Number }, // e.g., 98.6 or 101.2
// //   foodItem: { type: String },    // e.g., "Milk 120ml", "Dal Khichdi"
// //   sleepDurationMins: { type: Number }, // e.g., 90 mins
// //   diaperStatus: { type: String }, // e.g., "Wet", "Dirty"
// //   vaccineName: { type: String },  // e.g., "Polio Booster"
// //   notes: { type: String },
// //   loggedBy: { type: String, default: 'Mom' } // Mom, Dad, or Nanny
// // }, { timestamps: true });

// // module.exports = mongoose.model('ActivityLog', activityLogSchema);

// // const mongoose = require('mongoose');

// // const logSchema = new mongoose.Schema({
// //   babyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Baby', required: true },
// //   type: { type: String, required: true },
// //   temperature: Number,
// //   foodItem: String,
// //   diaperStatus: String,
// //   medicineName: String,
// //   notes: String,
// //   loggedBy: { type: String, default: 'Parent' }
// // }, { timestamps: true });

// // module.exports = mongoose.model('Log', logSchema);

// // mkdir -p models

// // cat << 'EOF' > models/Baby.js
// const mongoose = require('mongoose');

// const babySchema = new mongoose.Schema({
//   name: { type: String, required: true },
//   dob: { type: String, required: true },
//   parentEmail: { type: String, required: true },
//   currentTemp: { type: Number, default: 98.6 },
//   isFever: { type: Boolean, default: false },
//   isLowTemp: { type: Boolean, default: false },
//   isSleeping: { type: Boolean, default: false },
//   autoSensorMode: { type: Boolean, default: true },
//   autoPilotDemo: { type: Boolean, default: false },
//   weightKg: { type: Number, default: 4.5 },
//   heightCm: { type: Number, default: 54 },
//   growthHistory: { type: Array, default: [] },
//   vaccines: { type: Array, default: [] },
//   milestones: { type: Array, default: [] },
//   teeth: { type: Array, default: [] }
// }, { timestamps: true });

// module.exports = mongoose.model('Baby', babySchema);
// // EOF

// // cat << 'EOF' > models/Log.js
// const mongoose = require('mongoose');

// const logSchema = new mongoose.Schema({
//   babyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Baby', required: true },
//   type: { type: String, required: true },
//   temperature: Number,
//   foodItem: String,
//   diaperStatus: String,
//   medicineName: String,
//   notes: String,
//   loggedBy: { type: String, default: 'Parent' }
// }, { timestamps: true });

// module.exports = mongoose.model('Log', logSchema);
// EOF

cd /Users/macbookairm1gold/baby-care-backend && cat << 'EOF' > server.js
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// ==========================================
// 1. MONGODB CONNECTION
// ==========================================
const mongoURI = process.env.MONGO_URI;

if (!mongoURI) {
  console.error('❌ ERROR: .env file ma MONGO_URI missing che!');
} else {
  mongoose.connect(mongoURI)
    .then(() => console.log('✅ MongoDB Connected! (Single-Document Embedded Mode Active)'))
    .catch((err) => console.error('❌ MongoDB Connection Error:', err.message));
}

// ==========================================
// 2. SINGLE UNIFIED BABY SCHEMA (All Logs Inside One Baby Document)
// ==========================================
const activityItemSchema = new mongoose.Schema({
  type: { type: String, required: true },
  temperature: Number,
  foodItem: String,
  diaperStatus: String,
  medicineName: String,
  notes: String,
  loggedBy: { type: String, default: 'Parent' },
  createdAt: { type: Date, default: Date.now }
});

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
  teeth: { type: Array, default: [] },
  // Badha logs aa ek j baby document ni andar save thase!
  activityLogs: { type: [activityItemSchema], default: [] }
}, { timestamps: true });

const Baby = mongoose.models.Baby || mongoose.model('Baby', babySchema);

// ==========================================
// 3. TEMPERATURE & AUTO-PILOT ENGINES
// ==========================================
let autoAlerts = [];
const THIRTY_MINS_MS = 30 * 60 * 1000;
const LOW_TEMP_THRESHOLD = 96.8;
const HIGH_TEMP_THRESHOLD = 100.4;

async function recordTempReading(baby, mode = 'normal') {
  let newTemp;
  if (mode === 'fever') {
    newTemp = +(100.6 + Math.random() * 1.2).toFixed(1);
  } else if (mode === 'low') {
    newTemp = +(95.2 + Math.random() * 1.3).toFixed(1);
  } else {
    newTemp = +(97.8 + Math.random() * 1.5).toFixed(1);
  }

  baby.currentTemp = newTemp;
  baby.isFever = newTemp >= HIGH_TEMP_THRESHOLD;
  baby.isLowTemp = newTemp <= LOW_TEMP_THRESHOLD;

  let statusNote = 'Normal Range';
  if (baby.isFever) statusNote = 'High Fever Spike';
  if (baby.isLowTemp) statusNote = 'Low Temp Drop';

  baby.activityLogs.unshift({
    type: 'TEMP',
    temperature: newTemp,
    notes: statusNote,
    loggedBy: 'Virtual Band',
    createdAt: new Date()
  });

  if (baby.activityLogs.length > 150) baby.activityLogs.pop();
  await baby.save();

  if (baby.isFever) {
    autoAlerts.push({
      id: Date.now().toString() + '_fever',
      babyId: baby._id.toString(),
      title: `🔥 HIGH TEMPERATURE ALERT (${newTemp}°F)`,
      message: `${baby.name} nu temperature normal (99.5°F) thi vadhare che! Care guide follow karo.`,
      severity: 'danger'
    });
  } else if (baby.isLowTemp) {
    autoAlerts.push({
      id: Date.now().toString() + '_lowtemp',
      babyId: baby._id.toString(),
      title: `❄️ LOW TEMPERATURE ALERT (${newTemp}°F)`,
      message: `${baby.name} nu temperature normal (97.5°F) thi ochu thai gayu che! Warm kapda paheravo.`,
      severity: 'danger'
    });
  }
}

// 30-Min Wearable Sync
setInterval(async () => {
  try {
    if (mongoose.connection.readyState !== 1) return;
    const activeBabies = await Baby.find({ autoSensorMode: true });
    for (const baby of activeBabies) {
      await recordTempReading(baby, 'normal');
    }
  } catch (e) {}
}, THIRTY_MINS_MS);

// Virtual Smart Band Auto-Pilot (20s interval when enabled)
setInterval(async () => {
  try {
    if (mongoose.connection.readyState !== 1) return;
    const demoBabies = await Baby.find({ autoPilotDemo: true });
    for (const baby of demoBabies) {
      const actions = ['TEMP', 'FEED', 'SLEEP', 'DIAPER'];
      const pick = actions[Math.floor(Math.random() * actions.length)];

      if (pick === 'TEMP') {
        await recordTempReading(baby, 'normal');
      } else if (pick === 'FEED') {
        const foods = ['Milk 120ml (Auto)', 'Water 40ml (Auto)', 'Dal Khichdi (Auto)'];
        const foodItem = foods[Math.floor(Math.random() * foods.length)];
        baby.activityLogs.unshift({ type: 'FEED', foodItem, loggedBy: 'Auto-Pilot', createdAt: new Date() });
        await baby.save();
      } else if (pick === 'SLEEP') {
        baby.isSleeping = !baby.isSleeping;
        baby.activityLogs.unshift({
          type: 'SLEEP',
          notes: baby.isSleeping ? 'Auto-Detected: Fell Asleep 😴' : 'Auto-Detected: Woke Up 👀',
          loggedBy: 'Auto-Pilot',
          createdAt: new Date()
        });
        await baby.save();
      } else if (pick === 'DIAPER') {
        baby.activityLogs.unshift({ type: 'DIAPER', diaperStatus: 'Auto-Logged Change ✨', loggedBy: 'Auto-Pilot', createdAt: new Date() });
        await baby.save();
      }
    }
  } catch (e) {}
}, 20000);

// ==========================================
// 4. API ROUTES
// ==========================================
app.get('/', (req, res) => {
  res.json({ status: 'LittleSteps Single-Document Backend Running', dbConnected: mongoose.connection.readyState === 1 });
});

// Create Baby Profile (Everything stored inside ONE document)
app.post('/api/baby/create', async (req, res) => {
  try {
    const newBaby = await Baby.create({
      name: req.body.name,
      dob: req.body.dob,
      parentEmail: req.body.parentEmail,
      growthHistory: [
        { month: 'Birth', weight: 3.2, height: 50 },
        { month: 'Current', weight: 4.5, height: 54 }
      ],
      vaccines: [
        { id: 'v1', name: 'BCG & OPV-0 (At Birth)', done: true },
        { id: 'v2', name: 'Hepatitis B (Birth Dose)', done: true },
        { id: 'v3', name: 'DTP + IPV + Hib (6 Weeks)', done: false },
        { id: 'v4', name: 'Rotavirus + PCV (10 Weeks)', done: false },
        { id: 'v5', name: 'MMR-1 (9 Months)', done: false }
      ],
      milestones: [
        { id: 'm1', title: 'First Social Smile 😊', achieved: true, date: req.body.dob },
        { id: 'm2', title: 'Holds Head Steady', achieved: false, date: '' },
        { id: 'm3', title: 'Rolls Over Both Ways', achieved: false, date: '' },
        { id: 'm4', title: 'Sits Without Support', achieved: false, date: '' },
        { id: 'm5', title: 'First Word ("Mama/Dada") 🗣️', achieved: false, date: '' },
        { id: 'm6', title: 'First Independent Steps 👣', achieved: false, date: '' }
      ],
      teeth: [
        { id: 't1', name: 'Lower Central Incisor (L)', age: '6-10m', erupted: false },
        { id: 't2', name: 'Lower Central Incisor (R)', age: '6-10m', erupted: false },
        { id: 't3', name: 'Upper Central Incisor (L)', age: '8-12m', erupted: false },
        { id: 't4', name: 'Upper Central Incisor (R)', age: '8-12m', erupted: false },
        { id: 't5', name: 'Upper Lateral Incisor (L)', age: '9-13m', erupted: false },
        { id: 't6', name: 'Upper Lateral Incisor (R)', age: '9-13m', erupted: false },
        { id: 't7', name: 'Lower Lateral Incisor (L)', age: '10-16m', erupted: false },
        { id: 't8', name: 'Lower Lateral Incisor (R)', age: '10-16m', erupted: false }
      ],
      activityLogs: [
        {
          type: 'TEMP',
          temperature: 98.6,
          notes: 'Normal Range',
          loggedBy: 'Virtual Band',
          createdAt: new Date()
        }
      ]
    });

    res.status(201).json({ success: true, baby: newBaby });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Get Unified Baby Document
app.get('/api/baby/:id', async (req, res) => {
  try {
    const baby = await Baby.findById(req.params.id);
    if (!baby) return res.status(404).json({ success: false, error: 'Baby not found' });

    const unreadAlerts = autoAlerts.filter(a => a.babyId === req.params.id);
    autoAlerts = autoAlerts.filter(a => a.babyId !== req.params.id);

    res.json({
      success: true,
      baby,
      recentLogs: baby.activityLogs || [],
      autoAlerts: unreadAlerts
    });
  } catch (err) {
    res.status(404).json({ success: false, error: 'Invalid Baby ID' });
  }
});

// Toggle Auto-Pilot
app.put('/api/baby/:id/autopilot-toggle', async (req, res) => {
  try {
    const baby = await Baby.findById(req.params.id);
    if (!baby) return res.status(404).json({ success: false });
    baby.autoPilotDemo = !baby.autoPilotDemo;
    await baby.save();
    res.json({ success: true, baby });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Sync Temp
app.post('/api/baby/:id/sync-temp', async (req, res) => {
  try {
    const baby = await Baby.findById(req.params.id);
    if (!baby) return res.status(404).json({ success: false });
    await recordTempReading(baby, req.body.mode || 'normal');
    res.json({ success: true, baby });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Log Activity Inside the Same Baby Document
app.post('/api/baby/:id/log', async (req, res) => {
  try {
    const baby = await Baby.findById(req.params.id);
    if (!baby) return res.status(404).json({ success: false });

    const { type, foodItem, diaperStatus, medicineName, notes, loggedBy } = req.body;
    if (type === 'SLEEP') {
      baby.isSleeping = !baby.isSleeping;
    }

    const newLog = {
      type,
      foodItem,
      diaperStatus,
      medicineName,
      notes,
      loggedBy,
      createdAt: new Date()
    };

    baby.activityLogs.unshift(newLog);
    if (baby.activityLogs.length > 150) baby.activityLogs.pop();
    await baby.save();

    res.status(201).json({ success: true, log: newLog, baby });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Update Growth
app.put('/api/baby/:id/growth', async (req, res) => {
  try {
    const baby = await Baby.findById(req.params.id);
    if (!baby) return res.status(404).json({ success: false });

    const { weightKg, heightCm } = req.body;
    if (weightKg) baby.weightKg = parseFloat(weightKg);
    if (heightCm) baby.heightCm = parseFloat(heightCm);

    const label = new Date().toLocaleDateString([], { month: 'short', day: 'numeric' });
    baby.growthHistory.push({ month: label, weight: baby.weightKg, height: baby.heightCm });
    if (baby.growthHistory.length > 6) baby.growthHistory.shift();

    baby.activityLogs.unshift({
      type: 'GROWTH',
      notes: `Weight: ${baby.weightKg} kg, Height: ${baby.heightCm} cm`,
      loggedBy: 'Parent',
      createdAt: new Date()
    });
    await baby.save();

    res.json({ success: true, baby });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Toggle Tooth
app.put('/api/baby/:id/tooth/:toothId', async (req, res) => {
  try {
    const baby = await Baby.findById(req.params.id);
    if (!baby) return res.status(404).json({ success: false });

    baby.teeth = baby.teeth.map(t => t.id === req.params.toothId ? { ...t, erupted: !t.erupted } : t);
    await baby.save();
    res.json({ success: true, baby });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Toggle Milestone
app.put('/api/baby/:id/milestone/:milestoneId', async (req, res) => {
  try {
    const baby = await Baby.findById(req.params.id);
    if (!baby) return res.status(404).json({ success: false });

    baby.milestones = baby.milestones.map(m => {
      if (m.id === req.params.milestoneId) {
        const achieved = !m.achieved;
        return { ...m, achieved, date: achieved ? new Date().toISOString().split('T')[0] : '' };
      }
      return m;
    });
    await baby.save();
    res.json({ success: true, baby });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Toggle Vaccine
app.put('/api/baby/:id/vaccine/:vaccineId', async (req, res) => {
  try {
    const baby = await Baby.findById(req.params.id);
    if (!baby) return res.status(404).json({ success: false });

    baby.vaccines = baby.vaccines.map(v => v.id === req.params.vaccineId ? { ...v, done: !v.done } : v);
    await baby.save();
    res.json({ success: true, baby });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
EOF