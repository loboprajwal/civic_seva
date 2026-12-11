import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ImagePlus, MapPin, Trash2, User } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import AppShell from '../../components/AppShell';
import ImageLightbox from '../../components/ImageLightbox';
import { CategoryPill, SeverityBadge, StatusBadge } from '../../components/StatusBadge';
import { formatDateTime } from '../../utils/civicHelpers';

const IssueResolution = () => {
  const { issueId } = useParams();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const toast = useToast();

  const [issue, setIssue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [resolutionDescription, setResolutionDescription] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [resolutionProof, setResolutionProof] = useState('');
  const [proofPreview, setProofPreview] = useState(null);
  const [error, setError] = useState('');
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    const fetchIssueDetails = async () => {
      try {
        setLoading(true);
        const response = await api.get(`/issues/${issueId}`);
        if (response.data.success) {
          setIssue(response.data.data);
        }
      } catch (err) {
        console.error('Error loading issue details:', err);
        setError('Failed to load issue details. It may have been removed.');
      } finally {
        setLoading(false);
      }
    };
    fetchIssueDetails();
  }, [issueId]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image exceeds 5 MB limit. Choose a smaller file.');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setResolutionProof(reader.result);
      setProofPreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitResolution = async (e) => {
    e.preventDefault();
    setError('');

    if (!resolutionDescription.trim()) {
      setError('Please describe the corrective actions completed.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await api.put(`/issues/${issueId}/resolve`, {
        resolutionDescription,
        resolutionNotes,
        resolutionProof,
      });

      if (response.data.success) {
        toast.success('Resolution submitted. Awaiting citizen verification.');
        navigate('/officer');
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Server error occurred while submitting resolution.';
      setError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AppShell
      user={user}
      onLogout={logout}
      portalLabel="Resolution Workspace"
      headerActions={
        <button
          type="button"
          onClick={() => navigate('/officer')}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold px-3.5 py-2 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Queue
        </button>
      }
    >
      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-sm font-medium text-slate-500">
          Loading case file...
        </div>
      ) : !issue ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 max-w-md mx-auto text-center space-y-4">
          <p className="text-base font-bold text-red-700">Unable to load grievance</p>
          <p className="text-sm text-slate-500">{error || 'Grievance could not be found.'}</p>
          <button
            type="button"
            onClick={() => navigate('/officer')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold px-4 py-2.5 transition"
          >
            Return to Dashboard
          </button>
        </div>
      ) : (
        <>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Grievance Resolution Case File
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Review citizen evidence and document field resolution proof for citizen approval.
            </p>
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Case Details */}
            <div className="lg:col-span-6 space-y-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <CategoryPill category={issue.category} />
                  <SeverityBadge severity={issue.severity} />
                  <StatusBadge status={issue.status} />
                </div>

                <h2 className="text-xl font-bold text-slate-900">{issue.title}</h2>
                <p className="text-sm text-slate-600 leading-relaxed">{issue.description}</p>

                <div className="pt-4 border-t border-slate-200 space-y-2 text-xs text-slate-600">
                  <p className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    <span>{issue.address}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <User className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>
                      Reported by <strong>{issue.citizen?.username || 'Citizen'}</strong> on{' '}
                      {formatDateTime(issue.createdAt)}
                    </span>
                  </p>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-3">
                <h3 className="text-sm font-bold text-slate-900">Citizen Evidence Photo</h3>
                {issue.photo ? (
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    className="w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100 hover:opacity-95 transition"
                  >
                    <img
                      src={issue.photo}
                      alt="Citizen evidence"
                      className="w-full max-h-72 object-contain"
                    />
                  </button>
                ) : (
                  <p className="text-xs text-slate-500 italic">
                    No photo evidence was attached to this report.
                  </p>
                )}
              </div>
            </div>

            {/* Right: Officer Submission Form */}
            <div className="lg:col-span-6">
              <form
                onSubmit={handleSubmitResolution}
                className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5"
              >
                <div>
                  <h3 className="text-base font-bold text-slate-900">Document Field Resolution</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    The reporting citizen will inspect these details before closing the ticket.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Resolution Action Taken *
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={resolutionDescription}
                    onChange={(e) => setResolutionDescription(e.target.value)}
                    placeholder="Describe the repair or remediation work completed..."
                    className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Field Notes (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={resolutionNotes}
                    onChange={(e) => setResolutionNotes(e.target.value)}
                    placeholder="Parts replaced, contractor team, or follow-up recommendations..."
                    className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Proof of Resolution Photo (Optional)
                  </label>

                  {proofPreview ? (
                    <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                      <img
                        src={proofPreview}
                        alt="Resolution proof preview"
                        className="w-full h-44 object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setResolutionProof('');
                          setProofPreview(null);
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
                        Upload post-repair photo
                      </span>
                      <span className="text-[11px] text-slate-400 mt-0.5">
                        PNG, JPG, WebP up to 5 MB
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold py-3 px-4 shadow-sm transition disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {isSubmitting ? 'Submitting Resolution...' : 'Submit Resolution for Verification'}
                </button>
              </form>
            </div>
          </div>

          <ImageLightbox
            src={lightboxOpen ? issue.photo : null}
            title={`Citizen Evidence — ${issue.title}`}
            onClose={() => setLightboxOpen(false)}
          />
        </>
      )}
    </AppShell>
  );
};

export default IssueResolution;
