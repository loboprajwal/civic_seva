import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Award,
  CheckCircle2,
  ClipboardList,
  Clock,
  FilePlus2,
  FileText,
  HandHeart,
  LayoutDashboard,
  MapPin,
  Search,
  ThumbsDown,
  ThumbsUp,
  Trophy,
  Upload,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import api from '../../services/api';
import { mapAttribution, mapTileUrl } from '../../config/map';
import AppShell from '../../components/AppShell';
import ImageLightbox from '../../components/ImageLightbox';
import {
  CategoryPill,
  ProgressStepper,
  SeverityBadge,
  StatusBadge,
} from '../../components/StatusBadge';
import {
  CATEGORIES,
  formatCountdown,
  formatDate,
  formatDateTime,
  getBadgeDetails,
  getSeverityStyle,
} from '../../utils/civicHelpers';

const getMarkerIcon = (color, isUser = false) =>
  L.divIcon({
    html: isUser
      ? `<span style="background-color:${color};width:14px;height:14px;display:block;border-radius:9999px;border:3px solid #ffffff;box-shadow:0 0 0 3px rgba(15,118,110,0.3),0 2px 6px rgba(0,0,0,0.25);"></span>`
      : `<span style="background-color:${color};width:14px;height:14px;display:block;border-radius:9999px;border:2px solid #ffffff;box-shadow:0 2px 6px rgba(15,23,42,0.35);"></span>`,
    className: 'civic-map-pin',
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });

