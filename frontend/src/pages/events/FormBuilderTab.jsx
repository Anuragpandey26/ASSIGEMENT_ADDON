import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from 'lucide-react';
import { getFormFields, saveFormFields } from '../../api/formBuilder.api';
import { useToast } from '../../context/ToastContext';
import DynamicFormRenderer, {
  validateDynamicFormValues,
} from '../../components/dynamic-form/DynamicFormRenderer';
import { Badge, Button, Card, Input, Spinner } from '../../components/ui';

const FIELD_TYPE_OPTIONS = [
  { value: 'short_text', label: 'Short Text' },
  { value: 'long_text', label: 'Long Text' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'number', label: 'Number' },
  { value: 'dropdown', label: 'Dropdown' },
  { value: 'radio', label: 'Radio Buttons' },
  { value: 'checkbox', label: 'Checkboxes' },
  { value: 'date', label: 'Date' },
  { value: 'file', label: 'File Upload' },
];

const QUICK_PRESETS = [
  { label: 'College / University', key: 'college_university', type: 'short_text', required: false },
  { label: 'Course / Branch', key: 'course_branch', type: 'short_text', required: false },
  {
    label: 'Year of Study',
    key: 'year_of_study',
    type: 'dropdown',
    options: ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Graduate'],
  },
  { label: 'Company', key: 'company', type: 'short_text', required: false },
  { label: 'Designation', key: 'designation', type: 'short_text', required: false },
  { label: 'Age', key: 'age', type: 'number', validation_rules: { min: 10, max: 120 } },
  {
    label: 'Gender',
    key: 'gender',
    type: 'radio',
    options: ['Male', 'Female', 'Non-binary', 'Prefer not to say'],
  },
  { label: 'Address', key: 'address', type: 'long_text', required: false },
];

function toFieldKey(label) {
  const cleaned = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 45);
  return /^[a-z]/.test(cleaned) ? cleaned : `field_${cleaned || 'custom'}`;
}

