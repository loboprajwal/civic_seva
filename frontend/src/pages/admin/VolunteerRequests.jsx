import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clock, MapPin, UserCheck, X, XCircle } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import AppShell from '../../components/AppShell';
import { CategoryPill } from '../../components/StatusBadge';
import { formatDate } from '../../utils/civicHelpers';

const PRESET_HOURS = [12, 24, 48, 72];

const VolunteerRequests = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const toast = useToast();

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);

  // Modal state for assigning SLA deadline before approval
  const [approvingReq, setApprovingReq] = useState(null);
  const [deadlineHours, setDeadlineHours] = useState(24);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const response = await api.get('/volunteer/requests');
      if (response.data.success) {
        setRequests(response.data.data);
      }
    } catch (err) {
      console.error('Error fetching volunteer requests:', err);
      toast.error('Failed to load volunteer requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleConfirmApproval = async (e) => {
    e.preventDefault();
    if (!approvingReq) return;

    const parsedHours = parseInt(deadlineHours, 10) || 24;
    setProcessingId(approvingReq._id);
    try {
      const response = await api.put(`/volunteer/request/${approvingReq._id}`, {
        status: 'APPROVED',
        deadlineHours: parsedHours,
      });

      if (response.data.success) {
        toast.success(`Volunteer approved with a ${parsedHours}-hour SLA deadline.`);
        setApprovingReq(null);
        fetchRequests();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to approve volunteer request.');
    } finally {
      setProcessingId(null);
    }
  };

  const handleRejectRequest = async (requestId) => {
    setProcessingId(requestId);
    try {
      const response = await api.put(`/volunteer/request/${requestId}`, {
        status: 'REJECTED',
      });
      if (response.data.success) {
        toast.info('Volunteer request declined.');
        fetchRequests();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to decline volunteer request.');
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <AppShell
      user={user}
      onLogout={logout}
      portalLabel="Volunteer Approvals"
      headerActions={
        <button
          type="button"
          onClick={() => navigate('/admin')}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold px-3.5 py-2 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Console
        </button>
      }
    >
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
          Volunteer Approvals Hub
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Review citizen applications to claim open grievances and assign SLA completion deadlines.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs">
        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Loading pending volunteer requests...
          </div>
        ) : requests.length === 0 ? (
          <div className="py-14 text-center">
            <UserCheck className="w-8 h-8 text-slate-300 mx-auto mb-2.5" />
            <p className="text-sm font-semibold text-slate-700">No pending volunteer requests</p>
            <p className="text-xs text-slate-500 mt-1">
              New citizen applications to resolve local issues will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {requests.map((req) => (
              <div
                key={req._id}
                className="rounded-2xl border border-slate-200 p-5 flex flex-col md:flex-row md:items-center justify-between gap-5 hover:border-slate-300 transition"
              >
                <div className="space-y-2 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <CategoryPill category={req.issue?.category} />
                    <span className="text-xs text-slate-400">
                      Requested {formatDate(req.requestedAt)}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900">
                    {req.issue?.title || 'Reported Issue'}
                  </h3>

                  {req.issue?.address && (
                    <p className="text-xs text-slate-500 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{req.issue.address}</span>
                    </p>
                  )}

                  <div className="pt-1 flex items-center gap-2 text-xs text-slate-600">
                    <span>Applicant:</span>
                    <strong className="font-semibold text-slate-900">
                      {req.citizen?.username || 'Citizen'}
                    </strong>
                    <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200 text-[11px] font-semibold">
                      {req.citizen?.points || 0} pts
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    disabled={processingId === req._id}
                    onClick={() => {
                      setApprovingReq(req);
                      setDeadlineHours(24);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold px-4 py-2.5 transition disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Approve & Assign
                  </button>
                  <button
                    type="button"
                    disabled={processingId === req._id}
                    onClick={() => handleRejectRequest(req._id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold px-4 py-2.5 transition disabled:opacity-50"
                  >
                    <XCircle className="w-4 h-4" />
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Approve & Assign Deadline Modal */}
      {approvingReq && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 w-full max-w-md shadow-xl space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Assign Volunteer Task</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Set a completion deadline for{' '}
                  <strong className="text-slate-800">{approvingReq.citizen?.username}</strong>.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setApprovingReq(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmApproval} className="space-y-4">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                <p className="text-xs text-slate-500">Issue</p>
                <p className="text-sm font-semibold text-slate-900 mt-0.5">
                  {approvingReq.issue?.title}
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-teal-700" />
                  Completion Window (Hours)
                </label>

                <div className="grid grid-cols-4 gap-2">
                  {PRESET_HOURS.map((hrs) => (
                    <button
                      key={hrs}
                      type="button"
                      onClick={() => setDeadlineHours(hrs)}
                      className={`py-2 rounded-xl border text-xs font-semibold transition ${
                        Number(deadlineHours) === hrs
                          ? 'bg-teal-50 border-teal-500 text-teal-800'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {hrs}h
                    </button>
                  ))}
                </div>

                <input
                  type="number"
                  min={1}
                  max={720}
                  value={deadlineHours}
                  onChange={(e) => setDeadlineHours(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="submit"
                  disabled={processingId === approvingReq._id}
                  className="flex-1 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold py-2.5 transition disabled:opacity-50"
                >
                  {processingId === approvingReq._id ? 'Approving...' : 'Confirm Assignment'}
                </button>
                <button
                  type="button"
                  onClick={() => setApprovingReq(null)}
                  className="flex-1 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold py-2.5 transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
};

export default VolunteerRequests;
