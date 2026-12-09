import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { updateEvent } from '../../api/events.api';
import { useToast } from '../../context/ToastContext';
import { Button, Card } from '../../components/ui';
import {
  BasicScheduleFields,
  MediaFields,
  VenueOrganizerFields,
  buildEventFormData,
  validateEventStep,
} from './EventFormShared';

export default function EventDetailsEditTab() {
  const { event, reloadEvent } = useOutletContext();
  const { showToast } = useToast();

  const [values, setValues] = useState({
    title: event.title || '',
    description: event.description || '',
    category: event.category || 'Conference',
    event_date: event.event_date ? String(event.event_date).slice(0, 10) : '',
    end_date: event.end_date ? String(event.end_date).slice(0, 10) : '',
    start_time: event.start_time?.slice(0, 5) || '10:00',
    end_time: event.end_time?.slice(0, 5) || '17:00',
    mode: event.mode || 'offline',
    venue_name: event.venue_name || '',
    venue_address: event.venue_address || '',
    online_meeting_url: event.online_meeting_url || '',
    organizer_name: event.organizer_name || '',
    contact_email: event.contact_email || '',
    contact_phone: event.contact_phone || '',
    promo_video_url: event.promo_video_url || '',
  });

  const [files, setFiles] = useState({
    banner: null,
    bannerPreview: '',
    logo: null,
    logoPreview: '',
    gallery: [],
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  function handleChange(key, value) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function handleFileChange(key, value) {
    if (key === 'banner' || key === 'logo') {
      setFiles((prev) => ({
        ...prev,
        [key]: value,
        [`${key}Preview`]: value ? URL.createObjectURL(value) : '',
      }));
    } else {
      setFiles((prev) => ({ ...prev, [key]: value }));
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const validationErrors = validateEventStep(values, 'all');
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSaving(true);
    try {
      await updateEvent(event.id, buildEventFormData(values, files));
      await reloadEvent();
      showToast('Event details saved!', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to update event', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <form onSubmit={handleSubmit} className="space-y-8">
        <div>
          <h2 className="text-base font-semibold text-slate-900 mb-4">Basics &amp; Schedule</h2>
          <BasicScheduleFields values={values} errors={errors} onChange={handleChange} />
        </div>

        <div className="pt-6 border-t border-slate-200">
          <h2 className="text-base font-semibold text-slate-900 mb-4">Mode, Venue &amp; Organizer</h2>
          <VenueOrganizerFields values={values} errors={errors} onChange={handleChange} />
        </div>

        <div className="pt-6 border-t border-slate-200">
          <h2 className="text-base font-semibold text-slate-900 mb-4">Media</h2>
          <MediaFields
            values={values}
            errors={errors}
            files={files}
            existingMedia={event}
            onChange={handleChange}
            onFileChange={handleFileChange}
          />
        </div>

        <div className="flex justify-end pt-4 border-t border-slate-200">
          <Button type="submit" loading={saving}>
            Save Changes
          </Button>
        </div>
      </form>
    </Card>
  );
}
