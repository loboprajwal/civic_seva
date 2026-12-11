import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  EyeOff,
  FileSpreadsheet,
  History,
  Layers,
  MapPin,
  Search,
  SlidersHorizontal,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import api from '../../services/api';
import AppShell from '../../components/AppShell';
import { CategoryPill, SeverityBadge, StatusBadge } from '../../components/StatusBadge';
import { CATEGORIES, formatDate, formatDateTime, getCategoryShort } from '../../utils/civicHelpers';

const PIE_COLORS = ['#0284c7', '#4f46e5', '#d97706', '#059669'];

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [issues, setIssues] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [stats, setStats] = useState({
    summary: { pending: 0, inProgress: 0, pendingApproval: 0, resolved: 0, critical: 0, total: 0 },
    categoryBacklog: [],
    statusBreakdown: [],
    topVolunteers: [],
    geographicClusters: [],
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('console');

  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [filterSeverity, setFilterSeverity] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');

  const [reassigningIssue, setReassigningIssue] = useState(null);
  const [reassignForm, setReassignForm] = useState({ category: '', severity: '', status: '' });
  const [savingReassign, setSavingReassign] = useState(false);

  const [deletingIssue, setDeletingIssue] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [officerForm, setOfficerForm] = useState({
    username: '',
    email: '',
    password: '',
    department: 'HYGIENE',
  });
  const [showOfficerPassword, setShowOfficerPassword] = useState(false);
  const [registeringOfficer, setRegisteringOfficer] = useState(false);

  const fetchAdminData = async () => {
    try {
      setLoading(true);
      const [issuesRes, logsRes, statsRes] = await Promise.all([
        api.get('/issues'),
        api.get('/admin/audit-logs'),
        api.get('/admin/analytics/stats'),
      ]);

      if (issuesRes.data.success) setIssues(issuesRes.data.data);
      if (logsRes.data.success) setAuditLogs(logsRes.data.data);
      if (statsRes.data.success) setStats(statsRes.data.data);
    } catch (err) {
      console.error('Failed to retrieve administrator console details:', err);
      toast.error('Failed to load administrator data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'ADMIN') {
      fetchAdminData();
    }
  }, [user]);

  const briefMetrics = useMemo(() => {
    if (!issues || issues.length === 0) return null;

    let topDept = 'None';
    let maxBacklog = 0;
    (stats.categoryBacklog || []).forEach((item) => {
      if (item.count > maxBacklog) {
        maxBacklog = item.count;
        topDept = item.category;
      }
    });

    const activeComplaints = issues.filter((i) => i.status !== 'RESOLVED');
    const locations = activeComplaints.reduce((acc, curr) => {
      const loc = curr.address || 'General Ward';
      acc[loc] = (acc[loc] || 0) + 1;
      return acc;
    }, {});

    let topLocation = 'N/A';
    let maxLocCount = 0;
    Object.entries(locations).forEach(([loc, count]) => {
      if (count > maxLocCount) {
        maxLocCount = count;
        topLocation = loc;
      }
    });

    const resolutionRate =
      stats.summary.total > 0
        ? Math.round((stats.summary.resolved / stats.summary.total) * 100)
        : 0;

    return {
      topDept: getCategoryShort(topDept),
      maxBacklog,
      topLocation,
      resolutionRate,
      critical: stats.summary.critical,
    };
  }, [issues, stats]);

  const handleOpenReassign = (issue) => {
    setReassigningIssue(issue);
    setReassignForm({
      category: issue.category,
      severity: issue.severity,
      status: issue.status,
    });
  };

  const handleSaveReassign = async (e) => {
    e.preventDefault();
    if (!reassigningIssue) return;

    setSavingReassign(true);
    try {
      const response = await api.put(
        `/admin/issues/${reassigningIssue._id}/reassign`,
        reassignForm
      );
      if (response.data.success) {
        toast.success('Grievance reassigned and affected department notified.');
        setReassigningIssue(null);
        fetchAdminData();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error saving reassignment.');
    } finally {
      setSavingReassign(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingIssue) return;
    setIsDeleting(true);
    try {
      const res = await api.delete(`/issues/${deletingIssue._id}`);
      if (res.data.success) {
        toast.success('Grievance removed from system.');
        setDeletingIssue(null);
        fetchAdminData();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove grievance.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleRegisterOfficer = async (e) => {
    e.preventDefault();
    const { username, email, password, department } = officerForm;

    if (!username.trim() || !email.trim() || !password || !department) {
      toast.error('Please fill out all officer account fields.');
      return;
    }

    setRegisteringOfficer(true);
    try {
      const response = await api.post('/admin/officers', officerForm);
      if (response.data.success) {
        toast.success(`Officer account created for ${getCategoryShort(department)}.`);
        setOfficerForm({ username: '', email: '', password: '', department: 'HYGIENE' });
        fetchAdminData();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create officer profile.');
    } finally {
      setRegisteringOfficer(false);
    }
  };

  const filteredIssues = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return issues.filter((issue) => {
      if (filterCategory !== 'ALL' && issue.category !== filterCategory) return false;
      if (filterSeverity !== 'ALL' && issue.severity !== filterSeverity) return false;
      if (filterStatus !== 'ALL' && issue.status !== filterStatus) return false;
      if (
        q &&
        !issue.title?.toLowerCase().includes(q) &&
        !issue.address?.toLowerCase().includes(q) &&
        !issue.citizen?.username?.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [issues, filterCategory, filterSeverity, filterStatus, searchTerm]);

  const navSections = [
    {
      title: 'Administration',
      items: [
        { key: 'console', label: 'Grievance Console', icon: FileSpreadsheet, badge: issues.length },
        {
          key: 'volunteers',
          label: 'Volunteer Approvals',
          icon: ClipboardCheck,
          onClick: () => navigate('/admin/volunteers'),
        },
        { key: 'officers', label: 'Register Officer', icon: UserPlus },
        { key: 'logs', label: 'Audit Trail', icon: History },
        { key: 'stats', label: 'Analytics', icon: BarChart3 },
      ],
    },
  ];

  return (
    <AppShell
      user={user}
      onLogout={logout}
      portalLabel="Admin Suite"
      navSections={navSections}
      activeNavKey={activeTab}
      onNavSelect={setActiveTab}
      headerActions={
        <button
          type="button"
          onClick={() => navigate('/admin/volunteers')}
          className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold px-3.5 py-2 shadow-xs transition"
        >
          <ClipboardCheck className="w-3.5 h-3.5" />
          Volunteer Approvals
        </button>
      }
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Municipal Supervision Console
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Route grievances across departments, onboard officers, and audit citywide performance.
          </p>
        </div>

        <div className="flex lg:hidden flex-wrap gap-1.5 bg-slate-100 border border-slate-200 p-1 rounded-xl self-start">
          {[
            { key: 'console', label: 'Console' },
            { key: 'officers', label: 'Officers' },
            { key: 'logs', label: 'Audit' },
            { key: 'stats', label: 'Analytics' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === tab.key ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Operations Brief */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-teal-700">
            <Activity className="w-3.5 h-3.5" />
            Operations Brief
          </span>
          {briefMetrics ? (
            <p className="text-sm text-slate-700 leading-relaxed max-w-4xl">
              <strong className="font-semibold text-slate-900">{briefMetrics.topDept}</strong>{' '}
              currently carries the largest open backlog ({briefMetrics.maxBacklog} active tickets),
              with highest concentration near{' '}
              <strong className="font-semibold text-slate-900">{briefMetrics.topLocation}</strong>.
              System-wide resolution rate is{' '}
              <strong className="font-semibold text-teal-700">
                {briefMetrics.resolutionRate}%
              </strong>{' '}
              with{' '}
              <strong className="font-semibold text-red-700">{briefMetrics.critical}</strong>{' '}
              unresolved critical alerts.
            </p>
          ) : (
            <p className="text-sm text-slate-500">
              No grievances recorded in the database yet.
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => navigate('/admin/volunteers')}
          className="sm:hidden inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 text-white text-xs font-semibold px-4 py-2.5"
        >
          <ClipboardCheck className="w-4 h-4" />
          Volunteer Approvals
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Open
            </span>
            <Layers className="w-4 h-4 text-sky-600" />
          </div>
          <p className="font-display text-3xl font-bold text-slate-900 mt-2 tabular-nums">
            {stats.summary.pending}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              In Progress
            </span>
            <Clock className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="font-display text-3xl font-bold text-slate-900 mt-2 tabular-nums">
            {stats.summary.inProgress}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              In Review
            </span>
            <SlidersHorizontal className="w-4 h-4 text-amber-600" />
          </div>
          <p className="font-display text-3xl font-bold text-slate-900 mt-2 tabular-nums">
            {stats.summary.pendingApproval}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Resolved
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="font-display text-3xl font-bold text-emerald-700 mt-2 tabular-nums">
            {stats.summary.resolved}
          </p>
        </div>

        <div className="bg-white border border-red-200 rounded-2xl p-4 sm:p-5 shadow-xs col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-red-700">
              Critical
            </span>
            <AlertTriangle className="w-4 h-4 text-red-600" />
          </div>
          <p className="font-display text-3xl font-bold text-red-700 mt-2 tabular-nums">
            {stats.summary.critical}
          </p>
        </div>
      </div>

      {/* TAB 1: GRIEVANCE CONSOLE */}
      {activeTab === 'console' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-5">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <h2 className="text-base font-bold text-slate-900">
              Global Grievances Catalog ({filteredIssues.length})
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search title, street, user..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs text-slate-900 outline-none focus:border-teal-600"
                />
              </div>

              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-700 outline-none focus:border-teal-600"
              >
                <option value="ALL">All Categories</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.short}
                  </option>
                ))}
              </select>

              <select
                value={filterSeverity}
                onChange={(e) => setFilterSeverity(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-700 outline-none focus:border-teal-600"
              >
                <option value="ALL">All Severities</option>
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-700 outline-none focus:border-teal-600"
              >
                <option value="ALL">All Statuses</option>
                <option value="OPEN">Open</option>
                <option value="ASSIGNED">Assigned</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="PENDING_APPROVAL">Pending Verification</option>
                <option value="RESOLVED">Resolved</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Loading global grievances...
            </div>
          ) : (
            <div className="overflow-x-auto -mx-5 px-5">
              <table className="w-full text-left text-sm border-collapse min-w-[780px]">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3 pr-4">Grievance</th>
                    <th className="py-3 px-3">Department</th>
                    <th className="py-3 px-3">Severity</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">Reporter</th>
                    <th className="py-3 px-3">Date</th>
                    <th className="py-3 pl-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredIssues.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-sm text-slate-500">
                        No grievances match the selected filters.
                      </td>
                    </tr>
                  ) : (
                    filteredIssues.map((issue) => (
                      <tr key={issue._id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3.5 pr-4 max-w-xs">
                          <p className="font-semibold text-slate-900 truncate">{issue.title}</p>
                          <p className="text-xs text-slate-500 truncate mt-0.5">
                            {issue.address || 'No address specified'}
                          </p>
                        </td>
                        <td className="py-3.5 px-3">
                          <CategoryPill category={issue.category} />
                        </td>
                        <td className="py-3.5 px-3">
                          <SeverityBadge severity={issue.severity} />
                        </td>
                        <td className="py-3.5 px-3">
                          <StatusBadge status={issue.status} />
                        </td>
                        <td className="py-3.5 px-3 text-xs text-slate-600 font-medium">
                          {issue.citizen?.username || 'Citizen'}
                        </td>
                        <td className="py-3.5 px-3 text-xs text-slate-500 whitespace-nowrap">
                          {formatDate(issue.createdAt)}
                        </td>
                        <td className="py-3.5 pl-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenReassign(issue)}
                              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-teal-700 transition"
                            >
                              Reassign
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingIssue(issue)}
                              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-red-50 hover:border-red-200 text-slate-400 hover:text-red-600 transition"
                              aria-label={`Delete ${issue.title}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: REGISTER OFFICER */}
      {activeTab === 'officers' && (
        <div className="max-w-xl mx-auto bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Register Department Officer</h2>
            <p className="text-xs text-slate-500 mt-1">
              Provision credentials mapped directly to a municipal department queue.
            </p>
          </div>

          <form onSubmit={handleRegisterOfficer} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1.5">Username</label>
              <input
                type="text"
                required
                value={officerForm.username}
                onChange={(e) =>
                  setOfficerForm((prev) => ({ ...prev, username: e.target.value }))
                }
                placeholder="e.g., roads_officer_east"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                Official Email
              </label>
              <input
                type="email"
                required
                value={officerForm.email}
                onChange={(e) => setOfficerForm((prev) => ({ ...prev, email: e.target.value }))}
                placeholder="officer@municipal.gov"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                Initial Password
              </label>
              <div className="relative">
                <input
                  type={showOfficerPassword ? 'text' : 'password'}
                  required
                  value={officerForm.password}
                  onChange={(e) =>
                    setOfficerForm((prev) => ({ ...prev, password: e.target.value }))
                  }
                  placeholder="Minimum 5 characters"
                  className="w-full rounded-xl border border-slate-300 bg-white pl-3.5 pr-10 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
                />
                <button
                  type="button"
                  onClick={() => setShowOfficerPassword((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showOfficerPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                Assigned Department
              </label>
              <select
                value={officerForm.department}
                onChange={(e) =>
                  setOfficerForm((prev) => ({ ...prev, department: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600"
              >
                {CATEGORIES.filter((c) => c.value !== 'OTHER').map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={registeringOfficer}
              className="w-full rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold py-2.5 px-4 shadow-sm transition disabled:opacity-50"
            >
              {registeringOfficer ? 'Provisioning Account...' : 'Create Officer Account'}
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: SYSTEM AUDIT LOGS */}
      {activeTab === 'logs' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
          <div>
            <h2 className="text-base font-bold text-slate-900">Administrative Audit Trail</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Immutable ledger of category reassignments, officer onboarding, and status actions.
            </p>
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm text-slate-500">Loading audit logs...</div>
          ) : auditLogs.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No administrative audit entries recorded yet.
            </div>
          ) : (
            <div className="space-y-3">
              {auditLogs.map((log) => (
                <div
                  key={log._id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-md border ${
                          log.actionType === 'ISSUE_REASSIGNED'
                            ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                            : log.actionType === 'OFFICER_CREATED'
                            ? 'bg-teal-50 text-teal-700 border-teal-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}
                      >
                        {log.actionType}
                      </span>
                      <span className="text-xs text-slate-400">
                        {formatDateTime(log.timestamp)}
                      </span>
                    </div>
                    <p className="text-sm text-slate-800 font-medium">{log.details}</p>
                  </div>
                  <div className="text-xs text-slate-500 md:border-l border-slate-200 md:pl-4 md:min-w-[180px]">
                    Actor:{' '}
                    <span className="font-semibold text-slate-800">
                      @{log.performedBy?.username || 'system'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: ANALYTICS */}
      {activeTab === 'stats' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col h-[340px]">
              <h3 className="text-sm font-bold text-slate-900 mb-4">
                Unresolved Backlog by Department
              </h3>
              <div className="flex-1 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.categoryBacklog}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="category" stroke="#64748b" fontSize={11} tickLine={false} />
                    <YAxis
                      stroke="#64748b"
                      fontSize={11}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        borderColor: '#e2e8f0',
                        borderRadius: '10px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" fill="#0f766e" radius={[6, 6, 0, 0]} name="Open Tickets" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col h-[340px]">
              <h3 className="text-sm font-bold text-slate-900 mb-4">Resolution Status Mix</h3>
              <div className="flex-1 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={stats.statusBreakdown}
                      cx="50%"
                      cy="46%"
                      labelLine={false}
                      label={({ name, percent }) =>
                        percent > 0 ? `${name}: ${(percent * 100).toFixed(0)}%` : ''
                      }
                      outerRadius={82}
                      dataKey="value"
                    >
                      {stats.statusBreakdown.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        borderColor: '#e2e8f0',
                        borderRadius: '10px',
                        fontSize: '12px',
                      }}
                    />
                    <Legend verticalAlign="bottom" height={32} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-red-600" />
                Hotspot Locations (Unresolved)
              </h3>
              {stats.geographicClusters?.length > 0 ? (
                <div className="space-y-2.5">
                  {stats.geographicClusters.map((cluster, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 gap-3"
                    >
                      <span className="text-xs font-medium text-slate-700 truncate">
                        {cluster.address}
                      </span>
                      <span className="shrink-0 text-xs font-semibold px-2.5 py-0.5 rounded-md bg-red-50 text-red-700 border border-red-200">
                        {cluster.count} active
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">No unresolved hotspot clusters.</p>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900 mb-4">Top Citizen Volunteers</h3>
              {stats.topVolunteers?.length > 0 ? (
                <div className="space-y-2.5">
                  {stats.topVolunteers.map((vol, idx) => (
                    <div
                      key={vol._id}
                      className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5"
                    >
                      <span className="text-xs font-semibold text-slate-800">
                        <span className="text-slate-400 mr-2">#{idx + 1}</span>
                        {vol.username}
                      </span>
                      <span className="text-xs font-bold text-teal-700 tabular-nums">
                        {vol.points} pts
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">No volunteer points recorded yet.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* REASSIGN MODAL */}
      {reassigningIssue && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 w-full max-w-md shadow-xl space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Reassign Grievance</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Update department routing, priority level, or status.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReassigningIssue(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveReassign} className="space-y-4">
              <div>
                <span className="text-xs font-semibold text-slate-500 block mb-1">Ticket</span>
                <p className="text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 truncate">
                  {reassigningIssue.title}
                </p>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                  Department Pipeline
                </label>
                <select
                  value={reassignForm.category}
                  onChange={(e) =>
                    setReassignForm((prev) => ({ ...prev, category: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                  Severity Level
                </label>
                <select
                  value={reassignForm.severity}
                  onChange={(e) =>
                    setReassignForm((prev) => ({ ...prev, severity: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Critical">Critical</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                  Ticket Status
                </label>
                <select
                  value={reassignForm.status}
                  onChange={(e) =>
                    setReassignForm((prev) => ({ ...prev, status: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600"
                >
                  <option value="OPEN">Open</option>
                  <option value="ASSIGNED">Assigned</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="PENDING_APPROVAL">Pending Verification</option>
                  <option value="RESOLVED">Resolved</option>
                </select>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="submit"
                  disabled={savingReassign}
                  className="flex-1 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold py-2.5 transition disabled:opacity-50"
                >
                  {savingReassign ? 'Saving...' : 'Save Changes'}
                </button>
                <button
                  type="button"
                  onClick={() => setReassigningIssue(null)}
                  className="flex-1 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold py-2.5 transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deletingIssue && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 w-full max-w-sm shadow-xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">Delete Grievance?</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              This will permanently remove{' '}
              <strong className="text-slate-900">{deletingIssue.title}</strong> from the municipal
              database.
            </p>
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="flex-1 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold py-2.5 transition disabled:opacity-50"
              >
                {isDeleting ? 'Deleting...' : 'Delete'}
              </button>
              <button
                type="button"
                onClick={() => setDeletingIssue(null)}
                className="flex-1 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold py-2.5 transition"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
};

export default AdminDashboard;
