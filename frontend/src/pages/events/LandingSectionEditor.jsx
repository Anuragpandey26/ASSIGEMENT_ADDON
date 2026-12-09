import { Plus, Trash2, Upload } from 'lucide-react';
import { Button, Input } from '../../components/ui';

export function createDefaultSection(type, event) {
  const id = `sec-${type}-${Date.now()}`;
  const templates = {
    about: {
      id,
      type: 'about',
      title: 'About the Event',
      isVisible: true,
      content: { body: event?.description || '' },
    },
    schedule: {
      id,
      type: 'schedule',
      title: 'Event Schedule',
      isVisible: true,
      content: {
        items: [{ time: '10:00 AM', title: 'Opening Keynote', speaker: '', description: '' }],
      },
    },
    speakers: {
      id,
      type: 'speakers',
      title: 'Speakers & Guests',
      isVisible: true,
      content: {
        speakers: [{ name: 'Speaker Name', role: 'Keynote Speaker', company: '', bio: '', avatarUrl: '' }],
      },
    },
    sponsors: {
      id,
      type: 'sponsors',
      title: 'Sponsors & Partners',
      isVisible: true,
      content: {
        sponsors: [{ name: 'Sponsor Name', tier: 'Gold Sponsor', logoUrl: '', websiteUrl: '' }],
      },
    },
    venue: {
      id,
      type: 'venue',
      title: 'Venue Details',
      isVisible: true,
      content: {
        venueName: event?.venue_name || '',
        address: event?.venue_address || '',
        instructions: '',
        mapLink: '',
      },
    },
    faqs: {
      id,
      type: 'faqs',
      title: 'Frequently Asked Questions',
      isVisible: true,
      content: {
        items: [{ question: 'Is registration free?', answer: 'Yes, all tickets are free.' }],
      },
    },
    contact: {
      id,
      type: 'contact',
      title: 'Contact Information',
      isVisible: true,
      content: {
        organizerName: event?.organizer_name || '',
        email: event?.contact_email || '',
        phone: event?.contact_phone || '',
      },
    },
  };
  return templates[type];
}