const CitizenDashboard = () => {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const feedRef = useRef(null);

  const [activeTab, setActiveTab] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [proximityOnly, setProximityOnly] = useState(true);

  const [timeLeft, setTimeLeft] = useState(0);
  const [activeDeadline, setActiveDeadline] = useState(null);

  const [complaints, setComplaints] = useState([]);
  const [stats, setStats] = useState({ reportedCount: 0, activeTasksCount: 0 });
  const [notifications, setNotifications] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [leaderboardChartData, setLeaderboardChartData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userLocation, setUserLocation] = useState({ lat: 17.385, lng: 78.4867 });
  const [locationEnabled, setLocationEnabled] = useState(false);

  const [resolvingIssueId, setResolvingIssueId] = useState(null);
  const [resolutionDescription, setResolutionDescription] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [resolutionProof, setResolutionProof] = useState('');
  const [submittingResolution, setSubmittingResolution] = useState(false);
  const [lightboxImage, setLightboxImage] = useState(null);

  const normalizeIssue = (issue) => ({
    ...issue,
    id: issue._id,
    latitude: issue.location?.coordinates?.[1] ?? 17.385,
    longitude: issue.location?.coordinates?.[0] ?? 78.4867,
    upvoteIds: Array.isArray(issue.upvotes) ? issue.upvotes : [],
    downvoteIds: Array.isArray(issue.downvotes) ? issue.downvotes : [],
    upvotesCount: Array.isArray(issue.upvotes) ? issue.upvotes.length : 0,
    downvotesCount: Array.isArray(issue.downvotes) ? issue.downvotes.length : 0,
  });

  const fetchDashboardData = async (lat = null, lng = null, useRadius = proximityOnly) => {
    try {
      const params = {};
      if (useRadius && lat && lng) {
        params.lat = lat;
        params.lng = lng;
        params.distance = 5000;
      }

      const [issuesRes, statsRes, notificationsRes, leaderboardRes] = await Promise.all([
        api.get('/issues', { params }),
        api.get('/issues/stats'),
        api.get('/notifications'),
        api.get('/leaderboard/citizens'),
      ]);

      if (issuesRes.data.success) {
        setComplaints(issuesRes.data.data.map(normalizeIssue));
      }

      if (statsRes.data.success) {
        setStats({
          reportedCount: statsRes.data.stats.userStats.reportedCount || 0,
          activeTasksCount: statsRes.data.stats.userStats.activeTasksCount || 0,
        });
      }

      if (notificationsRes.data.success) {
        setNotifications(notificationsRes.data.data);
      }

      if (leaderboardRes.data.success) {
        const topList = leaderboardRes.data.data;
        setLeaderboard(topList);

        const podium = [];
        if (topList[1]) podium.push({ ...topList[1], rank: 2, fill: '#94a3b8' });
        if (topList[0]) podium.push({ ...topList[0], rank: 1, fill: '#0f766e' });
        if (topList[2]) podium.push({ ...topList[2], rank: 3, fill: '#d97706' });
        setLeaderboardChartData(podium);
      }
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err);
      toast.error('Could not refresh dashboard data. Check your connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setUserLocation({ lat: latitude, lng: longitude });
          setLocationEnabled(true);
          fetchDashboardData(latitude, longitude, true);
        },
        () => {
          setProximityOnly(false);
          fetchDashboardData(null, null, false);
        }
      );
    } else {
      setProximityOnly(false);
      fetchDashboardData(null, null, false);
    }
  }, [user]);

  const handleToggleProximity = (nextProximity) => {
    setProximityOnly(nextProximity);
    if (nextProximity && locationEnabled) {
      fetchDashboardData(userLocation.lat, userLocation.lng, true);
    } else {
      fetchDashboardData(null, null, false);
    }
  };

  useEffect(() => {
    const activeTasks = complaints.filter(
      (c) =>
        (c.assignedUser === user?._id || c.assignedUser?._id === user?._id) &&
        c.status === 'ASSIGNED' &&
        c.communityDeadline
    );

    if (activeTasks.length > 0) {
      const sorted = [...activeTasks].sort(
        (a, b) => new Date(a.communityDeadline) - new Date(b.communityDeadline)
      );
      setActiveDeadline(new Date(sorted[0].communityDeadline));
    } else {
      setActiveDeadline(null);
    }
  }, [complaints, user]);

  useEffect(() => {
    if (!activeDeadline) {
      setTimeLeft(0);
      return;
    }
    const updateTimer = () => {
      const diff = Math.floor((activeDeadline.getTime() - Date.now()) / 1000);
      setTimeLeft(diff > 0 ? diff : 0);
    };
    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [activeDeadline]);

  const handleVote = async (issueId, voteType) => {
    try {
      const res = await api.put(`/issues/${issueId}/vote`, { voteType });
      if (res.data.success) {
        const { upvotes, downvotes } = res.data.data;
        setComplaints((prev) =>
          prev.map((c) =>
            c.id === issueId
              ? {
                  ...c,
                  upvoteIds: upvotes,
                  downvoteIds: downvotes,
                  upvotesCount: upvotes.length,
                  downvotesCount: downvotes.length,
                }
              : c
          )
        );
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to record vote.');
    }
  };

  const handleVolunteer = async (issueId) => {
    try {
      const response = await api.post(`/volunteer/request/${issueId}`);
      if (response.data.success) {
        toast.success(
          'Volunteer request submitted. Once approved by an administrator, it will appear under My Assignments.'
        );
        fetchDashboardData(userLocation.lat, userLocation.lng, proximityOnly && locationEnabled);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit volunteer request.');
    }
  };

  const handleResolveSubmit = async (e, issueId) => {
    e.preventDefault();
    if (!resolutionDescription.trim() || !resolutionProof) {
      toast.error('Please include both a resolution summary and photo proof.');
      return;
    }

    setSubmittingResolution(true);
    try {
      const response = await api.put(`/issues/${issueId}/resolve`, {
        resolutionDescription,
        resolutionNotes,
        resolutionProof,
      });

      if (response.data.success) {
        toast.success('Resolution proof submitted to the reporter for verification.');
        setResolvingIssueId(null);
        setResolutionDescription('');
        setResolutionNotes('');
        setResolutionProof('');
        fetchDashboardData(userLocation.lat, userLocation.lng, proximityOnly && locationEnabled);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit resolution.');
    } finally {
      setSubmittingResolution(false);
    }
  };

  const handleResolutionPhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Photo must be smaller than 5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => setResolutionProof(reader.result);
    reader.readAsDataURL(file);
  };

  const handleApproveResolution = async (issueId) => {
    try {
      const response = await api.put(`/issues/${issueId}/approve`);
      if (response.data.success) {
        toast.success('Resolution verified and closed. Reward points have been credited.');
        fetchDashboardData(userLocation.lat, userLocation.lng, proximityOnly && locationEnabled);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to approve resolution.');
    }
  };

  const handleMarkAsRead = async (notificationId) => {
    try {
      const response = await api.put(`/notifications/${notificationId}/read`);
      if (response.data.success) {
        setNotifications((prev) =>
          prev.map((n) => (n._id === notificationId ? { ...n, isRead: true } : n))
        );
      }
    } catch (err) {
      console.error('Failed to mark read:', err);
    }
  };

  const handleTabChange = (tabName) => {
    setActiveTab(tabName);
    setTimeout(() => {
      feedRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const filteredComplaints = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return complaints.filter((c) => {
      if (activeTab === 'MY_REPORTS' && c.citizen !== user?._id && c.citizen?._id !== user?._id) {
        return false;
      }
      if (
        activeTab === 'MY_TASKS' &&
        c.assignedUser !== user?._id &&
        c.assignedUser?._id !== user?._id
      ) {
        return false;
      }
      if (categoryFilter !== 'ALL' && c.category !== categoryFilter) return false;
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (
        q &&
        !c.title?.toLowerCase().includes(q) &&
        !c.description?.toLowerCase().includes(q) &&
        !c.address?.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [complaints, activeTab, categoryFilter, statusFilter, searchQuery, user]);

  const badge = getBadgeDetails(user?.points ?? 0);

  const navSections = [
    {
      title: 'Workspace',
      items: [
        { key: 'ALL', label: 'Overview & Feed', icon: LayoutDashboard },
        {
          key: 'REPORT',
          label: 'Report Grievance',
          icon: FilePlus2,
          onClick: () => navigate('/report'),
        },
      ],
    },
    {
      title: 'My Activity',
      items: [
        {
          key: 'MY_REPORTS',
          label: 'Reported By Me',
          icon: FileText,
          badge: stats.reportedCount,
        },
        {
          key: 'MY_TASKS',
          label: 'My Assignments',
          icon: ClipboardList,
          badge: stats.activeTasksCount,
        },
      ],
    },
  ];

  return (
    <AppShell
      user={user}
      onLogout={logout}
      portalLabel="Citizen Portal"
      navSections={navSections}
      activeNavKey={activeTab}
      onNavSelect={handleTabChange}
      notifications={notifications}
      onMarkNotificationRead={handleMarkAsRead}
      headerActions={
        <button
          type="button"
          onClick={() => navigate('/report')}
          className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold px-3.5 py-2 shadow-xs transition"
        >
          <FilePlus2 className="w-3.5 h-3.5" />
          Report Issue
        </button>
      }
    >
      {/* Page Title & Mobile Primary CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Neighborhood Overview
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Monitor local civic tickets, validate completed work, or volunteer to resolve issues.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/report')}
          className="sm:hidden inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold px-4 py-2.5 shadow-sm transition"
        >
          <FilePlus2 className="w-4 h-4" />
          Report New Issue
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Civic Score
            </span>
            <Award className="w-4 h-4 text-teal-700" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-1.5">
            <span className="font-display text-3xl font-bold text-slate-900 tabular-nums">
              {user?.points ?? 0}
            </span>
            <span className="text-xs font-medium text-slate-500">pts</span>
          </div>
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold border mt-3 ${badge.badgeClass}`}
          >
            {badge.name}
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              My Reports
            </span>
            <FileText className="w-4 h-4 text-sky-700" />
          </div>
          <p className="font-display text-3xl font-bold text-slate-900 mt-2.5 tabular-nums">
            {stats.reportedCount}
          </p>
          <p className="text-xs text-slate-500 mt-2">Submitted for municipal action</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Active Assignments
            </span>
            <HandHeart className="w-4 h-4 text-indigo-700" />
          </div>
          <p className="font-display text-3xl font-bold text-slate-900 mt-2.5 tabular-nums">
            {stats.activeTasksCount}
          </p>
          <p className="text-xs text-slate-500 mt-2">Volunteer tasks in progress</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Next SLA Deadline
            </span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p
            className={`font-mono text-xl font-semibold mt-3 tabular-nums ${
              activeDeadline ? 'text-teal-700' : 'text-slate-400'
            }`}
          >
            {activeDeadline ? formatCountdown(timeLeft) : '--h : --m : --s'}
          </p>
          <p className="text-xs text-slate-500 mt-2">
            {activeDeadline ? 'Time left on earliest assignment' : 'No active assignment timer'}
          </p>
        </div>
      </div>

      {/* Map + Leaderboard Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Proximity Map */}
        <div className="xl:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-teal-700" />
                Live Grievance Map
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {proximityOnly && locationEnabled
                  ? 'Showing tickets within a 5 km radius of your location'
                  : 'Showing all reported civic tickets'}
              </p>
            </div>

            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 self-start">
              <button
                type="button"
                disabled={!locationEnabled}
                onClick={() => handleToggleProximity(true)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition disabled:opacity-40 ${
                  proximityOnly && locationEnabled
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                5 km Nearby
              </button>
              <button
                type="button"
                onClick={() => handleToggleProximity(false)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                  !proximityOnly || !locationEnabled
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All City
              </button>
            </div>
          </div>

          <div className="h-80 w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
            <MapContainer
              key={`${userLocation.lat}-${userLocation.lng}`}
              center={[userLocation.lat, userLocation.lng]}
              zoom={13}
              style={{ height: '100%', width: '100%' }}
            >
              <TileLayer url={mapTileUrl} attribution={mapAttribution} />

              <Marker
                position={[userLocation.lat, userLocation.lng]}
                icon={getMarkerIcon('#0f766e', true)}
              >
                <Popup>
                  <div className="p-1 text-xs font-semibold text-slate-900">
                    Your location {locationEnabled ? '(GPS)' : '(Default)'}
                  </div>
                </Popup>
              </Marker>

              {filteredComplaints.map((c) => {
                const markerColor =
                  c.status === 'RESOLVED' ? '#059669' : getSeverityStyle(c.severity).markerColor;
                return (
                  <Marker
                    key={c.id}
                    position={[c.latitude, c.longitude]}
                    icon={getMarkerIcon(markerColor)}
                  >
                    <Popup>
                      <div className="p-1.5 max-w-[230px] font-sans space-y-1.5">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="text-[10px] uppercase font-bold text-white px-2 py-0.5 rounded"
                            style={{ backgroundColor: markerColor }}
                          >
                            {c.category} • {c.severity}
                          </span>
                        </div>
                        <h4 className="font-bold text-xs text-slate-900 leading-snug">{c.title}</h4>
                        <p className="text-[11px] text-slate-600 line-clamp-2">{c.description}</p>
                        <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                          <span className="font-semibold text-slate-700">{c.status}</span>
                          <span className="font-semibold text-teal-700">▲ {c.upvotesCount}</span>
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                );
              })}
            </MapContainer>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-600" /> Critical
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-orange-500" /> High
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Medium
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" /> Resolved
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-teal-700 ring-2 ring-teal-200" /> You
            </span>
          </div>
        </div>

        {/* Community Leaderboard */}
        <div className="xl:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-600" />
                Top Contributors
              </h2>
              <span className="text-[11px] font-medium text-slate-400">All time</span>
            </div>

            {leaderboard.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">
                No contributor rankings available yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {leaderboard.slice(0, 4).map((item, idx) => (
                  <div
                    key={item._id || idx}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200/70"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                          idx === 0
                            ? 'bg-amber-100 text-amber-800 border border-amber-200'
                            : idx === 1
                            ? 'bg-slate-200 text-slate-700'
                            : 'bg-white text-slate-600 border border-slate-200'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          {item.username}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {getBadgeDetails(item.points).name}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-teal-700 tabular-nums shrink-0 ml-2">
                      {item.points} pts
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {leaderboardChartData.length > 0 && (
            <div className="h-32 w-full pt-4 mt-4 border-t border-slate-200">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={leaderboardChartData} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
                  <XAxis
                    dataKey="username"
                    stroke="#64748b"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#e2e8f0',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                    cursor={{ fill: '#f1f5f9' }}
                  />
                  <Bar dataKey="points" radius={[6, 6, 0, 0]}>
                    {leaderboardChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Grievance Feed */}
      <section ref={feedRef} className="space-y-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div className="flex flex-wrap gap-2">
              {[
                { key: 'ALL', label: 'All Grievances' },
                { key: 'MY_REPORTS', label: 'My Reports' },
                { key: 'MY_TASKS', label: 'My Assignments' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                    activeTab === tab.key
                      ? 'bg-teal-700 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 lg:w-auto">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search title or street..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-teal-600"
                />
              </div>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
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
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-700 outline-none focus:border-teal-600"
              >
                <option value="ALL">All Statuses</option>
                <option value="OPEN">Open</option>
                <option value="ASSIGNED">Assigned</option>
                <option value="PENDING_APPROVAL">Pending Verification</option>
                <option value="RESOLVED">Resolved</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm font-medium text-slate-500">
              Loading civic reports...
            </div>
          ) : filteredComplaints.length === 0 ? (
            <div className="py-14 px-4 text-center">
              <MapPin className="w-8 h-8 text-slate-300 mx-auto mb-2.5" />
              <p className="text-sm font-semibold text-slate-700">
                No grievances match your current view
              </p>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                {proximityOnly && locationEnabled
                  ? 'Try switching the map above to "All City" or submit a new civic report.'
                  : 'Adjust your filters or submit a new civic report to get started.'}
              </p>
              <div className="mt-4 flex justify-center gap-2.5">
                {proximityOnly && locationEnabled && (
                  <button
                    type="button"
                    onClick={() => handleToggleProximity(false)}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition"
                  >
                    Show All City Issues
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => navigate('/report')}
                  className="px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-xs font-semibold text-white transition"
                >
                  Report an Issue
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredComplaints.map((c) => {
                const isReporter = c.citizen === user?._id || c.citizen?._id === user?._id;
                const isAssignee =
                  c.assignedUser === user?._id || c.assignedUser?._id === user?._id;
                const upvotedByMe = c.upvoteIds.includes(user?._id);
                const downvotedByMe = c.downvoteIds.includes(user?._id);

                return (
                  <article
                    key={c.id}
                    className="border border-slate-200 rounded-2xl p-5 hover:border-slate-300 transition bg-white flex flex-col lg:flex-row gap-5"
                  >
                    <div className="flex-1 min-w-0 space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <CategoryPill category={c.category} />
                        <SeverityBadge severity={c.severity} />
                        <StatusBadge status={c.status} />
                        {c.status === 'ASSIGNED' && c.communityDeadline && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-medium bg-red-50 text-red-700 border border-red-200">
                            <Clock className="w-3 h-3" />
                            Due {formatDateTime(c.communityDeadline)}
                          </span>
                        )}
                      </div>

                      <div>
                        <h3 className="text-lg font-bold text-slate-900 leading-snug">{c.title}</h3>
                        <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                          {c.description}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          {c.address}
                        </span>
                        <span>
                          Reported by{' '}
                          <strong className="font-semibold text-slate-700">
                            {c.citizen?.username || 'Citizen'}
                          </strong>
                        </span>
                        {c.createdAt && <span>{formatDate(c.createdAt)}</span>}
                      </div>

                      {c.photo && (
                        <button
                          type="button"
                          onClick={() => setLightboxImage({ src: c.photo, title: c.title })}
                          className="group relative inline-flex items-center gap-2.5 p-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 transition text-left"
                        >
                          <img
                            src={c.photo}
                            alt="Reported evidence"
                            className="w-12 h-12 rounded-lg object-cover border border-slate-200"
                          />
                          <div className="pr-2">
                            <p className="text-xs font-semibold text-slate-800">
                              Citizen Evidence Photo
                            </p>
                            <p className="text-[11px] text-teal-700 group-hover:underline">
                              Click to inspect full image
                            </p>
                          </div>
                        </button>
                      )}

                      {/* Resolution pending verification */}
                      {c.status === 'PENDING_APPROVAL' && (
                        <div className="rounded-xl bg-teal-50/70 border border-teal-200 p-4 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-teal-900">
                              Resolution Submitted — Verification Needed
                            </span>
                          </div>
                          <p className="text-sm text-slate-700">{c.resolutionDescription}</p>
                          {c.resolutionNotes && (
                            <p className="text-xs text-slate-500">Notes: {c.resolutionNotes}</p>
                          )}
                          {c.resolutionProof && (
                            <button
                              type="button"
                              onClick={() =>
                                setLightboxImage({
                                  src: c.resolutionProof,
                                  title: `Resolution Proof — ${c.title}`,
                                })
                              }
                              className="block w-44 h-28 rounded-lg overflow-hidden border border-teal-200 bg-white hover:opacity-90 transition"
                            >
                              <img
                                src={c.resolutionProof}
                                alt="Resolution proof"
                                className="w-full h-full object-cover"
                              />
                            </button>
                          )}
                          {isReporter && (
                            <button
                              type="button"
                              onClick={() => handleApproveResolution(c.id)}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold px-4 py-2 transition"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              Approve Resolution & Close Issue
                            </button>
                          )}
                        </div>
                      )}

                      {/* Assigned volunteer resolution submission */}
                      {c.status === 'ASSIGNED' && isAssignee && (
                        <div className="pt-1">
                          {resolvingIssueId === c.id ? (
                            <form
                              onSubmit={(e) => handleResolveSubmit(e, c.id)}
                              className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3.5 max-w-xl"
                            >
                              <p className="text-xs font-bold text-slate-900">
                                Submit Volunteer Resolution Proof
                              </p>
                              <div>
                                <label className="text-xs font-medium text-slate-700 block mb-1">
                                  Work Completed *
                                </label>
                                <textarea
                                  required
                                  rows={2}
                                  value={resolutionDescription}
                                  onChange={(e) => setResolutionDescription(e.target.value)}
                                  className="w-full rounded-xl border border-slate-300 bg-white text-xs text-slate-900 p-2.5 outline-none focus:border-teal-600"
                                  placeholder="Describe how you resolved the issue..."
                                />
                              </div>
                              <div>
                                <label className="text-xs font-medium text-slate-700 block mb-1">
                                  Notes (Optional)
                                </label>
                                <input
                                  type="text"
                                  value={resolutionNotes}
                                  onChange={(e) => setResolutionNotes(e.target.value)}
                                  className="w-full rounded-xl border border-slate-300 bg-white text-xs text-slate-900 px-3 py-2 outline-none focus:border-teal-600"
                                  placeholder="Any follow-up remarks..."
                                />
                              </div>
                              <div>
                                <label className="text-xs font-medium text-slate-700 block mb-1">
                                  Photo Proof *
                                </label>
                                <label className="inline-flex items-center gap-2 cursor-pointer px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 transition">
                                  <Upload className="w-3.5 h-3.5" />
                                  {resolutionProof ? 'Replace Photo' : 'Upload Photo'}
                                  <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleResolutionPhotoChange}
                                    className="hidden"
                                  />
                                </label>
                                {resolutionProof && (
                                  <img
                                    src={resolutionProof}
                                    alt="Proof preview"
                                    className="mt-2 w-28 h-20 object-cover rounded-lg border border-slate-200"
                                  />
                                )}
                              </div>
                              <div className="flex gap-2 pt-1">
                                <button
                                  type="submit"
                                  disabled={submittingResolution}
                                  className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold disabled:opacity-50 transition"
                                >
                                  {submittingResolution ? 'Submitting...' : 'Submit Proof'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setResolvingIssueId(null)}
                                  className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 transition"
                                >
                                  Cancel
                                </button>
                              </div>
                            </form>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setResolvingIssueId(c.id);
                                setResolutionDescription('');
                                setResolutionNotes('');
                                setResolutionProof('');
                              }}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-4 py-2 transition"
                            >
                              <Upload className="w-3.5 h-3.5" />
                              Submit Resolution Proof
                            </button>
                          )}
                        </div>
                      )}

                      {c.status === 'OPEN' && !isReporter && (
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() => handleVolunteer(c.id)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-semibold px-3.5 py-2 transition"
                          >
                            <HandHeart className="w-3.5 h-3.5" />
                            Volunteer to Resolve
                          </button>
                        </div>
                      )}

                      <ProgressStepper status={c.status} />
                    </div>

                    {/* Voting Column */}
                    <div className="flex lg:flex-col justify-between lg:justify-start items-center lg:items-end gap-2 lg:min-w-[140px] border-t lg:border-t-0 lg:border-l border-slate-200 pt-3 lg:pt-0 lg:pl-5">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Priority Votes
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleVote(c.id, 'up')}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition ${
                            upvotedByMe
                              ? 'bg-teal-50 border-teal-300 text-teal-800'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                          <span className="tabular-nums">{c.upvotesCount}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleVote(c.id, 'down')}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition ${
                            downvotedByMe
                              ? 'bg-red-50 border-red-300 text-red-700'
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          <ThumbsDown className="w-3.5 h-3.5" />
                          <span className="tabular-nums">{c.downvotesCount}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <ImageLightbox
        src={lightboxImage?.src}
        title={lightboxImage?.title}
        onClose={() => setLightboxImage(null)}
      />
    </AppShell>
  );
};

export default CitizenDashboard;
