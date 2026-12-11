import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  ArrowLeft,
  Compass,
  ImagePlus,
  Mic,
  Sparkles,
  Square,
  Trash2,
  Send,
} from 'lucide-react';
import api from '../../services/api';
import { mapAttribution, mapTileUrl } from '../../config/map';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import AppShell from '../../components/AppShell';
import { CATEGORIES } from '../../utils/civicHelpers';

const pinIcon = L.divIcon({
  html: `<span style="background-color:#0f766e;width:16px;height:16px;display:block;border-radius:9999px;border:3px solid #ffffff;box-shadow:0 2px 8px rgba(15,23,42,0.35);"></span>`,
  className: 'civic-report-pin',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

const MapClickSelector = ({ onMapClick }) => {
  useMapEvents({
    click(e) {
      onMapClick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
};

const ReportIssue = () => {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'HYGIENE',
    severity: 'Medium',
    address: '',
    latitude: 17.385,
    longitude: 78.4867,
    photo: '',
  });

  const [photoPreview, setPhotoPreview] = useState(null);
  const [transcript, setTranscript] = useState('');
  const [recognitionLang, setRecognitionLang] = useState('en-US');
  const [isListening, setIsListening] = useState(false);
  const [recognition, setRecognition] = useState(null);

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const rec = new SpeechRecognition();
    rec.continuous = true;
    rec.interimResults = true;
    rec.onstart = () => setIsListening(true);
    rec.onend = () => setIsListening(false);
    rec.onresult = (event) => {
      let finalTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        }
      }
      if (finalTranscript) {
        setTranscript((prev) => (prev ? `${prev} ${finalTranscript}` : finalTranscript));
      }
    };
    rec.onerror = () => setIsListening(false);
    setRecognition(rec);
  }, []);

  useEffect(() => {
    if (recognition) recognition.lang = recognitionLang;
  }, [recognitionLang, recognition]);

  const handleStartListening = () => {
    if (!recognition) {
      toast.error('Speech recognition is not supported in this browser. Try Chrome or Edge.');
      return;
    }
    recognition.start();
  };

  const handleStopListening = () => {
    if (recognition) recognition.stop();
  };

  const handleAiAutofill = async () => {
    if (!transcript.trim()) {
      toast.error('Record or type a short note before running AI autofill.');
      return;
    }

    setAiLoading(true);
    try {
      const response = await api.post('/issues/analyze', { rawText: transcript });
      if (response.data.success) {
        const { title, description, category, severity } = response.data.data;
        setFormData((prev) => ({
          ...prev,
          title: title || prev.title,
          description: description || prev.description,
          category: category || prev.category,
          severity: severity || prev.severity,
        }));
        toast.success('Fields populated with AI-structured civic details.');
      }
    } catch (error) {
      console.error('AI Analysis failed:', error);
      toast.error('AI analysis service unavailable. You can fill in the fields manually.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image exceeds 5 MB limit. Choose a smaller photo.');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setFormData((prev) => ({ ...prev, photo: reader.result }));
      setPhotoPreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const reverseGeocode = async (lat, lng) => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
      );
      const data = await res.json();
      if (data?.display_name) {
        setFormData((prev) => ({ ...prev, address: data.display_name }));
      }
    } catch (err) {
      console.error('Reverse geocoding error:', err);
    }
  };

  const handleCaptureLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser.');
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setFormData((prev) => ({
          ...prev,
          latitude: parseFloat(latitude.toFixed(6)),
          longitude: parseFloat(longitude.toFixed(6)),
        }));
        setGpsLoading(false);
        await reverseGeocode(latitude, longitude);
        toast.success('Current GPS coordinates captured.');
      },
      () => {
        toast.error('Location permission denied. Tap the map to set the pin manually.');
        setGpsLoading(false);
      },
      { enableHighAccuracy: true }
    );
  };

  const handleMapClick = async (lat, lng) => {
    setFormData((prev) => ({
      ...prev,
      latitude: parseFloat(lat.toFixed(6)),
      longitude: parseFloat(lng.toFixed(6)),
    }));
    await reverseGeocode(lat, lng);
  };

  const validate = () => {
    const tempErrors = {};
    if (!formData.title.trim()) tempErrors.title = 'Title is required.';
    if (!formData.description.trim()) tempErrors.description = 'Description is required.';
    if (!formData.address.trim()) tempErrors.address = 'Street landmark or address is required.';
    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const response = await api.post('/issues', {
        ...formData,
        latitude: parseFloat(formData.latitude),
        longitude: parseFloat(formData.longitude),
      });
      if (response.data.success) {
        toast.success('Grievance submitted! +5 civic points awarded.');
        navigate('/dashboard');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error submitting report.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass = (hasError) =>
    `w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition ${
      hasError
        ? 'border-red-400 focus:ring-2 focus:ring-red-100'
        : 'border-slate-300 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15'
    }`;

  return (
    <AppShell
      user={user}
      onLogout={logout}
      portalLabel="Report Grievance"
      headerActions={
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold px-3.5 py-2 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Dashboard
        </button>
      }
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Report a Civic Issue
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Use voice dictation with AI structuring or fill in the incident details directly.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Voice AI + Form Fields */}
        <div className="lg:col-span-7 space-y-6">
          {/* Voice & AI Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-teal-700" />
                  Voice Dictation & AI Autofill
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Speak or paste rough notes and let Gemini clean & categorize the ticket.
                </p>
              </div>
              <select
                value={recognitionLang}
                onChange={(e) => setRecognitionLang(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-teal-600 self-start"
              >
                <option value="en-US">English (US)</option>
                <option value="hi-IN">Hindi (हिन्दी)</option>
                <option value="te-IN">Telugu (తెలుగు)</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleStartListening}
                disabled={isListening}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                  isListening
                    ? 'bg-red-50 text-red-700 border border-red-200'
                    : 'bg-teal-700 hover:bg-teal-800 text-white'
                }`}
              >
                <Mic className={`w-3.5 h-3.5 ${isListening ? 'animate-pulse' : ''}`} />
                {isListening ? 'Listening...' : 'Start Dictation'}
              </button>

              <button
                type="button"
                onClick={handleStopListening}
                disabled={!isListening}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-40 transition"
              >
                <Square className="w-3 h-3" />
                Stop
              </button>

              {transcript && (
                <button
                  type="button"
                  onClick={() => setTranscript('')}
                  className="text-xs font-medium text-slate-500 hover:text-slate-800 px-2 py-1"
                >
                  Clear
                </button>
              )}
            </div>

            <textarea
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              rows={3}
              placeholder="Dictated transcript or rough citizen notes will appear here..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white p-3.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-teal-600 transition"
            />

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleAiAutofill}
                disabled={aiLoading}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-4 py-2.5 transition disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5 text-teal-400" />
                {aiLoading ? 'Analyzing...' : 'Structure Fields with AI'}
              </button>
            </div>
          </div>

          {/* Core Form Details */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-slate-900">Incident Details</h2>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Issue Title *
              </label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="e.g., Overflowing storm drain near Market Square"
                className={inputClass(errors.title)}
              />
              {errors.title && <p className="text-red-600 text-xs mt-1">{errors.title}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Detailed Description *
              </label>
              <textarea
                name="description"
                rows={4}
                value={formData.description}
                onChange={handleChange}
                placeholder="Describe the severity, public safety impact, and surrounding landmarks..."
                className={inputClass(errors.description)}
              />
              {errors.description && (
                <p className="text-red-600 text-xs mt-1">{errors.description}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Department Category
                </label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  className={inputClass(false)}
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Urgency Level
                </label>
                <select
                  name="severity"
                  value={formData.severity}
                  onChange={handleChange}
                  className={inputClass(false)}
                >
                  <option value="Low">Low (72-hour SLA)</option>
                  <option value="Medium">Medium (24-hour SLA)</option>
                  <option value="High">High (6-hour SLA)</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Map Pinpoint + Address + Photo + Submit */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">Pinpoint Location</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Click anywhere on the map or use GPS.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCaptureLocation}
                disabled={gpsLoading}
                className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-semibold px-3 py-1.5 transition disabled:opacity-50"
              >
                <Compass className="w-3.5 h-3.5" />
                {gpsLoading ? 'Locating...' : 'Use GPS'}
              </button>
            </div>

            <div className="h-56 w-full rounded-xl overflow-hidden border border-slate-200">
              <MapContainer
                key={`${formData.latitude}-${formData.longitude}`}
                center={[formData.latitude, formData.longitude]}
                zoom={14}
                style={{ height: '100%', width: '100%' }}
              >
                <TileLayer url={mapTileUrl} attribution={mapAttribution} />
                <Marker position={[formData.latitude, formData.longitude]} icon={pinIcon} />
                <MapClickSelector onMapClick={handleMapClick} />
              </MapContainer>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-[11px] font-medium text-slate-500 block mb-1">Latitude</span>
                <input
                  type="text"
                  readOnly
                  value={formData.latitude}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-600"
                />
              </div>
              <div>
                <span className="text-[11px] font-medium text-slate-500 block mb-1">
                  Longitude
                </span>
                <input
                  type="text"
                  readOnly
                  value={formData.longitude}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Street Address / Landmark *
              </label>
              <input
                type="text"
                name="address"
                value={formData.address}
                onChange={handleChange}
                placeholder="e.g., Opposite Central Bus Depot, Lane 4"
                className={inputClass(errors.address)}
              />
              {errors.address && <p className="text-red-600 text-xs mt-1">{errors.address}</p>}
            </div>
          </div>

          {/* Photo Evidence */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Evidence Photo</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Optional image up to 5 MB to help departments verify faster.
              </p>
            </div>

            {photoPreview ? (
              <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <img
                  src={photoPreview}
                  alt="Evidence preview"
                  className="w-full h-44 object-cover"
                />
                <button
                  type="button"
                  onClick={() => {
                    setFormData((prev) => ({ ...prev, photo: '' }));
                    setPhotoPreview(null);
                  }}
                  className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/95 hover:bg-red-50 text-red-600 border border-slate-200 text-xs font-semibold shadow-sm transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-teal-500 rounded-xl p-6 cursor-pointer bg-slate-50 hover:bg-teal-50/40 transition text-center">
                <ImagePlus className="w-6 h-6 text-slate-400 mb-2" />
                <span className="text-xs font-semibold text-slate-700">
                  Click to upload photo evidence
                </span>
                <span className="text-[11px] text-slate-400 mt-0.5">PNG, JPG, WebP up to 5 MB</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold py-3 px-4 shadow-sm transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
              {isSubmitting ? 'Submitting Report...' : 'Submit Official Report'}
            </button>
          </div>
        </div>
      </form>
    </AppShell>
  );
};

export default ReportIssue;
