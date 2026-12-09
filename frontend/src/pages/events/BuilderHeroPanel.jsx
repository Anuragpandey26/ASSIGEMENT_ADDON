import { useState } from 'react';
import { Upload, X } from 'lucide-react';
import { Button, Input } from '../../components/ui';

export default function BuilderHeroPanel({ config, setConfig, onImageUpload }) {
  const [newHighlight, setNewHighlight] = useState('');

  return (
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
              const url = await onImageUpload(file);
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
  );
}
