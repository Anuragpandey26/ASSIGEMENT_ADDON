const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+\d\s()-]{7,20}$/;

/**
 * Client-side validation mirroring the backend Zod dynamic schema factory.
 */
export function validateDynamicFormValues(fields, values, files = {}) {
  const errors = {};

  for (const field of fields) {
    const key = field.field_key;
    const val = values[key];
    const rules = field.validation_rules || {};

    if (field.field_type === 'file') {
      const hasFile = Boolean(files[key] || (typeof val === 'string' && val.trim()));
      if (field.is_required && !hasFile) {
        errors[key] = `${field.label} is required`;
      }
      continue;
    }

    if (field.field_type === 'checkbox') {
      const arr = Array.isArray(val) ? val : [];
      if (field.is_required && arr.length === 0) {
        errors[key] = `Select at least one option for ${field.label}`;
      }
      continue;
    }

    const strVal = val === undefined || val === null ? '' : String(val).trim();
    if (field.is_required && !strVal) {
      errors[key] = `${field.label} is required`;
      continue;
    }

    if (!strVal) continue;

    if (field.field_type === 'email' && !EMAIL_REGEX.test(strVal)) {
      errors[key] = `${field.label} must be a valid email address`;
    } else if (field.field_type === 'phone' && !PHONE_REGEX.test(strVal)) {
      errors[key] = `${field.label} must be a valid phone number`;
    } else if (field.field_type === 'number') {
      const num = Number(strVal);
      if (!Number.isFinite(num)) {
        errors[key] = `${field.label} must be a number`;
      } else {
        if (rules.min !== undefined && rules.min !== '' && num < Number(rules.min)) {
          errors[key] = `${field.label} must be at least ${rules.min}`;
        }
        if (rules.max !== undefined && rules.max !== '' && num > Number(rules.max)) {
          errors[key] = `${field.label} must be at most ${rules.max}`;
        }
      }
    } else if (field.field_type === 'short_text' || field.field_type === 'long_text') {
      if (rules.minLength !== undefined && rules.minLength !== '' && strVal.length < Number(rules.minLength)) {
        errors[key] = `${field.label} must be at least ${rules.minLength} characters`;
      }
      if (rules.maxLength !== undefined && rules.maxLength !== '' && strVal.length > Number(rules.maxLength)) {
        errors[key] = `${field.label} must be at most ${rules.maxLength} characters`;
      }
    }
  }

  return errors;
}

/**
 * Shared Dynamic Registration Form Renderer used in Builder Preview and Public Event Page.
 */
export default function DynamicFormRenderer({
  fields,
  values,
  errors = {},
  files = {},
  onChange,
  onFileChange,
}) {
  return (
    <div className="space-y-4">
      {fields.map((field) => {
        const key = field.field_key;
        const val = values[key];
        const error = errors[key];

        return (
          <div key={key} className="w-full">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              {field.label}
              {field.is_required && <span className="text-rose-500 ml-0.5">*</span>}
            </label>

            {field.field_type === 'long_text' ? (
              <textarea
                rows={3}
                placeholder={field.placeholder || ''}
                value={val || ''}
                onChange={(e) => onChange(key, e.target.value)}
                className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                  error ? 'border-rose-400' : 'border-slate-300'
                }`}
              />
            ) : field.field_type === 'dropdown' ? (
              <select
                value={val || ''}
                onChange={(e) => onChange(key, e.target.value)}
                className={`w-full rounded-lg border px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                  error ? 'border-rose-400' : 'border-slate-300'
                }`}
              >
                <option value="">{field.placeholder || 'Select an option'}</option>
                {(field.options || []).map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            ) : field.field_type === 'radio' ? (
              <div className="space-y-2 pt-1">
                {(field.options || []).map((opt) => (
                  <label key={opt} className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name={`dyn_${key}`}
                      checked={val === opt}
                      onChange={() => onChange(key, opt)}
                      className="text-indigo-600 focus:ring-indigo-500"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            ) : field.field_type === 'checkbox' ? (
              <div className="space-y-2 pt-1">
                {(field.options || []).map((opt) => {
                  const selected = Array.isArray(val) ? val : [];
                  const checked = selected.includes(opt);
                  return (
                    <label key={opt} className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          const next = e.target.checked
                            ? [...selected, opt]
                            : selected.filter((item) => item !== opt);
                          onChange(key, next);
                        }}
                        className="rounded text-indigo-600 focus:ring-indigo-500"
                      />
                      <span>{opt}</span>
                    </label>
                  );
                })}
              </div>
            ) : field.field_type === 'file' ? (
              <div>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={(e) => onFileChange?.(key, e.target.files?.[0] || null)}
                  className="block w-full text-sm text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-slate-300 file:text-xs file:font-medium file:bg-white hover:file:bg-slate-50"
                />
                {files[key] && (
                  <p className="mt-1 text-xs text-slate-500">Selected: {files[key].name}</p>
                )}
              </div>
            ) : (
              <input
                type={
                  field.field_type === 'email'
                    ? 'email'
                    : field.field_type === 'phone'
                      ? 'tel'
                      : field.field_type === 'number'
                        ? 'number'
                        : field.field_type === 'date'
                          ? 'date'
                          : 'text'
                }
                placeholder={field.placeholder || ''}
                value={val ?? ''}
                onChange={(e) => onChange(key, e.target.value)}
                className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                  error ? 'border-rose-400' : 'border-slate-300'
                }`}
              />
            )}

            {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
          </div>
        );
      })}
    </div>
  );
}
