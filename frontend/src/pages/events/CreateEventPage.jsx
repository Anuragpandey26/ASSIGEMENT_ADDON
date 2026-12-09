import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { createEvent } from '../../api/events.api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Button, Card } from '../../components/ui';
import {
  BasicScheduleFields,
  MediaFields,
  VenueOrganizerFields,
  buildEventFormData,
  validateEventStep,
} from './EventFormShared';

const STEPS = [
  { id: 1, label: 'Basics & Schedule' },
  { id: 2, label: 'Mode & Contact' },
  { id: 3, label: 'Media & Create' },
];

export default function CreateEventPage() {
  const { organization } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [values, setValues] = useState({
    title: '',
    description: '',
    category: 'Conference',
    event_date: '',
    end_date: '',
    start_time: '10:00',
    end_time: '17:00',
    mode: 'offline',
    venue_name: '',
    venue_address: '',
    online_meeting_url: '',
    organizer_name: organization?.name || '',
    contact_email: organization?.email || '',
    contact_phone: organization?.phone || '',
    promo_video_url: '',
  });
  const [files, setFiles] = useState({
    banner: null,
    bannerPreview: '',
    logo: null,
    logoPreview: '',
    gallery: [],
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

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

  function handleNext() {
    const stepErrors = validateEventStep(values, step);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      return;
    }
    setErrors({});
    setStep((s) => Math.min(3, s + 1));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const allErrors = validateEventStep(values, 'all');
    if (Object.keys(allErrors).length > 0) {
      setErrors(allErrors);
      return;
    }

    setSubmitting(true);
    try {
      const formData = buildEventFormData(values, files);
      const event = await createEvent(formData);
      showToast('Event created! Customize your landing page next.', 'success');
      navigate(`/events/${event.id}`);
    } catch (err) {
      showToast(err.message || 'Failed to create event', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Create New Event</h1>
        <p className="mt-1 text-sm text-slate-600">
          Set up your event basics, venue, and media. Next you can design the landing page and registration form.
        </p>
      </div>

      {/* Step Indicator */}
      <div className="flex items-center gap-2">
        {STEPS.map((s) => (
          <div
            key={s.id}
            className={`flex-1 flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium ${
              step === s.id
                ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                : step > s.id
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-slate-200 bg-white text-slate-500'
            }`}
          >
            <span className="h-5 w-5 rounded-full flex items-center justify-center bg-white border border-current text-[11px] font-bold">
              {step > s.id ? <Check className="h-3 w-3" /> : s.id}
            </span>
            <span className="truncate">{s.label}</span>
          </div>
        ))}
      </div>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-6">
          {step === 1 && (
            <BasicScheduleFields values={values} errors={errors} onChange={handleChange} />
          )}
          {step === 2 && (
            <VenueOrganizerFields values={values} errors={errors} onChange={handleChange} />
          )}
          {step === 3 && (
            <MediaFields
              values={values}
              errors={errors}
              files={files}
              onChange={handleChange}
              onFileChange={handleFileChange}
            />
          )}

          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            <Button
              variant="secondary"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>

            {step < 3 ? (
              <Button onClick={handleNext}>
                Next Step
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button type="submit" loading={submitting}>
                Create Event
              </Button>
            )}
          </div>
        </form>
      </Card>
    </div>
  );
}