export default function FormBuilderTab() {
  const { event } = useOutletContext();
  const { showToast } = useToast();

  const [fields, setFields] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState(0);

  // Interactive test preview state
  const [previewValues, setPreviewValues] = useState({});
  const [previewFiles, setPreviewFiles] = useState({});
  const [previewErrors, setPreviewErrors] = useState({});

  const loadFields = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getFormFields(event.id);
      setFields(data);
    } catch (err) {
      showToast(err.message || 'Failed to load form fields', 'error');
    } finally {
      setLoading(false);
    }
  }, [event.id, showToast]);

  useEffect(() => {
    loadFields();
  }, [loadFields]);

  function addField(preset = null) {
    const existingKeys = new Set(fields.map((f) => f.field_key));
    let key = preset ? preset.key : `custom_field_${fields.length + 1}`;
    if (existingKeys.has(key)) {
      key = `${key}_${Date.now().toString().slice(-4)}`;
    }

    const nextField = {
      field_key: key,
      label: preset ? preset.label : 'Custom Field',
      field_type: preset ? preset.type : 'short_text',
      placeholder: '',
      is_required: Boolean(preset?.required),
      options: preset?.options || [],
      validation_rules: preset?.validation_rules || {},
    };

    setFields((prev) => [...prev, nextField]);
    setSelectedIdx(fields.length);
  }

  function moveField(idx, delta) {
    const target = idx + delta;
    if (target < 0 || target >= fields.length) return;
    const next = [...fields];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    setFields(next);
    setSelectedIdx(target);
  }

  function removeField(idx) {
    if (fields.length <= 1) {
      showToast('Form must have at least one field', 'error');
      return;
    }
    setFields((prev) => prev.filter((_, i) => i !== idx));
    setSelectedIdx(Math.max(0, idx - 1));
  }

  function updateField(idx, patch) {
    setFields((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  }

  async function handleSave() {
    setSaving(true);
    try {
      const cleaned = fields.map((f) => ({
        field_key: f.field_key,
        label: f.label,
        field_type: f.field_type,
        placeholder: f.placeholder || '',
        is_required: Boolean(f.is_required),
        options: ['dropdown', 'radio', 'checkbox'].includes(f.field_type)
          ? (f.options || []).map((o) => o.trim()).filter(Boolean)
          : [],
        validation_rules: f.validation_rules || {},
      }));
      const saved = await saveFormFields(event.id, cleaned);
      setFields(saved);
      showToast('Registration form saved!', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to save form fields', 'error');
    } finally {
      setSaving(false);
    }
  }

  function handleTestPreviewSubmit(e) {
    e.preventDefault();
    const errs = validateDynamicFormValues(fields, previewValues, previewFiles);
    setPreviewErrors(errs);
    if (Object.keys(errs).length === 0) {
      showToast('Preview validation passed! All fields valid.', 'success');
    }
  }

  if (loading) return <Spinner label="Loading Registration Form Builder..." />;

  const activeField = fields[selectedIdx] || null;
  const needsOptions = activeField && ['dropdown', 'radio', 'checkbox'].includes(activeField.field_type);

  return (
    <div className="space-y-5">
      <Card padding="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Dynamic Registration Form Builder</h2>
            <p className="text-xs text-slate-500">
              Configure the fields participants fill out on your public event page.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="secondary" onClick={() => addField(null)}>
              <Plus className="h-3.5 w-3.5" /> Add Custom Field
            </Button>
            <Button size="sm" loading={saving} onClick={handleSave}>
              <Save className="h-3.5 w-3.5" /> Save Form
            </Button>
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium text-slate-500 mr-1">Quick Add:</span>
          {QUICK_PRESETS.map((preset) => (
            <button
              key={preset.key}
              type="button"
              onClick={() => addField(preset)}
              className="px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-200 text-xs font-medium text-slate-700"
            >
              + {preset.label}
            </button>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Field List + Editor */}
        <div className="xl:col-span-7 space-y-4">
          <Card className="space-y-2" padding="p-4">
            <h3 className="text-sm font-semibold text-slate-900 mb-2">
              Form Fields ({fields.length})
            </h3>
            {fields.map((field, idx) => (
              <div
                key={`${field.field_key}-${idx}`}
                onClick={() => setSelectedIdx(idx)}
                className={`flex items-center justify-between gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                  selectedIdx === idx
                    ? 'border-indigo-600 bg-indigo-50/50'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-slate-900">{field.label}</span>
                    {field.is_required && <Badge variant="info">Required</Badge>}
                    <Badge variant="neutral">{field.field_type}</Badge>
                  </div>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">{field.field_key}</p>
                </div>

                <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveField(idx, -1)}
                    className="p-1.5 text-slate-500 hover:text-slate-900 disabled:opacity-30"
                    title="Move Up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === fields.length - 1}
                    onClick={() => moveField(idx, 1)}
                    className="p-1.5 text-slate-500 hover:text-slate-900 disabled:opacity-30"
                    title="Move Down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeField(idx)}
                    className="p-1.5 text-rose-500 hover:text-rose-700"
                    title="Delete Field"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </Card>

          {activeField && (
            <Card className="space-y-4">
              <h3 className="text-sm font-semibold text-slate-900">
                Edit Selected Field — {activeField.label}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Field Label"
                  value={activeField.label}
                  onChange={(e) => {
                    const label = e.target.value;
                    updateField(selectedIdx, { label });
                  }}
                />
                <Input
                  label="Field Key (Identifier)"
                  value={activeField.field_key}
                  helperText="Lowercase letters, numbers, underscores"
                  onChange={(e) => updateField(selectedIdx, { field_key: toFieldKey(e.target.value) })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Field Type</label>
                  <select
                    value={activeField.field_type}
                    onChange={(e) => {
                      const nextType = e.target.value;
                      const needsOpts = ['dropdown', 'radio', 'checkbox'].includes(nextType);
                      updateField(selectedIdx, {
                        field_type: nextType,
                        options:
                          needsOpts && (!activeField.options || activeField.options.length === 0)
                            ? ['Option 1', 'Option 2']
                            : activeField.options,
                      });
                    }}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    {FIELD_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <Input
                  label="Placeholder"
                  value={activeField.placeholder || ''}
                  onChange={(e) => updateField(selectedIdx, { placeholder: e.target.value })}
                />
              </div>

              <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(activeField.is_required)}
                  onChange={(e) => updateField(selectedIdx, { is_required: e.target.checked })}
                  className="rounded text-indigo-600"
                />
                <span>Mandatory field</span>
              </label>

              {needsOptions && (
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <label className="block text-sm font-medium text-slate-700">Options</label>
                  {(activeField.options || []).map((opt, optIdx) => (
                    <div key={optIdx} className="flex items-center gap-2">
                      <Input
                        value={opt}
                        onChange={(e) => {
                          const nextOpts = [...(activeField.options || [])];
                          nextOpts[optIdx] = e.target.value;
                          updateField(selectedIdx, { options: nextOpts });
                        }}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateField(selectedIdx, {
                            options: activeField.options.filter((_, i) => i !== optIdx),
                          })
                        }
                        className="p-2 text-rose-500 hover:text-rose-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      updateField(selectedIdx, {
                        options: [...(activeField.options || []), `Option ${(activeField.options?.length || 0) + 1}`],
                      })
                    }
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Option
                  </Button>
                </div>
              )}

              {(activeField.field_type === 'short_text' || activeField.field_type === 'long_text') && (
                <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-100">
                  <Input
                    label="Min Length"
                    type="number"
                    min="0"
                    value={activeField.validation_rules?.minLength ?? ''}
                    onChange={(e) =>
                      updateField(selectedIdx, {
                        validation_rules: {
                          ...activeField.validation_rules,
                          minLength: e.target.value === '' ? undefined : Number(e.target.value),
                        },
                      })
                    }
                  />
                  <Input
                    label="Max Length"
                    type="number"
                    min="1"
                    value={activeField.validation_rules?.maxLength ?? ''}
                    onChange={(e) =>
                      updateField(selectedIdx, {
                        validation_rules: {
                          ...activeField.validation_rules,
                          maxLength: e.target.value === '' ? undefined : Number(e.target.value),
                        },
                      })
                    }
                  />
                </div>
              )}

              {activeField.field_type === 'number' && (
                <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-100">
                  <Input
                    label="Min Value"
                    type="number"
                    value={activeField.validation_rules?.min ?? ''}
                    onChange={(e) =>
                      updateField(selectedIdx, {
                        validation_rules: {
                          ...activeField.validation_rules,
                          min: e.target.value === '' ? undefined : Number(e.target.value),
                        },
                      })
                    }
                  />
                  <Input
                    label="Max Value"
                    type="number"
                    value={activeField.validation_rules?.max ?? ''}
                    onChange={(e) =>
                      updateField(selectedIdx, {
                        validation_rules: {
                          ...activeField.validation_rules,
                          max: e.target.value === '' ? undefined : Number(e.target.value),
                        },
                      })
                    }
                  />
                </div>
              )}
            </Card>
          )}
        </div>

        {/* Interactive Form Preview */}
        <Card className="xl:col-span-5">
          <h3 className="text-base font-semibold text-slate-900">Live Form Preview</h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Test validation rules before publishing your event.
          </p>

          <form onSubmit={handleTestPreviewSubmit} noValidate className="space-y-4">
            <DynamicFormRenderer
              fields={fields}
              values={previewValues}
              files={previewFiles}
              errors={previewErrors}
              onChange={(key, val) => {
                setPreviewValues((prev) => ({ ...prev, [key]: val }));
                setPreviewErrors((prev) => ({ ...prev, [key]: undefined }));
              }}
              onFileChange={(key, file) => {
                setPreviewFiles((prev) => ({ ...prev, [key]: file }));
                setPreviewErrors((prev) => ({ ...prev, [key]: undefined }));
              }}
            />
            <Button type="submit" variant="secondary" className="w-full">
              Test Form Validation
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
