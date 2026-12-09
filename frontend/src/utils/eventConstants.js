export const STATUS_BADGE = {
  draft: 'neutral',
  published: 'success',
  closed: 'warning',
  cancelled: 'danger',
  taken_down: 'danger',
};

export const EVENT_STATUS_OPTIONS = [
  { key: 'published', label: 'Published' },
  { key: 'draft', label: 'Draft' },
  { key: 'closed', label: 'Closed' },
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'taken_down', label: 'Taken Down' },
];

export const EVENT_CATEGORIES = [
  'Conference',
  'Workshop',
  'Hackathon',
  'Seminar',
  'Meetup',
  'Webinar',
  'Cultural',
  'Sports',
  'Other',
];

export const EVENT_MODES = [
  { value: 'offline', label: 'Offline' },
  { value: 'online', label: 'Online' },
  { value: 'hybrid', label: 'Hybrid' },
];

export function formatEventDate(dateStr, options = { month: 'short', day: 'numeric', year: 'numeric' }) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString(undefined, options);
}