export default function LandingSectionEditor({ section, onChange, onUploadImage }) {
  function updateContent(nextContent) {
    onChange({ ...section, content: { ...section.content, ...nextContent } });
  }

  return (
    <div className="space-y-3 pt-3 border-t border-slate-100">
      <Input
        label="Section Heading"
        value={section.title}
        onChange={(e) => onChange({ ...section, title: e.target.value })}
      />

      {section.type === 'about' && (
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">About Content</label>
          <textarea
            rows={4}
            value={section.content?.body || ''}
            onChange={(e) => updateContent({ body: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      )}

      {section.type === 'schedule' && (
        <div className="space-y-3">
          {(section.content?.items || []).map((item, idx) => (
            <div key={idx} className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">Session #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() =>
                    updateContent({
                      items: section.content.items.filter((_, i) => i !== idx),
                    })
                  }
                  className="text-rose-600 hover:text-rose-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Input
                  placeholder="Time (e.g. 10:00 - 11:00)"
                  value={item.time}
                  onChange={(e) => {
                    const items = [...section.content.items];
                    items[idx] = { ...item, time: e.target.value };
                    updateContent({ items });
                  }}
                />
                <Input
                  placeholder="Session Title"
                  value={item.title}
                  onChange={(e) => {
                    const items = [...section.content.items];
                    items[idx] = { ...item, title: e.target.value };
                    updateContent({ items });
                  }}
                />
              </div>
              <Input
                placeholder="Speaker (optional)"
                value={item.speaker || ''}
                onChange={(e) => {
                  const items = [...section.content.items];
                  items[idx] = { ...item, speaker: e.target.value };
                  updateContent({ items });
                }}
              />
              <Input
                placeholder="Short description (optional)"
                value={item.description || ''}
                onChange={(e) => {
                  const items = [...section.content.items];
                  items[idx] = { ...item, description: e.target.value };
                  updateContent({ items });
                }}
              />
            </div>
          ))}
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              updateContent({
                items: [
                  ...(section.content?.items || []),
                  { time: '', title: '', speaker: '', description: '' },
                ],
              })
            }
          >
            <Plus className="h-3.5 w-3.5" /> Add Schedule Item
          </Button>
        </div>
      )}

      {section.type === 'speakers' && (
        <div className="space-y-3">
          {(section.content?.speakers || []).map((sp, idx) => (
            <div key={idx} className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">Speaker #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() =>
                    updateContent({
                      speakers: section.content.speakers.filter((_, i) => i !== idx),
                    })
                  }
                  className="text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Input
                  placeholder="Speaker Name"
                  value={sp.name}
                  onChange={(e) => {
                    const speakers = [...section.content.speakers];
                    speakers[idx] = { ...sp, name: e.target.value };
                    updateContent({ speakers });
                  }}
                />
                <Input
                  placeholder="Role / Title"
                  value={sp.role || ''}
                  onChange={(e) => {
                    const speakers = [...section.content.speakers];
                    speakers[idx] = { ...sp, role: e.target.value };
                    updateContent({ speakers });
                  }}
                />
              </div>
              <Input
                placeholder="Company / Organization"
                value={sp.company || ''}
                onChange={(e) => {
                  const speakers = [...section.content.speakers];
                  speakers[idx] = { ...sp, company: e.target.value };
                  updateContent({ speakers });
                }}
              />
              <Input
                placeholder="Short bio"
                value={sp.bio || ''}
                onChange={(e) => {
                  const speakers = [...section.content.speakers];
                  speakers[idx] = { ...sp, bio: e.target.value };
                  updateContent({ speakers });
                }}
              />
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 cursor-pointer">
                <Upload className="h-3.5 w-3.5" />
                <span>{sp.avatarUrl ? 'Change Photo' : 'Upload Photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const url = await onUploadImage(file);
                    if (url) {
                      const speakers = [...section.content.speakers];
                      speakers[idx] = { ...sp, avatarUrl: url };
                      updateContent({ speakers });
                    }
                  }}
                />
              </label>
            </div>
          ))}
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              updateContent({
                speakers: [
                  ...(section.content?.speakers || []),
                  { name: '', role: '', company: '', bio: '', avatarUrl: '' },
                ],
              })
            }
          >
            <Plus className="h-3.5 w-3.5" /> Add Speaker
          </Button>
        </div>
      )}

      {section.type === 'sponsors' && (
        <div className="space-y-3">
          {(section.content?.sponsors || []).map((spon, idx) => (
            <div key={idx} className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">Sponsor #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() =>
                    updateContent({
                      sponsors: section.content.sponsors.filter((_, i) => i !== idx),
                    })
                  }
                  className="text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Input
                  placeholder="Sponsor Name"
                  value={spon.name}
                  onChange={(e) => {
                    const sponsors = [...section.content.sponsors];
                    sponsors[idx] = { ...spon, name: e.target.value };
                    updateContent({ sponsors });
                  }}
                />
                <Input
                  placeholder="Tier (e.g. Gold)"
                  value={spon.tier || ''}
                  onChange={(e) => {
                    const sponsors = [...section.content.sponsors];
                    sponsors[idx] = { ...spon, tier: e.target.value };
                    updateContent({ sponsors });
                  }}
                />
              </div>
              <Input
                placeholder="Website URL (https://...)"
                value={spon.websiteUrl || ''}
                onChange={(e) => {
                  const sponsors = [...section.content.sponsors];
                  sponsors[idx] = { ...spon, websiteUrl: e.target.value };
                  updateContent({ sponsors });
                }}
              />
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 cursor-pointer">
                <Upload className="h-3.5 w-3.5" />
                <span>{spon.logoUrl ? 'Change Logo' : 'Upload Logo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const url = await onUploadImage(file);
                    if (url) {
                      const sponsors = [...section.content.sponsors];
                      sponsors[idx] = { ...spon, logoUrl: url };
                      updateContent({ sponsors });
                    }
                  }}
                />
              </label>
            </div>
          ))}
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              updateContent({
                sponsors: [
                  ...(section.content?.sponsors || []),
                  { name: '', tier: 'Partner', logoUrl: '', websiteUrl: '' },
                ],
              })
            }
          >
            <Plus className="h-3.5 w-3.5" /> Add Sponsor
          </Button>
        </div>
      )}

      {section.type === 'venue' && (
        <div className="space-y-2">
          <Input
            label="Venue Name"
            value={section.content?.venueName || ''}
            onChange={(e) => updateContent({ venueName: e.target.value })}
          />
          <Input
            label="Address"
            value={section.content?.address || ''}
            onChange={(e) => updateContent({ address: e.target.value })}
          />
          <Input
            label="Access Instructions"
            value={section.content?.instructions || ''}
            onChange={(e) => updateContent({ instructions: e.target.value })}
          />
          <Input
            label="Map Link (Optional)"
            value={section.content?.mapLink || ''}
            onChange={(e) => updateContent({ mapLink: e.target.value })}
          />
        </div>
      )}

      {section.type === 'faqs' && (
        <div className="space-y-3">
          {(section.content?.items || []).map((faq, idx) => (
            <div key={idx} className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">FAQ #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() =>
                    updateContent({
                      items: section.content.items.filter((_, i) => i !== idx),
                    })
                  }
                  className="text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <Input
                placeholder="Question"
                value={faq.question}
                onChange={(e) => {
                  const items = [...section.content.items];
                  items[idx] = { ...faq, question: e.target.value };
                  updateContent({ items });
                }}
              />
              <Input
                placeholder="Answer"
                value={faq.answer}
                onChange={(e) => {
                  const items = [...section.content.items];
                  items[idx] = { ...faq, answer: e.target.value };
                  updateContent({ items });
                }}
              />
            </div>
          ))}
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              updateContent({
                items: [...(section.content?.items || []), { question: '', answer: '' }],
              })
            }
          >
            <Plus className="h-3.5 w-3.5" /> Add FAQ
          </Button>
        </div>
      )}

      {section.type === 'contact' && (
        <div className="space-y-2">
          <Input
            label="Organizer Name"
            value={section.content?.organizerName || ''}
            onChange={(e) => updateContent({ organizerName: e.target.value })}
          />
          <Input
            label="Email"
            value={section.content?.email || ''}
            onChange={(e) => updateContent({ email: e.target.value })}
          />
          <Input
            label="Phone"
            value={section.content?.phone || ''}
            onChange={(e) => updateContent({ phone: e.target.value })}
          />
        </div>
      )}
    </div>
  );
}
