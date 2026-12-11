import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Clock,
  Layers,
  MapPin,
  Search,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import api from '../../services/api';
import { mapAttribution, mapTileUrl } from '../../config/map';
import AppShell from '../../components/AppShell';
import ImageLightbox from '../../components/ImageLightbox';
import { ProgressStepper, SeverityBadge, StatusBadge } from '../../components/StatusBadge';
import { formatDate, getCategoryLabel, getSeverityStyle } from '../../utils/civicHelpers';

const getMarkerIcon = (color) =>
  L.divIcon({
    html: `<span style="background-color:${color};width:14px;height:14px;display:block;border-radius:9999px;border:2px solid #ffffff;box-shadow:0 2px 6px rgba(15,23,42,0.35);"></span>`,
    className: 'civic-officer-pin',
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });

const OfficerDashboard = () => {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('FEED');
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [lightboxImage, setLightboxImage] = useState(null);

  useEffect(() => {
    const fetchIssues = async () => {
      try {
        setLoading(true);
        const response = await api.get('/issues/dept');
        if (response.data.success) {
          const normalized = response.data.data.map((issue) => ({
            ...issue,
            id: issue._id,
            latitude: issue.location?.coordinates?.[1] ?? 17.385,
            longitude: issue.location?.coordinates?.[0] ?? 78.4867,
          }));
          setIssues(normalized);
        }
      } catch (error) {
        console.error('Failed to load department issues:', error);
        toast.error(error.response?.data?.message || 'Failed to load department backlog.');
      } finally {
        setLoading(false);
      }
    };

    if (user?.role === 'DEPT_OFFICER') {
      fetchIssues();
    }
  }, [user]);

  const stats = useMemo(
    () => ({
      total: issues.length,
      pending: issues.filter((i) => i.status === 'OPEN').length,
      inProgress: issues.filter((i) => i.status === 'ASSIGNED' || i.status === 'IN_PROGRESS')
        .length,
      resolved: issues.filter((i) => i.status === 'RESOLVED').length,
      pendingApproval: issues.filter((i) => i.status === 'PENDING_APPROVAL').length,
      critical: issues.filter((i) => i.severity === 'Critical' && i.status !== 'RESOLVED').length,
    }),
    [issues]
  );

  const statusChartData = [
    { name: 'Open', count: stats.pending },
    { name: 'Assigned', count: stats.inProgress },
    { name: 'In Review', count: stats.pendingApproval },
    { name: 'Resolved', count: stats.resolved },
  ];

  const severityChartData = [
    { name: 'Low', count: issues.filter((i) => i.severity === 'Low').length },
    { name: 'Medium', count: issues.filter((i) => i.severity === 'Medium').length },
    { name: 'High', count: issues.filter((i) => i.severity === 'High').length },
    { name: 'Critical', count: issues.filter((i) => i.severity === 'Critical').length },
  ];

  const filteredIssues = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return issues.filter((i) => {
      if (statusFilter && i.status !== statusFilter) return false;
      if (severityFilter && i.severity !== severityFilter) return false;
      if (
        q &&
        !i.title?.toLowerCase().includes(q) &&
        !i.description?.toLowerCase().includes(q) &&
        !i.address?.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [issues, statusFilter, severityFilter, searchTerm]);

  const mapCenter = useMemo(() => {
    if (filteredIssues.length > 0) {
      return [filteredIssues[0].latitude, filteredIssues[0].longitude];
    }
    return [17.385, 78.4867];
  }, [filteredIssues]);

  const departmentTitle =
    user?.department && user.department !== 'NONE'
      ? `${getCategoryLabel(user.department)} Queue`
      : 'Department Officer Portal';

  const navSections = [
    {
      title: 'Directorate',
      items: [
        { key: 'FEED', label: 'Backlog Queue', icon: ClipboardList, badge: stats.pending },
        { key: 'MAP', label: 'Department Map', icon: MapPin },
        { key: 'STATS', label: 'Analytics', icon: BarChart3 },
      ],
    },
  ];

  return (
    <AppShell
      user={user}
      onLogout={logout}
      portalLabel="Officer Portal"
      navSections={navSections}
      activeNavKey={activeTab}
      onNavSelect={setActiveTab}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            {departmentTitle}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Review assigned complaints, inspect field photos, and submit verified resolutions.
          </p>
        </div>

        <div className="flex lg:hidden gap-1.5 bg-slate-100 border border-slate-200 p-1 rounded-xl self-start">
          {[
            { key: 'FEED', label: 'Queue' },
            { key: 'MAP', label: 'Map' },
            { key: 'STATS', label: 'Analytics' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === tab.key
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Open Backlog
            </span>
            <Layers className="w-4 h-4 text-sky-700" />
          </div>
          <p className="font-display text-3xl font-bold text-slate-900 mt-2.5 tabular-nums">
            {stats.pending}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              In Progress
            </span>
            <Clock className="w-4 h-4 text-indigo-700" />
          </div>
          <p className="font-display text-3xl font-bold text-slate-900 mt-2.5 tabular-nums">
            {stats.inProgress}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Awaiting Citizen
            </span>
            <CheckCircle2 className="w-4 h-4 text-teal-700" />
          </div>
          <p className="font-display text-3xl font-bold text-slate-900 mt-2.5 tabular-nums">
            {stats.pendingApproval}
          </p>
        </div>

        <div className="bg-white border border-red-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-red-700">
              Critical Alerts
            </span>
            <AlertTriangle className="w-4 h-4 text-red-600" />
          </div>
          <p className="font-display text-3xl font-bold text-red-700 mt-2.5 tabular-nums">
            {stats.critical}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-sm font-medium text-slate-500">
          Loading department backlog...
        </div>
      ) : (
        <>
          {activeTab === 'FEED' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-5">
              {/* Filter Bar */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-center pb-4 border-b border-slate-200">
                <div className="relative md:col-span-2">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search title, description, or address..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-teal-600"
                  />
                </div>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-700 outline-none focus:border-teal-600"
                >
                  <option value="">All Statuses</option>
                  <option value="OPEN">Open</option>
                  <option value="ASSIGNED">Assigned</option>
                  <option value="PENDING_APPROVAL">Pending Verification</option>
                  <option value="RESOLVED">Resolved</option>
                </select>

                <select
                  value={severityFilter}
                  onChange={(e) => setSeverityFilter(e.target.value)}
                  className="px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-700 outline-none focus:border-teal-600"
                >
                  <option value="">All Severities</option>
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Critical">Critical</option>
                </select>
              </div>

              {filteredIssues.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  No department grievances match your active filters.
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredIssues.map((issue) => (
                    <article
                      key={issue.id}
                      className="border border-slate-200 rounded-2xl p-5 hover:border-slate-300 transition flex flex-col lg:flex-row justify-between gap-5"
                    >
                      <div className="space-y-2.5 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <SeverityBadge severity={issue.severity} />
                          <StatusBadge status={issue.status} />
                          <span className="text-xs text-slate-400">
                            {formatDate(issue.createdAt)}
                          </span>
                        </div>

                        <h3 className="text-lg font-bold text-slate-900">{issue.title}</h3>
                        <p className="text-sm text-slate-600 line-clamp-2">{issue.description}</p>
                        <p className="text-xs text-slate-500 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>
                            {issue.address} • Reported by{' '}
                            <strong className="font-semibold text-slate-700">
                              {issue.citizen?.username || 'Citizen'}
                            </strong>
                          </span>
                        </p>

                        {issue.photo && (
                          <button
                            type="button"
                            onClick={() =>
                              setLightboxImage({ src: issue.photo, title: issue.title })
                            }
                            className="inline-flex items-center gap-2 text-xs font-semibold text-teal-700 hover:underline pt-1"
                          >
                            View Citizen Evidence Photo
                          </button>
                        )}

                        <ProgressStepper status={issue.status} />
                      </div>

                      <div className="flex items-center lg:border-l border-slate-200 lg:pl-5 pt-3 lg:pt-0 border-t lg:border-t-0 justify-end">
                        {issue.status !== 'RESOLVED' && issue.status !== 'PENDING_APPROVAL' ? (
                          <button
                            type="button"
                            onClick={() => navigate(`/officer/resolve/${issue.id}`)}
                            className="w-full lg:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold px-4 py-2.5 shadow-xs transition"
                          >
                            <span>Resolve Issue</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <span className="text-xs font-medium text-slate-500">
                            {issue.status === 'PENDING_APPROVAL'
                              ? 'Awaiting citizen verification'
                              : 'Verified & closed'}
                          </span>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'MAP' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Department Geographical Distribution
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Click any marker to inspect ticket details or launch the resolution workspace.
                </p>
              </div>
              <div className="h-[480px] w-full rounded-xl overflow-hidden border border-slate-200">
                <MapContainer center={mapCenter} zoom={12} style={{ height: '100%', width: '100%' }}>
                  <TileLayer url={mapTileUrl} attribution={mapAttribution} />
                  {filteredIssues.map((issue) => {
                    const markerColor =
                      issue.status === 'RESOLVED'
                        ? '#059669'
                        : getSeverityStyle(issue.severity).markerColor;
                    return (
                      <Marker
                        key={issue.id}
                        position={[issue.latitude, issue.longitude]}
                        icon={getMarkerIcon(markerColor)}
                      >
                        <Popup>
                          <div className="p-1.5 max-w-[230px] font-sans space-y-1.5">
                            <span
                              className="text-[10px] uppercase font-bold text-white px-2 py-0.5 rounded"
                              style={{ backgroundColor: markerColor }}
                            >
                              {issue.severity}
                            </span>
                            <h4 className="font-bold text-xs text-slate-900">{issue.title}</h4>
                            <p className="text-[11px] text-slate-600 line-clamp-2">
                              {issue.description}
                            </p>
                            <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
                              <span className="font-semibold text-slate-700">{issue.status}</span>
                              {issue.status !== 'RESOLVED' &&
                                issue.status !== 'PENDING_APPROVAL' && (
                                  <button
                                    type="button"
                                    onClick={() => navigate(`/officer/resolve/${issue.id}`)}
                                    className="text-teal-700 font-bold hover:underline"
                                  >
                                    Resolve →
                                  </button>
                                )}
                            </div>
                          </div>
                        </Popup>
                      </Marker>
                    );
                  })}
                </MapContainer>
              </div>
            </div>
          )}

          {activeTab === 'STATS' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
                <h3 className="text-sm font-bold text-slate-900 mb-4">
                  Grievances by Operational Status
                </h3>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={statusChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="name" stroke="#64748b" fontSize={12} tickLine={false} />
                      <YAxis
                        stroke="#64748b"
                        fontSize={12}
                        tickLine={false}
                        allowDecimals={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#ffffff',
                          borderColor: '#e2e8f0',
                          borderRadius: '10px',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="count" fill="#0f766e" radius={[6, 6, 0, 0]} name="Issues" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
                <h3 className="text-sm font-bold text-slate-900 mb-4">
                  Grievances by Severity Level
                </h3>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={severityChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="name" stroke="#64748b" fontSize={12} tickLine={false} />
                      <YAxis
                        stroke="#64748b"
                        fontSize={12}
                        tickLine={false}
                        allowDecimals={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#ffffff',
                          borderColor: '#e2e8f0',
                          borderRadius: '10px',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="count" fill="#ea580c" radius={[6, 6, 0, 0]} name="Issues" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      <ImageLightbox
        src={lightboxImage?.src}
        title={lightboxImage?.title}
        onClose={() => setLightboxImage(null)}
      />
    </AppShell>
  );
};

export default OfficerDashboard;
