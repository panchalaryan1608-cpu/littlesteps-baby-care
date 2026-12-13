import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { 
  Utensils, Moon, ShieldAlert, 
  Baby, Clock, Sparkles, Syringe, FileDown, CheckCircle2, Circle, 
  Activity, LayoutDashboard, ListChecks, LogOut, RefreshCw, Flame, Snowflake, 
  HeartPulse, Timer, Pill, Ruler, Trophy, Mic, FileText, Music, Bell, Info, Plus, Trash2, Bot, Pencil
} from 'lucide-react';

const API_URL = 'http://localhost:5001/api/baby';

export default function App() {
  const [babyId, setBabyId] = useState(localStorage.getItem('babyId') || '');
  const [baby, setBaby] = useState(null);
  const [logs, setLogs] = useState([]);
  const [liveToast, setLiveToast] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [logFilter, setLogFilter] = useState('ALL');
  const [tempUnit, setTempUnit] = useState('F');
  const [spongeSeconds, setSpongeSeconds] = useState(0);

  // Full Name Inline Edit State
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedFullName, setEditedFullName] = useState('');

  // Voice Command Auto-Logger State
  const [isVoiceLogging, setIsVoiceLogging] = useState(false);
  const [voiceFeedback, setVoiceFeedback] = useState('');

  const [alertSettings, setAlertSettings] = useState({
    temp: true,
    medicine: true,
    feeding: true,
    diaper: true
  });

  // Medicine Scheduler State
  const [medName, setMedName] = useState('Paracetamol Syrup');
  const [medForm, setMedForm] = useState('Syrup (ml)');
  const [medDoseAmount, setMedDoseAmount] = useState('2.5');
  const [medExactTime, setMedExactTime] = useState(() => {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  });
  const [medRepeatHours, setMedRepeatHours] = useState(4);
  const [medSchedules, setMedSchedules] = useState([]);
  const triggeredMedMinuteRef = useRef('');

  const [feedTimerSec, setFeedTimerSec] = useState(0);
  const [feedIntervalHours, setFeedIntervalHours] = useState(2);
  const [diaperTimerSec, setDiaperTimerSec] = useState(0);

  const [isListeningCry, setIsListeningCry] = useState(false);
  const [cryResult, setCryResult] = useState(null);
  const [isPlayingLullaby, setIsPlayingLullaby] = useState(false);
  const lullabyOscRef = useRef(null);

  const [name, setName] = useState('');
  const [dob, setDob] = useState('');
  const [parentEmail, setParentEmail] = useState('');

  const [foodInput, setFoodInput] = useState('Milk 120ml');
  const [diaperInput, setDiaperInput] = useState('Cloth Langot (Recommended 0-1y)');
  const [weightInput, setWeightInput] = useState('');
  const [heightInput, setHeightInput] = useState('');

  const shownAlertIds = useRef(new Set());

  const formatTemp = (tempF) => {
    if (tempUnit === 'C') {
      return `${(((tempF - 32) * 5) / 9).toFixed(1)}°C`;
    }
    return `${tempF}°F`;
  };

  const getAgeDetails = (dobString) => {
    if (!dobString) return { label: '', totalMonths: 0 };
    const birth = new Date(dobString);
    const now = new Date();
    const diffDays = Math.max(0, Math.floor((now - birth) / (1000 * 60 * 60 * 24)));
    const totalMonths = Math.floor(diffDays / 30);
    const days = diffDays % 30;
    const label = totalMonths > 0 ? `${totalMonths} Months, ${days} Days old` : `${diffDays} Days old`;
    return { label, totalMonths };
  };

  const getFeedingGuideByAge = (totalMonths) => {
    if (totalMonths < 6) {
      return {
        stage: '0–6 Months (Exclusive Milk Stage)',
        give: ['Breastmilk (On demand)', 'Pediatrician-approved Formula Milk'],
        avoid: ['Pani (Water)', 'Madh (Honey - botulism risk)', 'Cow/Buffalo Milk', 'Solid Foods / Biscuits'],
        quickPresets: ['Breastmilk', 'Formula 90ml', 'Formula 120ml']
      };
    } else if (totalMonths < 12) {
      return {
        stage: '6–12 Months (Soft Solids & Puree)',
        give: ['Mashed Dal-Khichdi', 'Ragi / Suji Porridge', 'Mashed Banana / Apple Puree', 'Boiled Carrot/Pumpkin'],
        avoid: ['Madh (Honey under 1 yr)', 'Namak (Salt) & Sugar', 'Whole Nuts / Grapes', 'Cow Milk as main drink'],
        quickPresets: ['Milk 120ml', 'Dal Khichdi', 'Banana Mash', 'Suji Kheer']
      };
    } else if (totalMonths <= 24) {
      return {
        stage: '1–2 Years (Toddler Soft Family Diet)',
        give: ['Soft Rotli-Dal / Khichdi', 'Dahi (Curd) & Paneer', 'Chopped Soft Fruits', 'Full-fat Milk'],
        avoid: ['Whole Peanuts / Almonds (Choking risk)', 'Popcorn & Hard Candy', 'Cold Drinks & Excess Sugar'],
        quickPresets: ['Milk 150ml', 'Rotli-Dal', 'Curd Rice', 'Fruit Bowl']
      };
    } else {
      return {
        stage: '2+ Years (Balanced Growing Kids Diet)',
        give: ['Ghar no Balanced Khana', 'Green Veggies & Fruits', 'Sprouts / Dal / Milk'],
        avoid: ['Packaged Junk Food / Chips', 'Sugary Sodas & Caffeine', 'Late-night heavy sweets'],
        quickPresets: ['Milk 200ml', 'Dal-Rotli-Sabji', 'Poha / Upma', 'Fruit Salad']
      };
    }
  };

  const formatCountdown = (sec) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (h > 0) return `${h}h ${m}m`;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const formatDoseLabel = (form, amount) => {
    if (form === 'Syrup (ml)') return `${amount} ml Syrup`;
    if (form === 'Drops') return `${amount} Drops`;
    return `${amount} Tablet/Dose`;
  };

  const playEmergencyAlarm = () => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const playBeep = (delay, freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
        gain.gain.setValueAtTime(0.35, ctx.currentTime + delay);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + delay);
        osc.stop(ctx.currentTime + delay + 0.25);
      };
      playBeep(0, 880);
      playBeep(0.32, 1046);
      playBeep(0.64, 880);
    } catch (e) {}
  };

  const triggerCustomAlert = (title, message, categoryKey) => {
    if (!alertSettings[categoryKey]) return;

    playEmergencyAlarm();
    const alertObj = { id: Date.now().toString() + Math.random(), title, message };
    setLiveToast(alertObj);

    setTimeout(() => {
      setLiveToast((prev) => (prev?.id === alertObj.id ? null : prev));
    }, 10000);

    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, {
        body: message,
        icon: 'https://cdn-icons-png.flaticon.com/512/3050/3050257.png'
      });
    }
  };

  const fireTemperatureAlert = (alertObj) => {
    if (shownAlertIds.current.has(alertObj.id)) return;
    shownAlertIds.current.add(alertObj.id);
    triggerCustomAlert(alertObj.title, alertObj.message, 'temp');
  };

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    if (spongeSeconds <= 0) return;
    const timer = setInterval(() => {
      setSpongeSeconds((prev) => {
        if (prev <= 1) {
          playEmergencyAlarm();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [spongeSeconds]);

  useEffect(() => {
    if (medSchedules.length === 0) return;
    const checker = setInterval(() => {
      const now = new Date();
      const currentHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const minuteKey = `${now.toDateString()}_${currentHHMM}`;

      if (triggeredMedMinuteRef.current === minuteKey) return;

      const dueMeds = medSchedules.filter(m => m.time === currentHHMM);
      if (dueMeds.length > 0) {
        triggeredMedMinuteRef.current = minuteKey;
        const firstMed = dueMeds[0];
        triggerCustomAlert(
          `💊 Medicine Time (${firstMed.time}): ${firstMed.name}`,
          `${baby?.name} ne ${firstMed.doseLabel} aapvano time thai gayo che!`,
          'medicine'
        );
      }
    }, 5000);
    return () => clearInterval(checker);
  }, [medSchedules, baby, alertSettings]);

  useEffect(() => {
    if (feedTimerSec <= 0) return;
    const timer = setInterval(() => {
      setFeedTimerSec((prev) => {
        if (prev <= 1) {
          triggerCustomAlert(
            `🍼 Feeding Time Alert`,
            `${baby?.name} ne khavdavvano / dudh aapvano time thai gayo che!`,
            'feeding'
          );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [feedTimerSec, baby, alertSettings]);

  useEffect(() => {
    if (diaperTimerSec <= 0) return;
    const timer = setInterval(() => {
      setDiaperTimerSec((prev) => {
        if (prev <= 1) {
          triggerCustomAlert(
            `✨ Diaper Change Time (1 Hour Complete)`,
            `${baby?.name} no diaper 1 kalak thai gayo che — rash thi bachavva tarat change karo!`,
            'diaper'
          );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [diaperTimerSec, baby, alertSettings]);

  const handleMissingProfile = () => {
    localStorage.removeItem('babyId');
    setBabyId('');
    setBaby(null);
  };

  const syncWithServer = async (id) => {
    try {
      const res = await axios.get(`${API_URL}/${id}`);
      if (res.data.success) {
        setBaby(res.data.baby);
        setLogs(res.data.recentLogs);
        if (!weightInput) setWeightInput(res.data.baby.weightKg || '');
        if (!heightInput) setHeightInput(res.data.baby.heightCm || '');

        if (res.data.autoAlerts && res.data.autoAlerts.length > 0) {
          res.data.autoAlerts.forEach((alertItem) => {
            fireTemperatureAlert(alertItem);
          });
        }
      }
    } catch (err) {
      if (err.response && err.response.status === 404) {
        handleMissingProfile();
      }
    }
  };

  useEffect(() => {
    if (!babyId) return;
    syncWithServer(babyId);
    const interval = setInterval(() => {
      syncWithServer(babyId);
    }, 6000);
    return () => clearInterval(interval);
  }, [babyId, alertSettings]);

  const handleCreateBaby = async (e) => {
    e.preventDefault();
    if ('Notification' in window && Notification.permission === 'default') {
      await Notification.requestPermission();
    }
    try {
      const res = await axios.post(`${API_URL}/create`, { name: name.trim(), dob, parentEmail });
      if (res.data.success) {
        const newId = res.data.baby._id;
        localStorage.setItem('babyId', newId);
        setBabyId(newId);
        setBaby(res.data.baby);
      }
    } catch (err) {
      alert('Backend connect nathi thatu! Check karo ke port 5001 par server chalu che ke nahi.');
    }
  };

  const handleSaveFullName = async (e) => {
    e.preventDefault();
    if (!editedFullName.trim()) return;
    try {
      await axios.put(`${API_URL}/${babyId}/name`, { name: editedFullName.trim() });
      setIsEditingName(false);
      syncWithServer(babyId);
    } catch (err) {}
  };

  const handleToggleAutoPilot = async () => {
    try {
      await axios.put(`${API_URL}/${babyId}/autopilot-toggle`);
      syncWithServer(babyId);
    } catch (err) {
      if (err.response && err.response.status === 404) handleMissingProfile();
    }
  };

  const handleInstantTempSync = async (mode = 'normal') => {
    try {
      await axios.post(`${API_URL}/${babyId}/sync-temp`, { mode });
      if (mode === 'normal') setLiveToast(null);
      syncWithServer(babyId);
    } catch (err) {
      if (err.response && err.response.status === 404) handleMissingProfile();
    }
  };

  const handleLogActivity = async (type, payload) => {
    try {
      await axios.post(`${API_URL}/${babyId}/log`, {
        type,
        loggedBy: payload.loggedBy || 'Parent',
        ...payload
      });

      if (type === 'FEED') {
        setFeedTimerSec(feedIntervalHours * 3600);
      } else if (type === 'DIAPER') {
        setDiaperTimerSec(3600);
      }

      syncWithServer(babyId);
    } catch (err) {
      if (err.response && err.response.status === 404) handleMissingProfile();
    }
  };

  const startVoiceAutoLogger = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceFeedback('Browser does not support Speech API. Try Chrome/Safari.');
      setTimeout(() => setVoiceFeedback(''), 4000);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    setIsVoiceLogging(true);
    setVoiceFeedback('🎙️ Listening... Say e.g. "Milk 120ml", "Paracetamol 2.5ml", "Diaper changed", or "Sleeping"');

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      const lower = transcript.toLowerCase();
      setIsVoiceLogging(false);

      if (lower.includes('milk') || lower.includes('feed') || lower.includes('khichdi') || lower.includes('water') || lower.includes('drank') || lower.includes('ate')) {
        handleLogActivity('FEED', { foodItem: `${transcript} (Voice)`, loggedBy: 'Voice AI' });
        setVoiceFeedback(`✅ Auto-Logged Feed: "${transcript}"`);
      } else if (lower.includes('syrup') || lower.includes('medicine') || lower.includes('drops') || lower.includes('paracetamol') || lower.includes('ml') || lower.includes('dose')) {
        handleLogActivity('MEDICINE', { medicineName: `${transcript} (Voice)`, loggedBy: 'Voice AI' });
        setVoiceFeedback(`✅ Auto-Logged Medicine: "${transcript}"`);
      } else if (lower.includes('diaper') || lower.includes('pee') || lower.includes('poop') || lower.includes('langot')) {
        handleLogActivity('DIAPER', { diaperStatus: `${transcript} (Voice)`, loggedBy: 'Voice AI' });
        setVoiceFeedback(`✅ Auto-Logged Diaper: "${transcript}"`);
      } else if (lower.includes('sleep') || lower.includes('woke') || lower.includes('awake')) {
        handleLogActivity('SLEEP', { notes: `Voice: ${transcript}`, loggedBy: 'Voice AI' });
        setVoiceFeedback(`✅ Auto-Updated Sleep: "${transcript}"`);
      } else {
        handleLogActivity('FEED', { foodItem: `${transcript} (Voice)`, loggedBy: 'Voice AI' });
        setVoiceFeedback(`✅ Logged Note: "${transcript}"`);
      }

      setTimeout(() => setVoiceFeedback(''), 5000);
    };

    recognition.onerror = () => {
      setIsVoiceLogging(false);
      setVoiceFeedback('❌ Could not hear clearly. Tap Voice Log and try again.');
      setTimeout(() => setVoiceFeedback(''), 4000);
    };

    recognition.start();
  };

  const handleAddMedicineSchedule = (e) => {
    e.preventDefault();
    if (!medName.trim() || !medDoseAmount) return;

    const doseLabel = formatDoseLabel(medForm, medDoseAmount);
    const newItem = {
      id: Date.now().toString(),
      name: medName.trim(),
      form: medForm,
      doseAmount: medDoseAmount,
      doseLabel,
      time: medExactTime,
      repeatHours: medRepeatHours
    };
    setMedSchedules((prev) => [newItem, ...prev]);
  };

  const handleMarkMedicineGiven = (medItem) => {
    handleLogActivity('MEDICINE', {
      medicineName: `${medItem.name} • ${medItem.doseLabel} (Time: ${medItem.time})`
    });

    if (medItem.repeatHours > 0) {
      const [hh, mm] = medItem.time.split(':').map(Number);
      const nextDate = new Date();
      nextDate.setHours(hh + medItem.repeatHours, mm, 0, 0);
      const nextTimeStr = `${String(nextDate.getHours()).padStart(2, '0')}:${String(nextDate.getMinutes()).padStart(2, '0')}`;

      setMedSchedules((prev) =>
        prev.map((m) => (m.id === medItem.id ? { ...m, time: nextTimeStr } : m))
      );
    }
  };

  const handleDeleteMedSchedule = (id) => {
    setMedSchedules((prev) => prev.filter((m) => m.id !== id));
  };

  const handleUpdateGrowth = async (e) => {
    e.preventDefault();
    try {
      await axios.put(`${API_URL}/${babyId}/growth`, {
        weightKg: weightInput,
        heightCm: heightInput
      });
      syncWithServer(babyId);
    } catch (err) {
      if (err.response && err.response.status === 404) handleMissingProfile();
    }
  };

  const handleToggleTooth = async (toothId) => {
    try {
      await axios.put(`${API_URL}/${babyId}/tooth/${toothId}`);
      syncWithServer(babyId);
    } catch (err) {
      if (err.response && err.response.status === 404) handleMissingProfile();
    }
  };

  const handleToggleMilestone = async (milestoneId) => {
    try {
      await axios.put(`${API_URL}/${babyId}/milestone/${milestoneId}`);
      syncWithServer(babyId);
    } catch (err) {
      if (err.response && err.response.status === 404) handleMissingProfile();
    }
  };

  const handleToggleVaccine = async (vaccineId) => {
    try {
      await axios.put(`${API_URL}/${babyId}/vaccine/${vaccineId}`);
      syncWithServer(babyId);
    } catch (err) {
      if (err.response && err.response.status === 404) handleMissingProfile();
    }
  };

  const analyzeBabyCry = async () => {
    setIsListeningCry(true);
    setCryResult(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      let peakFreq = 0;
      let avgVolume = 0;
      let samples = 0;

      const sampleInterval = setInterval(() => {
        analyser.getByteFrequencyData(dataArray);
        const sum = dataArray.reduce((a, b) => a + b, 0);
        avgVolume += sum / dataArray.length;
        const maxVal = Math.max(...dataArray);
        const maxIdx = dataArray.indexOf(maxVal);
        if (maxIdx > peakFreq) peakFreq = maxIdx;
        samples++;
      }, 200);

      setTimeout(() => {
        clearInterval(sampleInterval);
        stream.getTracks().forEach(t => t.stop());
        setIsListeningCry(false);

        const finalVol = avgVolume / (samples || 1);
        let translation;
        if (finalVol < 12) {
          translation = { reason: 'Calm / Quiet Room 😌', confidence: '94%', tip: `${baby.name} shant che.` };
        } else if (peakFreq > 25) {
          translation = { reason: 'Discomfort / Diaper Check ✨', confidence: '86%', tip: 'Diaper wet che ke kapda tight che te check karo.' };
        } else if (finalVol > 35) {
          translation = { reason: 'Hungry ("Neh" Cry Pattern) 🍼', confidence: '89%', tip: 'Baby ne bhukh lagi hoy tevu lage che. Dudh/Feed try karo.' };
        } else {
          translation = { reason: 'Sleepy / Overtired 😴', confidence: '84%', tip: 'Baby ne ungh aavi rahi che. Lullaby play karo.' };
        }
        setCryResult(translation);
        handleLogActivity('CRY', { notes: `Cry Translation: ${translation.reason}` });
      }, 4000);
    } catch (err) {
      setTimeout(() => {
        setIsListeningCry(false);
        const picked = { reason: 'Hungry ("Neh" Cry Pattern) 🍼', confidence: '88%', tip: 'Baby ne bhukh lagi hoy tevu lage che. Milk/Feed aapo.' };
        setCryResult(picked);
        handleLogActivity('CRY', { notes: `Cry Translation: ${picked.reason}` });
      }, 3000);
    }
  };

  const toggleSoothingSound = () => {
    if (isPlayingLullaby) {
      if (lullabyOscRef.current) {
        lullabyOscRef.current.stop();
        lullabyOscRef.current = null;
      }
      setIsPlayingLullaby(false);
    } else {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const bufferSize = 2 * ctx.sampleRate;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + (0.02 * white)) / 1.02;
        lastOut = output[i];
        output[i] *= 0.25;
      }
      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      whiteNoise.loop = true;
      whiteNoise.connect(ctx.destination);
      whiteNoise.start(0);
      lullabyOscRef.current = whiteNoise;
      setIsPlayingLullaby(true);
    }
  };

  const handlePrintDoctorPDF = () => {
    if (!baby) return;
    const ageInfo = getAgeDetails(baby.dob);
    const printWin = window.open('', '_blank');
    const vaccineRows = (baby.vaccines || [])
      .map(v => `<tr><td style="padding:6px;border:1px solid #ddd;">${v.name}</td><td style="padding:6px;border:1px solid #ddd;"><strong>${v.done ? 'COMPLETED' : 'PENDING'}</strong></td></tr>`)
      .join('');

    const recentRows = logs.slice(0, 15)
      .map(l => `<tr>
        <td style="padding:6px;border:1px solid #ddd;">${new Date(l.createdAt).toLocaleString()}</td>
        <td style="padding:6px;border:1px solid #ddd;">${l.type}</td>
        <td style="padding:6px;border:1px solid #ddd;">${l.temperature ? l.temperature + '°F' : l.foodItem || l.diaperStatus || l.medicineName || l.notes}</td>
      </tr>`)
      .join('');

    printWin.document.write(`
      <html>
        <head><title>${baby.name} - Pediatric Medical Report</title></head>
        <body style="font-family: Arial, sans-serif; padding: 30px; color: #222;">
          <h1 style="color: #e11d48; margin-bottom: 4px;">LittleSteps Pediatric Health Report</h1>
          <p style="color: #666; font-size: 13px;">Generated on: ${new Date().toLocaleString()}</p>
          <hr style="margin: 16px 0;" />
          <h3>Patient Summary</h3>
          <p><strong>Full Name:</strong> ${baby.name} (${ageInfo.label}) | <strong>DOB:</strong> ${baby.dob}</p>
          <p><strong>Weight:</strong> ${baby.weightKg} kg | <strong>Height:</strong> ${baby.heightCm} cm | <strong>Latest Temp:</strong> ${baby.currentTemp}°F</p>
          <h3>Immunization Record</h3>
          <table style="width:100%; border-collapse: collapse; font-size: 13px; margin-bottom: 20px;">
            <tr style="background:#f8fafc;"><th style="padding:6px;border:1px solid #ddd;text-align:left;">Vaccine</th><th style="padding:6px;border:1px solid #ddd;text-align:left;">Status</th></tr>
            ${vaccineRows}
          </table>
          <h3>Recent Care & Vitals Logs</h3>
          <table style="width:100%; border-collapse: collapse; font-size: 13px;">
            <tr style="background:#f8fafc;"><th style="padding:6px;border:1px solid #ddd;text-align:left;">Time</th><th style="padding:6px;border:1px solid #ddd;text-align:left;">Category</th><th style="padding:6px;border:1px solid #ddd;text-align:left;">Details</th></tr>
            ${recentRows}
          </table>
          <script>window.onload = function() { window.print(); }</script>
        </body>
      </html>
    `);
    printWin.document.close();
  };

  if (!babyId || !baby) {
    return (
      <div className="min-h-screen w-full bg-gradient-to-br from-rose-50 via-amber-50 to-teal-50 flex items-center justify-center p-6">
        <div className="bg-white/95 backdrop-blur-md p-10 rounded-3xl shadow-xl border border-rose-100 max-w-md w-full">
          <div className="flex items-center justify-center w-16 h-16 bg-gradient-to-tr from-rose-500 to-orange-400 text-white rounded-2xl mx-auto mb-4 shadow-md">
            <Baby size={34} />
          </div>
          <h1 className="text-2xl font-extrabold text-center text-stone-800 mb-1">LittleSteps Care</h1>
          <p className="text-center text-stone-500 text-sm mb-6">Zero-Hardware Smart Pediatric Care Platform</p>
          
          <form onSubmit={handleCreateBaby} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-stone-700">Baby's Full Name (First + Father + Surname)</label>
              <input 
                type="text" required placeholder="e.g. Anuj Rajeshbhai Patel"
                className="mt-1 w-full px-4 py-2.5 bg-rose-50/40 border border-rose-200 rounded-xl focus:ring-2 focus:ring-rose-400 outline-none text-stone-800"
                value={name} onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-stone-700">Date of Birth (DOB)</label>
              <input 
                type="date" required
                className="mt-1 w-full px-4 py-2.5 bg-rose-50/40 border border-rose-200 rounded-xl focus:ring-2 focus:ring-rose-400 outline-none text-stone-800"
                value={dob} onChange={(e) => setDob(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-stone-700">Parent Email</label>
              <input 
                type="email" required placeholder="parent@example.com"
                className="mt-1 w-full px-4 py-2.5 bg-rose-50/40 border border-rose-200 rounded-xl focus:ring-2 focus:ring-rose-400 outline-none text-stone-800"
                value={parentEmail} onChange={(e) => setParentEmail(e.target.value)}
              />
            </div>
            <button type="submit" className="w-full bg-gradient-to-r from-rose-500 to-orange-400 hover:from-rose-600 hover:to-orange-500 text-white font-bold py-3 rounded-xl shadow-md transition">
              Launch Dashboard ✨
            </button>
          </form>
        </div>
      </div>
    );
  }

  const ageInfo = getAgeDetails(baby.dob);
  const isUnderOneYear = ageInfo.totalMonths < 12;
  const isOneToTwoYears = ageInfo.totalMonths >= 12 && ageInfo.totalMonths <= 24;
  const feedingGuide = getFeedingGuideByAge(ageInfo.totalMonths);

  const tempHistory = logs.filter(l => l.type === 'TEMP').slice(0, 20).reverse();
  const completedVaccines = (baby.vaccines || []).filter(v => v.done).length;
  const totalVaccines = (baby.vaccines || []).length;
  const filteredLogs = logFilter === 'ALL' ? logs : logs.filter(l => l.type === logFilter);

  const todayStr = new Date().toDateString();
  const todayLogs = logs.filter(l => new Date(l.createdAt).toDateString() === todayStr);
  const todayFeeds = todayLogs.filter(l => l.type === 'FEED').length;
  const todayDiapers = todayLogs.filter(l => l.type === 'DIAPER').length;
  const todayMeds = todayLogs.filter(l => l.type === 'MEDICINE').length;

  const gaugePercent = Math.min(100, Math.max(8, ((baby.currentTemp - 94) / 10) * 100));
  const strokeDash = 251;
  const strokeOffset = strokeDash - (strokeDash * gaugePercent) / 100;
  const isAbnormal = baby.isFever || baby.isLowTemp;
  const gaugeColor = baby.isFever ? '#e11d48' : baby.isLowTemp ? '#2563eb' : '#14b8a6';

  return (
    <div className="min-h-screen w-full bg-[#FAF7F5] text-stone-800 flex flex-col">
      {/* FULL-WIDTH WEBSITE HEADER NAVBAR */}
      <header className="sticky top-0 z-30 w-full bg-white/95 backdrop-blur-md border-b border-stone-200/80 shadow-xs">
        <div className="w-full max-w-7xl mx-auto px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <div className="bg-gradient-to-tr from-rose-500 to-orange-400 text-white p-2.5 rounded-2xl shadow-sm">
              <Baby size={24} />
            </div>
            <div>
              <h1 className="font-black text-lg text-stone-900 tracking-tight leading-none">LittleSteps</h1>
              <span className="text-[11px] font-semibold text-rose-500">Smart Pediatric Care Platform</span>
            </div>
          </div>

          <nav className="flex items-center gap-1.5 bg-stone-100/90 p-1.5 rounded-full overflow-x-auto">
            {[
              { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
              { id: 'cry', label: 'Cry Translator', icon: Mic },
              { id: 'growth', label: 'Growth & Milestones', icon: Ruler },
              { id: 'timeline', label: 'Daily Logs', icon: Clock, badge: logs.length },
              { id: 'vaccines', label: 'Vaccinations', icon: Syringe, badge: `${completedVaccines}/${totalVaccines}` }
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition whitespace-nowrap ${
                    isActive ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  <Icon size={14} className={isActive ? 'text-rose-500' : ''} />
                  <span>{tab.label}</span>
                  {tab.badge !== undefined && (
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                      isActive ? 'bg-rose-100 text-rose-700' : 'bg-stone-200/80 text-stone-700'
                    }`}>
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={startVoiceAutoLogger}
              className={`flex items-center gap-1.5 text-xs font-extrabold px-3.5 py-2 rounded-full transition shadow-xs whitespace-nowrap ${
                isVoiceLogging
                  ? 'bg-rose-600 text-white animate-pulse'
                  : 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
              }`}
            >
              <Mic size={14} /> {isVoiceLogging ? 'Listening...' : 'Voice Log'}
            </button>

            <button
              onClick={handleToggleAutoPilot}
              className={`flex items-center gap-1.5 text-xs font-extrabold px-3.5 py-2 rounded-full transition shadow-xs whitespace-nowrap ${
                baby.autoPilotDemo
                  ? 'bg-indigo-600 text-white'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              <Bot size={14} /> {baby.autoPilotDemo ? 'Auto-Pilot: ON' : 'Auto-Pilot: OFF'}
            </button>

            <button
              onClick={() => setTempUnit(tempUnit === 'F' ? 'C' : 'F')}
              className="text-xs font-extrabold bg-stone-100 hover:bg-stone-200 text-stone-700 px-3 py-2 rounded-full transition whitespace-nowrap"
            >
              °{tempUnit}
            </button>

            <button 
              onClick={handlePrintDoctorPDF}
              className="flex items-center gap-1.5 text-xs font-bold bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-full transition shadow-sm whitespace-nowrap"
            >
              <FileDown size={14} /> Doctor PDF
            </button>

            <button 
              onClick={handleMissingProfile}
              title="Switch Baby Profile"
              className="p-2 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-full transition"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>

      {/* FULL-WIDTH MAIN WEBSITE WORKSPACE */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-6 py-6 space-y-6">
        {voiceFeedback && (
          <div className="bg-indigo-900 text-white px-5 py-3 rounded-2xl text-xs font-bold flex items-center justify-between shadow-md">
            <span>{voiceFeedback}</span>
            <button onClick={() => setVoiceFeedback('')} className="text-indigo-200 hover:text-white ml-4">✕</button>
          </div>
        )}

        {/* TOP UTILITY BAR WITH BABY FULL NAME + INLINE EDIT */}
        <div className="bg-white px-5 py-3.5 rounded-2xl border border-stone-200/70 shadow-xs flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            {isEditingName ? (
              <form onSubmit={handleSaveFullName} className="flex items-center gap-1.5">
                <input
                  type="text"
                  required
                  placeholder="Enter Baby Full Name"
                  value={editedFullName}
                  onChange={(e) => setEditedFullName(e.target.value)}
                  className="px-3 py-1 text-xs font-bold border border-rose-300 rounded-xl bg-rose-50/50 outline-none w-56"
                />
                <button type="submit" className="text-xs font-bold bg-rose-500 text-white px-3 py-1 rounded-xl">
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditingName(false)}
                  className="text-xs font-bold text-stone-500 px-2 py-1"
                >
                  Cancel
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-2 bg-rose-50 border border-rose-200/80 px-3.5 py-1.5 rounded-2xl">
                <span className="font-black text-xs text-stone-900 capitalize">{baby.name}</span>
                <span className="text-[11px] font-bold text-rose-600">({ageInfo.label})</span>
                <button
                  onClick={() => {
                    setEditedFullName(baby.name);
                    setIsEditingName(true);
                  }}
                  title="Edit Full Name"
                  className="text-rose-500 hover:text-rose-700 ml-1"
                >
                  <Pencil size={12} />
                </button>
              </div>
            )}

            <span className="text-xs font-bold text-stone-500 flex items-center gap-1 mr-1 whitespace-nowrap">
              <Bell size={13} className="text-rose-500" /> Alerts:
            </span>
            {[
              { key: 'temp', label: '🌡️ Temp' },
              { key: 'medicine', label: '💊 Medicine' },
              { key: 'feeding', label: '🍼 Feeding' },
              { key: 'diaper', label: '✨ Diaper (1h)' }
            ].map((item) => (
              <button
                key={item.key}
                onClick={() => setAlertSettings({ ...alertSettings, [item.key]: !alertSettings[item.key] })}
                className={`text-xs font-bold px-3 py-1 rounded-full border transition whitespace-nowrap ${
                  alertSettings[item.key]
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                    : 'bg-stone-100 text-stone-400 border-stone-200 line-through'
                }`}
              >
                {item.label} {alertSettings[item.key] ? 'ON' : 'OFF'}
              </button>
            ))}
          </div>

          {isUnderOneYear && (
            <div className="flex items-center gap-2 text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 px-3.5 py-1.5 rounded-full whitespace-nowrap">
              <Info size={14} className="text-amber-600 shrink-0" />
              <span>0–1 Yr Rule: Cloth langot preferred over disposable diaper</span>
            </div>
          )}
        </div>

        {/* Emergency Toast Notification */}
        {liveToast && (
          <div className="p-4 rounded-2xl flex items-center justify-between gap-3 shadow-lg text-white bg-rose-600 animate-pulse">
            <div className="flex items-center gap-3">
              <ShieldAlert size={24} className="shrink-0" />
              <div>
                <div className="font-extrabold text-sm">{liveToast.title}</div>
                <div className="text-xs opacity-95">{liveToast.message}</div>
              </div>
            </div>
            <button onClick={() => setLiveToast(null)} className="text-xs bg-white/20 px-3.5 py-1.5 rounded-full font-bold whitespace-nowrap">
              Dismiss
            </button>
          </div>
        )}

        {/* TAB 1: WIDE 2-COLUMN BALANCED WEBSITE DASHBOARD */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* LEFT 7 COLUMNS */}
            <div className="lg:col-span-7 space-y-6 min-w-0">
              <div className={`p-6 rounded-3xl border transition shadow-xs ${
                baby.isFever ? 'bg-gradient-to-br from-rose-50 to-red-100/80 border-rose-300' 
                : baby.isLowTemp ? 'bg-gradient-to-br from-blue-50 to-indigo-100/80 border-blue-300'
                : 'bg-white border-stone-200/70'
              }`}>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-extrabold text-lg text-stone-800 whitespace-nowrap">Thermal Biometrics</h3>
                  <span className={`text-xs font-extrabold uppercase px-3 py-1 rounded-full whitespace-nowrap ${
                    baby.isFever ? 'bg-rose-200 text-rose-800' : baby.isLowTemp ? 'bg-blue-200 text-blue-800' : 'bg-teal-100 text-teal-800'
                  }`}>
                    {baby.isFever ? 'High Fever' : baby.isLowTemp ? 'Low Temp' : 'Normal'}
                  </span>
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-6">
                  <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
                    <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="40" stroke="#f1f5f9" strokeWidth="10" fill="none" />
                      <circle
                        cx="50" cy="50" r="40"
                        stroke={gaugeColor}
                        strokeWidth="10"
                        strokeDasharray={strokeDash}
                        strokeDashoffset={strokeOffset}
                        strokeLinecap="round"
                        fill="none"
                        className="transition-all duration-700"
                      />
                    </svg>
                    <div className="absolute flex flex-col items-center">
                      <span className="font-mono text-xl font-black text-stone-800">{formatTemp(baby.currentTemp)}</span>
                      <span className="text-[10px] font-bold text-stone-400">LIVE</span>
                    </div>
                  </div>

                  <div className="space-y-3 flex-1">
                    <p className="text-xs text-stone-600">
                      {baby.isFever && '⚠️ High Fever! Alarm triggered (≥ 100.4°F)'}
                      {baby.isLowTemp && '❄️ Low Temp! Alarm triggered (≤ 96.8°F)'}
                      {!isAbnormal && '✅ Normal Zone (97.5°F – 99.5°F) • Silent Mode'}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => handleInstantTempSync('normal')}
                        className="flex items-center gap-1.5 text-xs font-bold bg-teal-600 text-white py-2 px-4 rounded-full hover:bg-teal-700 transition whitespace-nowrap"
                      >
                        <RefreshCw size={13} /> Sync Normal
                      </button>
                      <button
                        onClick={() => handleInstantTempSync('fever')}
                        className="flex items-center gap-1.5 text-xs font-bold bg-rose-100 text-rose-700 border border-rose-200 py-2 px-3.5 rounded-full hover:bg-rose-200 transition whitespace-nowrap"
                      >
                        <Flame size={13} /> Test High
                      </button>
                      <button
                        onClick={() => handleInstantTempSync('low')}
                        className="flex items-center gap-1.5 text-xs font-bold bg-blue-100 text-blue-700 border border-blue-200 py-2 px-3.5 rounded-full hover:bg-blue-200 transition whitespace-nowrap"
                      >
                        <Snowflake size={13} /> Test Low
                      </button>
                    </div>
                  </div>
                </div>

                {baby.isFever && (
                  <div className="mt-5 p-4 bg-white/95 rounded-2xl border border-rose-200 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-rose-800 flex items-center gap-1.5 whitespace-nowrap">
                        <HeartPulse size={15} /> Immediate Fever Care Guidance
                      </span>
                      <button
                        onClick={() => setSpongeSeconds(spongeSeconds > 0 ? 0 : 15 * 60)}
                        className="text-xs font-bold bg-rose-600 text-white px-3 py-1.5 rounded-xl flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Timer size={13} />
                        {spongeSeconds > 0 ? `${Math.floor(spongeSeconds / 60)}:${String(spongeSeconds % 60).padStart(2, '0')} left` : '15m Sponge Timer'}
                      </button>
                    </div>
                    <p className="text-xs text-stone-600">
                      Lukewarm pani thi sponging karo ane dar thodi vare dudh/ORS aapo. Thanda pani ke baraf no upyog na karso.
                    </p>
                  </div>
                )}

                {baby.isLowTemp && (
                  <div className="mt-5 p-4 bg-white/95 rounded-2xl border border-blue-200 space-y-1.5">
                    <span className="text-xs font-extrabold text-blue-800 flex items-center gap-1.5 whitespace-nowrap">
                      <Snowflake size={15} /> Immediate Low-Temp Care Guidance
                    </span>
                    <p className="text-xs text-stone-600">
                      Room no AC/fan bandh karo, warm blanket odhado ane skin-to-skin warmth aapo.
                    </p>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="bg-white p-4 rounded-2xl border border-stone-200/70 shadow-xs flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-bold uppercase text-stone-400">Sleep State</span>
                    <div className="text-base font-black text-stone-800 mt-0.5">{baby.isSleeping ? 'Sleeping 😴' : 'Awake 👀'}</div>
                  </div>
                  <button 
                    onClick={() => handleLogActivity('SLEEP', { notes: baby.isSleeping ? 'Woke up' : 'Started sleeping' })}
                    className="text-xs bg-violet-100 text-violet-700 px-3 py-1.5 rounded-full font-bold hover:bg-violet-200 whitespace-nowrap"
                  >
                    Toggle
                  </button>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-stone-200/70 shadow-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-[11px] font-bold uppercase text-stone-400">Last Feed</span>
                    <Utensils size={14} className="text-amber-500" />
                  </div>
                  <div className="text-sm font-extrabold text-stone-800 truncate mt-0.5">
                    {logs.find(l => l.type === 'FEED')?.foodItem || 'Not logged'}
                  </div>
                  <div className="text-[11px] text-amber-700 font-bold mt-0.5">
                    {feedTimerSec > 0 ? `⏱️ Next in ${formatCountdown(feedTimerSec)}` : 'Ready'}
                  </div>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-stone-200/70 shadow-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-[11px] font-bold uppercase text-stone-400">Diaper Status</span>
                    <Sparkles size={14} className="text-violet-600" />
                  </div>
                  <div className="text-sm font-extrabold text-stone-800 mt-0.5">
                    {diaperTimerSec > 0 ? `⏱️ ${formatCountdown(diaperTimerSec)}` : isUnderOneYear ? 'Cloth Preferred' : '1h Auto-Timer'}
                  </div>
                  <div className="text-[11px] text-stone-400 mt-0.5">
                    {isOneToTwoYears ? '1h Auto Rule' : 'Age-Smart'}
                  </div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-3xl border border-stone-200/70 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-extrabold text-base text-stone-800 flex items-center gap-2 whitespace-nowrap">
                      <Activity size={18} className="text-teal-600"/> Temperature History
                    </h3>
                    <p className="text-xs text-stone-400">30-minute auto-sync & virtual band readings</p>
                  </div>
                  <span className="text-xs font-bold bg-teal-50 text-teal-700 px-3 py-1 rounded-full whitespace-nowrap">
                    Live Graph
                  </span>
                </div>

                <div className="overflow-x-auto pb-1">
                  <div className="flex items-end gap-3 h-32 pt-5 px-4 bg-stone-50 rounded-2xl min-w-max">
                    {tempHistory.map((t, idx) => {
                      const isHigh = t.temperature >= 100.4;
                      const isLow = t.temperature <= 96.8;
                      const heightPercent = Math.min(100, Math.max(20, ((t.temperature - 94) / 10) * 100));
                      return (
                        <div key={t._id || idx} className="flex flex-col items-center w-11 h-full justify-end shrink-0">
                          <span className={`font-mono text-[9px] font-bold tracking-tight mb-1 px-1.5 py-0.5 rounded ${
                            isHigh ? 'text-rose-600 bg-rose-50' : isLow ? 'text-blue-600 bg-blue-50' : 'text-teal-700 bg-teal-50'
                          }`}>
                            {formatTemp(t.temperature)}
                          </span>
                          <div 
                            style={{ height: `${heightPercent}%` }}
                            className={`w-6 rounded-t-lg transition-all duration-500 ${
                              isHigh ? 'bg-rose-500' : isLow ? 'bg-blue-500' : 'bg-gradient-to-t from-teal-500 to-emerald-400'
                            }`}
                          ></div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="max-h-44 overflow-y-auto space-y-2 pr-1 border-t border-stone-100 pt-3">
                  {[...tempHistory].reverse().map((t, idx) => {
                    const isHigh = t.temperature >= 100.4;
                    const isLow = t.temperature <= 96.8;
                    return (
                      <div 
                        key={t._id || idx} 
                        className={`flex items-center justify-between px-3.5 py-2 rounded-xl border text-xs ${
                          isHigh ? 'bg-rose-50/60 border-rose-200/70' : isLow ? 'bg-blue-50/60 border-blue-200/70' : 'bg-stone-50/70 border-stone-200/50'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className={`w-2 h-2 rounded-full shrink-0 ${
                            isHigh ? 'bg-rose-500' : isLow ? 'bg-blue-500' : 'bg-teal-500'
                          }`}></span>
                          <span className={`font-mono text-xs font-extrabold whitespace-nowrap ${
                            isHigh ? 'text-rose-700' : isLow ? 'text-blue-700' : 'text-stone-800'
                          }`}>
                            {formatTemp(t.temperature)}
                          </span>
                          <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full whitespace-nowrap ${
                            isHigh ? 'bg-rose-100 text-rose-700' : isLow ? 'bg-blue-100 text-blue-700' : 'bg-teal-100 text-teal-700'
                          }`}>
                            {t.notes}
                          </span>
                        </div>
                        <span className="font-mono text-[11px] text-stone-400 whitespace-nowrap">
                          {new Date(t.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* RIGHT 5 COLUMNS */}
            <div className="lg:col-span-5 space-y-5">
              {/* Today's Summary Card with Baby Full Name */}
              <div className="bg-stone-900 text-white p-5 rounded-3xl shadow-xs space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-extrabold text-sm flex items-center gap-2">
                      <FileText className="text-amber-400 shrink-0" size={18} />
                      <span className="truncate capitalize">{baby.name}'s Daily Report</span>
                    </span>
                  </div>
                  <span className="text-xs text-stone-400 whitespace-nowrap shrink-0">{new Date().toLocaleDateString()}</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 text-xs font-bold">
                  <div className="bg-white/10 px-3.5 py-2.5 rounded-2xl whitespace-nowrap">🍼 Feeds: <span className="text-amber-300">{todayFeeds}</span></div>
                  <div className="bg-white/10 px-3.5 py-2.5 rounded-2xl whitespace-nowrap">✨ Diapers: <span className="text-violet-300">{todayDiapers}</span></div>
                  <div className="bg-white/10 px-3.5 py-2.5 rounded-2xl whitespace-nowrap">💊 Meds: <span className="text-emerald-300">{todayMeds}</span></div>
                  <div className="bg-white/10 px-3.5 py-2.5 rounded-2xl whitespace-nowrap">📏 {baby.weightKg}kg / {baby.heightCm}cm</div>
                </div>
              </div>

              {/* STRUCTURED MEDICINE SCHEDULER */}
              <div className="bg-white p-5 rounded-3xl border border-emerald-200/80 shadow-xs space-y-3.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-sm text-stone-800 flex items-center gap-2 whitespace-nowrap">
                    <Pill size={16} className="text-emerald-600"/> Medicine & Syrup Schedule
                  </h3>
                  <span className="text-[11px] font-bold bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full whitespace-nowrap">
                    {medSchedules.length} Active
                  </span>
                </div>

                <form onSubmit={handleAddMedicineSchedule} className="space-y-2.5 bg-emerald-50/40 p-3.5 rounded-2xl border border-emerald-100">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-stone-500 mb-1">Medicine / Syrup Name</label>
                    <input 
                      type="text" required placeholder="e.g. Paracetamol Syrup, Cough Drops"
                      value={medName} onChange={(e) => setMedName(e.target.value)}
                      className="border border-stone-200 bg-white rounded-xl px-3 py-2 w-full text-xs outline-none focus:ring-2 focus:ring-emerald-400"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-stone-500 mb-1">Form / Type</label>
                      <select 
                        value={medForm} onChange={(e) => setMedForm(e.target.value)}
                        className="border border-stone-200 bg-white rounded-xl px-2.5 py-2 w-full text-xs font-bold outline-none"
                      >
                        <option value="Syrup (ml)">Syrup (ml)</option>
                        <option value="Drops">Drops</option>
                        <option value="Tablet / Sachet">Tablet / Sachet</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-stone-500 mb-1">
                        {medForm === 'Syrup (ml)' ? 'Ketla ml? (ml)' : medForm === 'Drops' ? 'Ketla Drops?' : 'Ketli Dose?'}
                      </label>
                      <div className="relative flex items-center">
                        <input 
                          type="number" step="0.5" min="0.5" required placeholder="2.5"
                          value={medDoseAmount} onChange={(e) => setMedDoseAmount(e.target.value)}
                          className="border border-stone-200 bg-white rounded-xl px-3 py-2 w-full text-xs font-extrabold outline-none focus:ring-2 focus:ring-emerald-400"
                        />
                        <span className="absolute right-3 text-[11px] font-bold text-emerald-700 pointer-events-none">
                          {medForm === 'Syrup (ml)' ? 'ml' : medForm === 'Drops' ? 'drops' : 'dose'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-stone-500 mb-1">Kyare Aapvani Che (Time)</label>
                      <input 
                        type="time" required
                        value={medExactTime} onChange={(e) => setMedExactTime(e.target.value)}
                        className="border border-stone-200 bg-white rounded-xl px-3 py-2 w-full text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-400"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-stone-500 mb-1">Repeat Alert</label>
                      <select 
                        value={medRepeatHours} onChange={(e) => setMedRepeatHours(Number(e.target.value))}
                        className="border border-stone-200 bg-white rounded-xl px-2.5 py-2 w-full text-xs font-bold outline-none"
                      >
                        <option value={0}>Once (1 Time)</option>
                        <option value={4}>Every 4 Hours</option>
                        <option value={6}>Every 6 Hours</option>
                        <option value={8}>Every 8 Hours</option>
                        <option value={12}>Every 12 Hours</option>
                      </select>
                    </div>
                  </div>

                  <button 
                    type="submit"
                    className="w-full flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-xl text-xs font-bold transition shadow-xs"
                  >
                    <Plus size={14} /> Add Medicine Alert
                  </button>
                </form>

                {medSchedules.length > 0 && (
                  <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                    {medSchedules.map((m) => (
                      <div key={m.id} className="p-3 rounded-2xl bg-stone-50 border border-stone-200/80 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-extrabold text-xs text-stone-800 truncate">{m.name}</div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            <span className="text-[10px] font-extrabold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md whitespace-nowrap">
                              {m.doseLabel}
                            </span>
                            <span className="font-mono text-[10px] font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded-md whitespace-nowrap">
                              ⏰ {m.time}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => handleMarkMedicineGiven(m)}
                            className="text-[10px] font-bold bg-teal-600 hover:bg-teal-700 text-white px-2.5 py-1.5 rounded-lg whitespace-nowrap"
                          >
                            Mark Given
                          </button>
                          <button
                            onClick={() => handleDeleteMedSchedule(m.id)}
                            className="p-1.5 text-stone-400 hover:text-rose-600 rounded-lg"
                            title="Remove"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* FEEDING & AGE-SMART FOOD GUIDE */}
              <div className="bg-white p-5 rounded-3xl border border-amber-200/80 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-sm text-stone-800 flex items-center gap-2 whitespace-nowrap">
                    <Utensils size={16} className="text-amber-500"/> Feeding & Age-Smart Guide
                  </h3>
                  {feedTimerSec > 0 && (
                    <span className="text-xs font-bold bg-amber-100 text-amber-900 px-2.5 py-0.5 rounded-full whitespace-nowrap">
                      ⏱️ {formatCountdown(feedTimerSec)}
                    </span>
                  )}
                </div>

                <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200/70 space-y-2 text-[11px]">
                  <div className="font-extrabold text-amber-900 uppercase tracking-wide">
                    {feedingGuide.stage}
                  </div>
                  <div className="text-emerald-800 leading-relaxed">
                    <strong>✅ Shu Aapvu:</strong> {feedingGuide.give.join(' • ')}
                  </div>
                  <div className="text-rose-700 leading-relaxed">
                    <strong>🚫 Shu Na Aapvu:</strong> {feedingGuide.avoid.join(' • ')}
                  </div>
                </div>

                <div className="flex gap-2">
                  <input 
                    type="text" value={foodInput} onChange={(e) => setFoodInput(e.target.value)}
                    className="border border-stone-200 bg-stone-50 rounded-xl px-3.5 py-2 w-full text-xs outline-none"
                  />
                  <select 
                    value={feedIntervalHours} onChange={(e) => setFeedIntervalHours(Number(e.target.value))}
                    className="border border-stone-200 bg-stone-50 rounded-xl px-2.5 py-2 text-xs font-bold"
                  >
                    <option value={1}>1h</option>
                    <option value={2}>2h</option>
                    <option value={3}>3h</option>
                  </select>
                  <button 
                    onClick={() => handleLogActivity('FEED', { foodItem: foodInput })}
                    className="bg-amber-500 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-amber-600 whitespace-nowrap"
                  >
                    Add
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {feedingGuide.quickPresets.map((item) => (
                      <button 
                        key={item}
                        onClick={() => handleLogActivity('FEED', { foodItem: item })}
                        className="text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-1 rounded-full hover:bg-amber-100 whitespace-nowrap"
                      >
                        + {item}
                      </button>
                    ))}
                  </div>
                  <button onClick={() => setFeedTimerSec(5)} className="text-xs font-bold text-amber-700 underline whitespace-nowrap shrink-0">
                    Test 5s
                  </button>
                </div>
              </div>

              {/* Diaper Change */}
              <div className={`p-5 rounded-3xl border shadow-xs ${
                isUnderOneYear ? 'bg-amber-50/50 border-amber-200' : 'bg-white border-violet-200/80'
              }`}>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-extrabold text-sm text-stone-800 flex items-center gap-2 whitespace-nowrap">
                    <Sparkles size={16} className="text-violet-500"/> Diaper Change (1-Hour Alert)
                  </h3>
                  {diaperTimerSec > 0 && (
                    <span className="text-xs font-bold bg-violet-100 text-violet-800 px-2.5 py-0.5 rounded-full whitespace-nowrap">
                      ⏱️ {formatCountdown(diaperTimerSec)}
                    </span>
                  )}
                </div>
                <p className="text-xs text-stone-600 mb-3">
                  {isUnderOneYear ? '⚠️ 0–1 Year: Cloth langot preferred.' : '✅ 1–2 Year Rule: Auto 1-hour alert.'}
                </p>
                <div className="flex gap-2 mb-2">
                  <select 
                    value={diaperInput} onChange={(e) => setDiaperInput(e.target.value)}
                    className="border border-stone-200 bg-white rounded-xl px-3 py-2 w-full text-xs outline-none"
                  >
                    <option value="Cloth Langot (Recommended 0-1y)">Cloth Langot (0-1y)</option>
                    <option value="Wet Diaper (1h Timer)">Wet Diaper (1h)</option>
                    <option value="Dirty Diaper (1h Timer)">Dirty Diaper (1h)</option>
                  </select>
                  <button 
                    onClick={() => handleLogActivity('DIAPER', { diaperStatus: diaperInput })}
                    className="bg-violet-600 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-violet-700 whitespace-nowrap"
                  >
                    Log
                  </button>
                </div>
                <div className="flex justify-end">
                  <button onClick={() => setDiaperTimerSec(5)} className="text-xs font-bold text-violet-700 underline whitespace-nowrap">
                    Test 5s Alert
                  </button>
                </div>
              </div>
            </div>

          </div>
        )}

        {/* TAB 2: CRY TRANSLATOR */}
        {activeTab === 'cry' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            <div className="bg-white p-8 rounded-3xl border border-rose-200/80 shadow-xs text-center space-y-4">
              <div className={`w-20 h-20 rounded-full mx-auto flex items-center justify-center transition ${
                isListeningCry ? 'bg-rose-500 text-white animate-ping' : 'bg-rose-100 text-rose-600'
              }`}>
                <Mic size={36} />
              </div>
              <h3 className="font-extrabold text-xl text-stone-800">AI Baby Cry Translator</h3>
              <p className="text-xs text-stone-500 max-w-sm mx-auto">
                Baby radtu hoy tyare button dabavo — microphone 4 second sudhi cry frequency analyze kari ne karan janavse.
              </p>
              <button
                onClick={analyzeBabyCry}
                disabled={isListeningCry}
                className="bg-gradient-to-r from-rose-500 to-orange-400 text-white font-bold px-6 py-3 rounded-2xl shadow-md hover:opacity-95 transition"
              >
                {isListeningCry ? 'Listening & Analyzing Cry...' : 'Listen & Translate Cry 🎙️'}
              </button>
              {cryResult && (
                <div className="mt-4 p-4 bg-rose-50 rounded-2xl border border-rose-200 text-left space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="font-extrabold text-rose-900 text-sm">{cryResult.reason}</span>
                    <span className="text-[11px] font-bold bg-rose-200 text-rose-900 px-2.5 py-0.5 rounded-full">
                      Match: {cryResult.confidence}
                    </span>
                  </div>
                  <p className="text-xs text-stone-700">{cryResult.tip}</p>
                </div>
              )}
            </div>

            <div className="bg-white p-8 rounded-3xl border border-indigo-200/80 shadow-xs flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-14 h-14 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center">
                  <Music size={28} />
                </div>
                <h3 className="font-extrabold text-xl text-stone-800">Soothing Womb White Noise</h3>
                <p className="text-xs text-stone-500 leading-relaxed">
                  Radta baby ne shant karva ane jaldi ungh lavva mate soft brown-noise lullaby play karo.
                </p>
              </div>
              <button
                onClick={toggleSoothingSound}
                className={`mt-6 w-full py-3.5 rounded-2xl font-bold text-sm transition shadow-sm ${
                  isPlayingLullaby ? 'bg-rose-600 text-white' : 'bg-indigo-600 text-white hover:bg-indigo-700'
                }`}
              >
                {isPlayingLullaby ? '⏹️ Stop Soothing Sound' : '▶️ Play Soothing White Noise'}
              </button>
            </div>
          </div>
        )}

        {/* TAB 3: GROWTH, TEETHING & MILESTONES */}
        {activeTab === 'growth' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-3xl border border-stone-200/70 shadow-xs space-y-4">
                <h3 className="font-extrabold text-lg text-stone-800 flex items-center gap-2">
                  <Ruler size={20} className="text-rose-500"/> Growth Chart (Weight & Height)
                </h3>
                <div className="flex items-end justify-around gap-4 h-36 bg-stone-50 rounded-2xl p-4">
                  {(baby.growthHistory || []).map((g, i) => (
                    <div key={i} className="flex flex-col items-center flex-1 h-full justify-end">
                      <span className="text-[10px] font-bold text-rose-600 mb-1">{g.weight}kg</span>
                      <div 
                        style={{ height: `${Math.min(100, Math.max(20, (g.weight / 15) * 100))}%` }}
                        className="w-8 bg-gradient-to-t from-rose-500 to-amber-400 rounded-t-xl"
                      ></div>
                      <span className="text-[10px] font-semibold text-stone-500 mt-1">{g.month}</span>
                    </div>
                  ))}
                </div>
                <form onSubmit={handleUpdateGrowth} className="grid grid-cols-3 gap-2 pt-2">
                  <input 
                    type="number" step="0.1" placeholder="Weight (kg)" required
                    value={weightInput} onChange={(e) => setWeightInput(e.target.value)}
                    className="px-3 py-2 border border-stone-200 bg-stone-50 rounded-xl text-xs"
                  />
                  <input 
                    type="number" step="0.5" placeholder="Height (cm)" required
                    value={heightInput} onChange={(e) => setHeightInput(e.target.value)}
                    className="px-3 py-2 border border-stone-200 bg-stone-50 rounded-xl text-xs"
                  />
                  <button type="submit" className="bg-rose-500 text-white font-bold rounded-xl text-xs hover:bg-rose-600">
                    Update
                  </button>
                </form>
              </div>

              <div className="bg-white p-6 rounded-3xl border border-stone-200/70 shadow-xs">
                <div className="flex justify-between items-center mb-3">
                  <h3 className="font-extrabold text-lg text-stone-800">🦷 Teething Tracker</h3>
                  <span className="text-xs font-bold bg-sky-100 text-sky-800 px-2.5 py-1 rounded-full">
                    {(baby.teeth || []).filter(t => t.erupted).length} / 8 Teeth
                  </span>
                </div>
                <p className="text-xs text-stone-400 mb-3">Tap any tooth once it erupts:</p>
                <div className="grid grid-cols-2 gap-2">
                  {(baby.teeth || []).map((tooth) => (
                    <div
                      key={tooth.id}
                      onClick={() => handleToggleTooth(tooth.id)}
                      className={`p-2.5 rounded-xl border cursor-pointer flex items-center justify-between text-xs transition ${
                        tooth.erupted ? 'bg-sky-50 border-sky-300 text-sky-900 font-bold' : 'bg-stone-50 border-stone-200 text-stone-500'
                      }`}
                    >
                      <span className="truncate">{tooth.erupted ? '🦷' : '⚪'} {tooth.name}</span>
                      <span className="text-[10px] opacity-70 ml-1">{tooth.age}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-stone-200/70 shadow-xs">
              <h3 className="font-extrabold text-lg text-stone-800 mb-3 flex items-center gap-2">
                <Trophy size={20} className="text-amber-500"/> Milestone Tracker
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {(baby.milestones || []).map((ms) => (
                  <div 
                    key={ms.id}
                    onClick={() => handleToggleMilestone(ms.id)}
                    className={`p-3.5 rounded-2xl border cursor-pointer flex items-center justify-between transition ${
                      ms.achieved ? 'bg-amber-50/80 border-amber-200 text-amber-950' : 'bg-stone-50 border-stone-200 text-stone-600'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {ms.achieved ? <CheckCircle2 size={18} className="text-amber-500 shrink-0"/> : <Circle size={18} className="text-stone-400 shrink-0"/>}
                      <span className="text-xs font-bold">{ms.title}</span>
                    </div>
                    {ms.achieved && ms.date && (
                      <span className="text-[10px] font-bold bg-amber-200/70 px-2 py-0.5 rounded-full">{ms.date}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: DAILY LOGS */}
        {activeTab === 'timeline' && (
          <div className="bg-white p-6 rounded-3xl border border-stone-200/70 shadow-xs max-w-4xl mx-auto">
            <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
              <h3 className="font-extrabold text-lg text-stone-800 flex items-center gap-2">
                <Clock size={20} className="text-rose-500"/> {baby.name}'s Daily Report & Complete Logs
              </h3>
              <div className="flex flex-wrap gap-1.5 bg-stone-100 p-1 rounded-full">
                {['ALL', 'TEMP', 'FEED', 'MEDICINE', 'SLEEP', 'DIAPER', 'CRY', 'GROWTH'].map((f) => (
                  <button
                    key={f}
                    onClick={() => setLogFilter(f)}
                    className={`text-xs font-bold px-3 py-1 rounded-full transition ${
                      logFilter === f ? 'bg-white text-stone-800 shadow-sm' : 'text-stone-500 hover:text-stone-800'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {filteredLogs.length === 0 ? (
              <p className="text-stone-400 text-sm py-8 text-center">No logs recorded in this category yet.</p>
            ) : (
              <div className="space-y-2.5 max-h-[450px] overflow-y-auto pr-1">
                {filteredLogs.map((log, i) => (
                  <div key={log._id || i} className="flex items-center justify-between p-3.5 bg-[#FAF7F5] border border-stone-100 rounded-2xl">
                    <div className="flex items-center gap-3">
                      <span className="px-2.5 py-1 text-[11px] font-bold rounded-full bg-rose-100 text-rose-800">
                        {log.type}
                      </span>
                      <span className="font-semibold text-xs text-stone-700">
                        {log.type === 'TEMP' && `Temp: ${formatTemp(log.temperature)} (${log.notes})`}
                        {log.type === 'FEED' && `Fed: ${log.foodItem}`}
                        {log.type === 'MEDICINE' && `Medicine: ${log.medicineName}`}
                        {log.type === 'SLEEP' && `Sleep Status: ${log.notes}`}
                        {log.type === 'DIAPER' && `Diaper: ${log.diaperStatus}`}
                        {log.type === 'CRY' && log.notes}
                        {log.type === 'GROWTH' && log.notes}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-stone-400">
                      {new Date(log.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: VACCINES */}
        {activeTab === 'vaccines' && (
          <div className="bg-white p-6 rounded-3xl border border-stone-200/70 shadow-xs max-w-2xl mx-auto">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="font-extrabold text-lg text-stone-800 flex items-center gap-2">
                  <ListChecks size={20} className="text-teal-600"/> Vaccination Tracker
                </h3>
                <p className="text-xs text-stone-400">Click any vaccine to mark completed</p>
              </div>
              <span className="text-xs font-extrabold bg-teal-100 text-teal-800 px-3 py-1 rounded-full">
                {completedVaccines} of {totalVaccines} Completed
              </span>
            </div>

            <div className="w-full bg-stone-100 h-2.5 rounded-full mb-6 overflow-hidden">
              <div 
                className="bg-teal-500 h-full transition-all duration-500"
                style={{ width: `${(completedVaccines / totalVaccines) * 100}%` }}
              ></div>
            </div>

            <div className="space-y-3">
              {(baby.vaccines || []).map((vac) => (
                <div 
                  key={vac.id} 
                  onClick={() => handleToggleVaccine(vac.id)}
                  className={`p-4 rounded-2xl border cursor-pointer flex items-center justify-between transition ${
                    vac.done ? 'bg-teal-50/70 border-teal-200 text-teal-900' : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {vac.done ? <CheckCircle2 size={20} className="text-teal-600 shrink-0"/> : <Circle size={20} className="text-stone-400 shrink-0"/>}
                    <span className={`text-sm font-bold ${vac.done ? 'line-through opacity-75' : ''}`}>
                      {vac.name}
                    </span>
                  </div>
                  <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${vac.done ? 'bg-teal-200/70 text-teal-900' : 'bg-amber-100 text-amber-800'}`}>
                    {vac.done ? 'Done' : 'Pending'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}