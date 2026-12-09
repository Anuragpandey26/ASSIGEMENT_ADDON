const FONTS = ['Inter', 'Poppins', 'Playfair Display', 'Space Grotesk', 'DM Sans'];

const THEME_COLOR_FIELDS = [
  { key: 'primaryColor', label: 'Primary' },
  { key: 'accentColor', label: 'Accent' },
  { key: 'backgroundColor', label: 'Background' },
];

export default function BuilderThemePanel({ config, templates, setConfig }) {
  return (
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
        {THEME_COLOR_FIELDS.map(({ key, label }) => (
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
  );
}
