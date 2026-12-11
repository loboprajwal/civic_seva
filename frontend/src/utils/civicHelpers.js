export const CATEGORIES = [
  { value: 'HYGIENE', label: 'Hygiene & Sanitation', short: 'Sanitation' },
  { value: 'ROADS', label: 'Road & Transport', short: 'Roads' },
  { value: 'ELECTRICITY', label: 'Streetlights & Power', short: 'Electricity' },
  { value: 'WATER', label: 'Water & Drainage', short: 'Water' },
  { value: 'SAFETY', label: 'Public Safety', short: 'Safety' },
  { value: 'INFRA', label: 'Public Infrastructure', short: 'Infrastructure' },
  { value: 'OTHER', label: 'Other Civic Issue', short: 'Other' },
];

export const getCategoryLabel = (value) => {
  return CATEGORIES.find((c) => c.value === value)?.label || value || 'General';
};

export const getCategoryShort = (value) => {
  return CATEGORIES.find((c) => c.value === value)?.short || value || 'General';
};

export const getSeverityStyle = (severity) => {
  switch (severity) {
    case 'Critical':
      return {
        badge: 'bg-red-50 text-red-700 border-red-200',
        dot: 'bg-red-600',
        markerColor: '#dc2626',
        label: 'Critical',
      };
    case 'High':
      return {
        badge: 'bg-orange-50 text-orange-700 border-orange-200',
        dot: 'bg-orange-500',
        markerColor: '#ea580c',
        label: 'High',
      };
    case 'Medium':
      return {
        badge: 'bg-amber-50 text-amber-700 border-amber-200',
        dot: 'bg-amber-500',
        markerColor: '#d97706',
        label: 'Medium',
      };
    default:
      return {
        badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        dot: 'bg-emerald-500',
        markerColor: '#059669',
        label: severity || 'Low',
      };
  }
};

export const getStatusStyle = (status) => {
  switch (status) {
    case 'RESOLVED':
    case 'CLOSED':
      return {
        badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        label: 'Resolved',
        step: 4,
      };
    case 'PENDING_APPROVAL':
      return {
        badge: 'bg-teal-50 text-teal-700 border-teal-200',
        label: 'Pending Verification',
        step: 3,
      };
    case 'ASSIGNED':
    case 'IN_PROGRESS':
      return {
        badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
        label: status === 'IN_PROGRESS' ? 'In Progress' : 'Assigned',
        step: 2,
      };
    default:
      return {
        badge: 'bg-sky-50 text-sky-700 border-sky-200',
        label: 'Open',
        step: 1,
      };
  }
};

export const getBadgeDetails = (points = 0) => {
  if (points <= 20) {
    return {
      name: 'Novice Watcher',
      badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    };
  }
  if (points <= 50) {
    return {
      name: 'Civic Cadet',
      badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    };
  }
  if (points <= 100) {
    return {
      name: 'Neighborhood Patrol',
      badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
    };
  }
  if (points <= 250) {
    return {
      name: 'Community Guard',
      badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    };
  }
  if (points <= 500) {
    return {
      name: 'City Sentinel',
      badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    };
  }
  return {
    name: 'Civic Champion',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };
};

export const formatCountdown = (seconds) => {
  if (!seconds || seconds <= 0) return '00h : 00m : 00s';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${h.toString().padStart(2, '0')}h : ${m.toString().padStart(2, '0')}m : ${s
    .toString()
    .padStart(2, '0')}s`;
};

export const formatDate = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const formatDateTime = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};
