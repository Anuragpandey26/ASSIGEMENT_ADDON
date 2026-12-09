import { Upload } from 'lucide-react';
import { Input } from '../../components/ui';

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

export function buildEventFormData(values, files = {}) {
  const formData = new FormData();
  const textKeys = [
    'title',
    'description',
    'category',
    'event_date',
    'end_date',
    'start_time',
    'end_time',
    'mode',
    'venue_name',
    'venue_address',
    'online_meeting_url',
    'organizer_name',
    'contact_email',
    'contact_phone',
    'promo_video_url',
  ];

  for (const key of textKeys) {
    formData.append(key, values[key] ?? '');
  }

  if (files.banner) formData.append('banner', files.banner);
  if (files.logo) formData.append('logo', files.logo);
  if (files.gallery && files.gallery.length > 0) {
    for (const img of files.gallery) {
      formData.append('gallery', img);
    }
  }

  return formData;
}

export function validateEventStep(values, step = 'all') {
  const errors = {};

  if (step === 'all' || step === 1) {
    if (!values.title || values.title.trim().length < 3) {
      errors.title = 'Title must be at least 3 characters';
    }
    if (!values.category?.trim()) errors.category = 'Category is required';
    if (!values.description || values.description.trim().length < 10) {
      errors.description = 'Description must be at least 10 characters';
    }
    if (!values.event_date) errors.event_date = 'Event date is required';
    if (values.end_date && values.event_date && values.end_date < values.event_date) {
      errors.end_date = 'End date cannot be earlier than event date';
    }
    if (!values.start_time) errors.start_time = 'Start time is required';
    if (!values.end_time) errors.end_time = 'End time is required';
    const sameDay = !values.end_date || values.end_date === values.event_date;
    if (sameDay && values.start_time && values.end_time && values.end_time <= values.start_time) {
      errors.end_time = 'End time must be after start time';
    }
  }

  if (step === 'all' || step === 2) {
    if ((values.mode === 'offline' || values.mode === 'hybrid') && !values.venue_name?.trim()) {
      errors.venue_name = 'Venue name is required for offline or hybrid events';
    }
    if ((values.mode === 'online' || values.mode === 'hybrid') && !/^https?:\/\/.+/.test(values.online_meeting_url || '')) {
      errors.online_meeting_url = 'Valid http(s) meeting URL is required';
    }
    if (!values.organizer_name?.trim()) errors.organizer_name = 'Organizer name is required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.contact_email || '')) {
      errors.contact_email = 'Valid contact email is required';
    }
  }

  if (step === 'all' || step === 3) {
    if (values.promo_video_url && !/^https?:\/\/.+/.test(values.promo_video_url)) {
      errors.promo_video_url = 'Promo video must be a valid http(s) URL';
    }
  }

  return errors;
}

