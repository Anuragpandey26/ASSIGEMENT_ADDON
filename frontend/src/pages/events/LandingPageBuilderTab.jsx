import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  GripVertical,
  Maximize2,
  Monitor,
  Plus,
  Save,
  Smartphone,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  getLandingPageConfig,
  updateLandingPageConfig,
  uploadLandingPageImage,
} from '../../api/landingPage.api';
import { useToast } from '../../context/ToastContext';
import LandingPageRenderer from '../../components/landing-templates/LandingPageRenderer';
import LandingSectionEditor, { createDefaultSection } from './LandingSectionEditor';
import { Button, Card, Input, Modal, Spinner } from '../../components/ui';

const FONTS = ['Inter', 'Poppins', 'Playfair Display', 'Space Grotesk', 'DM Sans'];

const SECTION_TYPES = [
  { type: 'about', label: 'About the Event' },
  { type: 'schedule', label: 'Event Schedule' },
  { type: 'speakers', label: 'Speakers / Guests' },
  { type: 'sponsors', label: 'Sponsors' },
  { type: 'venue', label: 'Venue Details' },
  { type: 'faqs', label: 'FAQs' },
  { type: 'contact', label: 'Contact Info' },
];

export default function LandingPageBuilderTab() {
  const { event } = useOutletContext();
  const { showToast } = useToast();

  const [config, setConfig] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editorTab, setEditorTab] = useState('sections');
  const [expandedSectionId, setExpandedSectionId] = useState(null);
  const [newHighlight, setNewHighlight] = useState('');
  const [previewDevice, setPreviewDevice] = useState('desktop');
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [dragIndex, setDragIndex] = useState(null);

  const loadConfig = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getLandingPageConfig(event.id);
      setConfig(data.landingPage);
      setTemplates(data.templates || []);
      if (data.landingPage?.sections?.[0]) {
        setExpandedSectionId(data.landingPage.sections[0].id);
      }
    } catch (err) {
      showToast(err.message || 'Failed to load landing page config', 'error');
    } finally {
      setLoading(false);
    }
  }, [event.id, showToast]);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  async function handleImageUpload(file) {
    try {
      const url = await uploadLandingPageImage(event.id, file);
      showToast('Image uploaded', 'success');
      return url;
    } catch (err) {
      showToast(err.message || 'Upload failed', 'error');
      return null;
    }
  }

  function reorderSections(fromIdx, toIdx) {
    if (fromIdx === toIdx || toIdx < 0 || toIdx >= config.sections.length) return;
    const next = [...config.sections];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    setConfig((prev) => ({
      ...prev,
      sections: next.map((s, idx) => ({ ...s, order: idx })),
    }));
  }

  function handleAddSection(type) {
    const newSection = createDefaultSection(type, event);
    setConfig((prev) => ({
      ...prev,
      sections: [...prev.sections, { ...newSection, order: prev.sections.length }],
    }));
    setExpandedSectionId(newSection.id);
  }

  async function handleSave() {
    if (!config.hero_heading?.trim()) {
      showToast('Hero heading is required', 'error');
      return;
    }
    setSaving(true);
    try {
      const saved = await updateLandingPageConfig(event.id, {
        template_key: config.template_key,
        hero_heading: config.hero_heading,
        hero_subheading: config.hero_subheading || '',
        highlights: config.highlights || [],
        custom_banner_url: config.custom_banner_url || '',
        theme_config: config.theme_config,
        sections: config.sections.map((s, i) => ({ ...s, order: i })),
      });
      setConfig(saved);
      showToast('Landing page saved!', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to save landing page', 'error');
    } finally {
      setSaving(false);
    }
  }

  if (loading || !config) return <Spinner label="Loading Landing Page Builder..." />;

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <Card padding="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg">
            {[
              { id: 'theme', label: 'Template & Theme' },
              { id: 'hero', label: 'Hero & Highlights' },
              { id: 'sections', label: `Sections (${config.sections.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setEditorTab(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  editorTab === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center border border-slate-200 rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => setPreviewDevice('desktop')}
                className={`p-1.5 rounded ${
                  previewDevice === 'desktop' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-500'
                }`}
                title="Desktop Preview"
              >
                <Monitor className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('mobile')}
                className={`p-1.5 rounded ${
                  previewDevice === 'mobile' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-500'
                }`}
                title="Mobile Preview"
              >
                <Smartphone className="h-4 w-4" />
              </button>
            </div>
            <Button size="sm" variant="secondary" onClick={() => setFullscreenOpen(true)}>
              <Maximize2 className="h-3.5 w-3.5" /> Full Preview
            </Button>
            <Button size="sm" loading={saving} onClick={handleSave}>
              <Save className="h-3.5 w-3.5" /> Save Page
            </Button>
          </div>
        </div>
      </Card>

      {/* Split Builder: Editor Left / Live Preview Right */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Editor */}
        <Card className="xl:col-span-5 space-y-5">
          {editorTab === 'theme' && (
            <div className="space-y-5">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 mb-2.5">Choose Template</h3>
                <div className="space-y-2.5">
                  {templates.map((tpl) => (
                    <button
                      key={tpl.key}
                      type="button"
                      onClick={() =>
                        setConfig((prev) => ({
                          ...prev,
                          template_key: tpl.key,
                          theme_config: { ...tpl.defaultTheme },
                        }))
                      }
                      className={`w-full text-left p-3.5 rounded-xl border transition-colors ${
                        config.template_key === tpl.key
                          ? 'border-indigo-600 bg-indigo-50/70'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm text-slate-900">{tpl.name}</span>
                        <div className="flex gap-1">
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-white shadow-sm"
                            style={{ backgroundColor: tpl.defaultTheme.primaryColor }}
                          />
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-white shadow-sm"
                            style={{ backgroundColor: tpl.defaultTheme.accentColor }}
                          />
                        </div>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">{tpl.description}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-100">
                {[
                  { key: 'primaryColor', label: 'Primary' },
                  { key: 'accentColor', label: 'Accent' },
                  { key: 'backgroundColor', label: 'Background' },
                ].map(({ key, label }) => (
                  <label key={key} className="block">
                    <span className="block text-xs font-medium text-slate-700 mb-1">{label}</span>
                    <input
                      type="color"
                      value={config.theme_config?.[key] || '#2563eb'}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          theme_config: { ...prev.theme_config, [key]: e.target.value },
                        }))
                      }
                      className="h-9 w-full rounded border border-slate-300 cursor-pointer p-0.5 bg-white"
                    />
                  </label>
                ))}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Font Family</label>
                <select
                  value={config.theme_config?.fontFamily || 'Inter'}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      theme_config: { ...prev.theme_config, fontFamily: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  {FONTS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {editorTab === 'hero' && (
            <div className="space-y-4">
              <Input
                label="Hero Heading"
                required
                value={config.hero_heading}
                onChange={(e) => setConfig((prev) => ({ ...prev, hero_heading: e.target.value }))}
              />

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Hero Subheading
                </label>
                <textarea
                  rows={3}
                  value={config.hero_subheading || ''}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, hero_subheading: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Custom Hero Banner
                </label>
                {config.custom_banner_url && (
                  <div className="relative mb-2">
                    <img
                      src={config.custom_banner_url}
                      alt="Hero banner"
                      className="h-28 w-full object-cover rounded-lg border border-slate-200"
                    />
                    <button
                      type="button"
                      onClick={() => setConfig((prev) => ({ ...prev, custom_banner_url: '' }))}
                      className="absolute top-1.5 right-1.5 bg-white/90 rounded-full p-1 text-slate-700 shadow"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
                <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload Custom Banner</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const url = await handleImageUpload(file);
                      if (url) setConfig((prev) => ({ ...prev, custom_banner_url: url }));
                    }}
                  />
                </label>
              </div>

              <div className="pt-3 border-t border-slate-100">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Event Highlights (Badges)
                </label>
                <div className="flex gap-2 mb-2">
                  <Input
                    placeholder="e.g. Free Swag, Certificates"
                    value={newHighlight}
                    onChange={(e) => setNewHighlight(e.target.value)}
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      if (!newHighlight.trim()) return;
                      setConfig((prev) => ({
                        ...prev,
                        highlights: [...(prev.highlights || []), newHighlight.trim()],
                      }));
                      setNewHighlight('');
                    }}
                  >
                    Add
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(config.highlights || []).map((item, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-medium"
                    >
                      {item}
                      <button
                        type="button"
                        onClick={() =>
                          setConfig((prev) => ({
                            ...prev,
                            highlights: prev.highlights.filter((_, i) => i !== idx),
                          }))
                        }
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {editorTab === 'sections' && (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-medium text-slate-500 mb-2">
                  Drag sections or use arrows to reorder
                </p>
                <div className="space-y-2.5">
                  {config.sections.map((section, idx) => {
                    const isExpanded = expandedSectionId === section.id;
                    return (
                      <div
                        key={section.id}
                        draggable
                        onDragStart={() => setDragIndex(idx)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => {
                          if (dragIndex !== null) reorderSections(dragIndex, idx);
                          setDragIndex(null);
                        }}
                        className={`rounded-xl border p-3 bg-white transition-colors ${
                          dragIndex === idx ? 'border-indigo-400 bg-indigo-50/30' : 'border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedSectionId(isExpanded ? null : section.id)
                            }
                            className="flex items-center gap-2 text-left min-w-0 flex-1"
                          >
                            <GripVertical className="h-4 w-4 text-slate-400 cursor-grab shrink-0" />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-900 truncate">
                                {section.title}
                              </p>
                              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                                {section.type}
                              </p>
                            </div>
                          </button>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => reorderSections(idx, idx - 1)}
                              disabled={idx === 0}
                              className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30"
                              title="Move Up"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => reorderSections(idx, idx + 1)}
                              disabled={idx === config.sections.length - 1}
                              className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30"
                              title="Move Down"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const next = [...config.sections];
                                next[idx] = { ...section, isVisible: !section.isVisible };
                                setConfig((prev) => ({ ...prev, sections: next }));
                              }}
                              className="p-1 text-slate-500 hover:text-slate-900"
                              title={section.isVisible === false ? 'Show Section' : 'Hide Section'}
                            >
                              {section.isVisible === false ? (
                                <EyeOff className="h-3.5 w-3.5 text-slate-400" />
                              ) : (
                                <Eye className="h-3.5 w-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfig((prev) => ({
                                  ...prev,
                                  sections: prev.sections.filter((s) => s.id !== section.id),
                                }))
                              }
                              className="p-1 text-rose-500 hover:text-rose-700"
                              title="Remove Section"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <LandingSectionEditor
                            section={section}
                            onUploadImage={handleImageUpload}
                            onChange={(updated) => {
                              const next = [...config.sections];
                              next[idx] = updated;
                              setConfig((prev) => ({ ...prev, sections: next }));
                            }}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200">
                <p className="text-xs font-semibold text-slate-700 mb-2">Add Section</p>
                <div className="flex flex-wrap gap-1.5">
                  {SECTION_TYPES.map((st) => (
                    <button
                      key={st.type}
                      type="button"
                      onClick={() => handleAddSection(st.type)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-200 text-xs font-medium text-slate-700"
                    >
                      <Plus className="h-3 w-3" /> {st.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </Card>

        {/* Right Live Preview */}
        <div className="xl:col-span-7">
          <div className="rounded-xl border border-slate-300 bg-slate-200/70 p-3 overflow-hidden">
            <div className="flex items-center justify-between mb-2 px-1">
              <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
                Live WYSIWYG Preview ({previewDevice})
              </span>
              <span className="text-xs text-slate-500">/event/{event.slug}</span>
            </div>
            <div
              className={`mx-auto rounded-lg border border-slate-200 overflow-y-auto max-h-[75vh] bg-white shadow-sm transition-all ${
                previewDevice === 'mobile' ? 'max-w-[390px]' : 'w-full'
              }`}
            >
              <LandingPageRenderer event={event} landingPage={config} />
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Preview Modal */}
      <Modal
        isOpen={fullscreenOpen}
        onClose={() => setFullscreenOpen(false)}
        title={`Landing Page Preview — ${event.title}`}
        maxWidth="max-w-6xl"
      >
        <div className="rounded-xl overflow-hidden border border-slate-200">
          <LandingPageRenderer event={event} landingPage={config} />
        </div>
      </Modal>
    </div>
  );
}