export function BasicScheduleFields({ values, errors, onChange }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label="Event Title"
          name="title"
          required
          placeholder="e.g. TechFest 2027"
          value={values.title}
          error={errors.title}
          onChange={(e) => onChange('title', e.target.value)}
        />
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Category <span className="text-rose-500">*</span>
          </label>
          <select
            value={values.category}
            onChange={(e) => onChange('category', e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {EVENT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          {errors.category && <p className="mt-1 text-xs text-rose-600">{errors.category}</p>}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Description <span className="text-rose-500">*</span>
        </label>
        <textarea
          rows={4}
          required
          placeholder="Describe what attendees will learn, experience, and gain..."
          value={values.description}
          onChange={(e) => onChange('description', e.target.value)}
          className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
            errors.description ? 'border-rose-400' : 'border-slate-300'
          }`}
        />
        {errors.description && <p className="mt-1 text-xs text-rose-600">{errors.description}</p>}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Input
          label="Event Date"
          name="event_date"
          type="date"
          required
          value={values.event_date}
          error={errors.event_date}
          onChange={(e) => onChange('event_date', e.target.value)}
        />
        <Input
          label="End Date (Optional)"
          name="end_date"
          type="date"
          value={values.end_date || ''}
          error={errors.end_date}
          onChange={(e) => onChange('end_date', e.target.value)}
        />
        <Input
          label="Start Time"
          name="start_time"
          type="time"
          required
          value={values.start_time}
          error={errors.start_time}
          onChange={(e) => onChange('start_time', e.target.value)}
        />
        <Input
          label="End Time"
          name="end_time"
          type="time"
          required
          value={values.end_time}
          error={errors.end_time}
          onChange={(e) => onChange('end_time', e.target.value)}
        />
      </div>
    </div>
  );
}

export function VenueOrganizerFields({ values, errors, onChange }) {
  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Event Mode <span className="text-rose-500">*</span>
        </label>
        <div className="grid grid-cols-3 gap-3">
          {['offline', 'online', 'hybrid'].map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onChange('mode', mode)}
              className={`py-2.5 px-3 rounded-lg border text-sm font-medium capitalize transition-colors ${
                values.mode === mode
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                  : 'border-slate-300 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {(values.mode === 'offline' || values.mode === 'hybrid') && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Venue Name"
            name="venue_name"
            required
            placeholder="e.g. Grand Convention Center"
            value={values.venue_name}
            error={errors.venue_name}
            onChange={(e) => onChange('venue_name', e.target.value)}
          />
          <Input
            label="Venue Address"
            name="venue_address"
            placeholder="Street, City, State"
            value={values.venue_address}
            onChange={(e) => onChange('venue_address', e.target.value)}
          />
        </div>
      )}

      {(values.mode === 'online' || values.mode === 'hybrid') && (
        <Input
          label="Online Meeting / Stream Link"
          name="online_meeting_url"
          type="url"
          required
          placeholder="https://meet.example.com/techfest"
          value={values.online_meeting_url}
          error={errors.online_meeting_url}
          onChange={(e) => onChange('online_meeting_url', e.target.value)}
        />
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
        <Input
          label="Organizer Name"
          name="organizer_name"
          required
          value={values.organizer_name}
          error={errors.organizer_name}
          onChange={(e) => onChange('organizer_name', e.target.value)}
        />
        <Input
          label="Contact Email"
          name="contact_email"
          type="email"
          required
          value={values.contact_email}
          error={errors.contact_email}
          onChange={(e) => onChange('contact_email', e.target.value)}
        />
        <Input
          label="Contact Phone"
          name="contact_phone"
          type="tel"
          value={values.contact_phone}
          onChange={(e) => onChange('contact_phone', e.target.value)}
        />
      </div>
    </div>
  );
}

export function MediaFields({ values, errors, files, existingMedia = {}, onChange, onFileChange }) {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">Event Banner</label>
          {(files.bannerPreview || existingMedia.banner_url) && (
            <img
              src={files.bannerPreview || existingMedia.banner_url}
              alt="Banner preview"
              className="mb-2 h-32 w-full object-cover rounded-lg border border-slate-200"
            />
          )}
          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
            <Upload className="h-4 w-4" />
            <span>{files.banner ? files.banner.name : 'Upload Banner Image'}</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => onFileChange('banner', e.target.files?.[0] || null)}
            />
          </label>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">Event Logo</label>
          {(files.logoPreview || existingMedia.logo_url) && (
            <img
              src={files.logoPreview || existingMedia.logo_url}
              alt="Logo preview"
              className="mb-2 h-24 w-24 object-cover rounded-lg border border-slate-200"
            />
          )}
          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
            <Upload className="h-4 w-4" />
            <span>{files.logo ? files.logo.name : 'Upload Event Logo'}</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => onFileChange('logo', e.target.files?.[0] || null)}
            />
          </label>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">
          Gallery Images (Optional, up to 5)
        </label>
        <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
          <Upload className="h-4 w-4" />
          <span>
            {files.gallery?.length ? `${files.gallery.length} image(s) selected` : 'Add Gallery Images'}
          </span>
          <input
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => onFileChange('gallery', Array.from(e.target.files || []).slice(0, 5))}
          />
        </label>
      </div>

      <Input
        label="Promotional Video Link (Optional)"
        name="promo_video_url"
        type="url"
        placeholder="https://www.youtube.com/watch?v=..."
        value={values.promo_video_url}
        error={errors.promo_video_url}
        onChange={(e) => onChange('promo_video_url', e.target.value)}
      />
    </div>
  );
}
