import { useState } from 'react';
import {
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  User,
} from 'lucide-react';

function SectionCard({ section, primaryColor, accentColor, isMinimal }) {
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  if (section.isVisible === false) return null;

  const wrapperClass = isMinimal
    ? 'py-8 border-b border-slate-200 last:border-b-0'
    : 'bg-white/95 rounded-2xl border border-slate-200/80 shadow-sm p-6 sm:p-8';

  return (
    <section className={wrapperClass}>
      <div className="flex items-center gap-2.5 mb-4">
        <span
          className="h-6 w-1.5 rounded-full shrink-0"
          style={{ backgroundColor: accentColor }}
        />
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900">{section.title}</h2>
      </div>

      {section.type === 'about' && (
        <p className="text-slate-700 leading-relaxed whitespace-pre-line">
          {section.content?.body || 'Event overview details will appear here.'}
        </p>
      )}

      {section.type === 'schedule' && (
        <div className="space-y-4">
          {(section.content?.items || []).length === 0 ? (
            <p className="text-sm text-slate-500">Schedule items coming soon.</p>
          ) : (
            section.content.items.map((item, idx) => (
              <div
                key={idx}
                className="flex flex-col sm:flex-row sm:items-start gap-3 p-4 rounded-xl bg-slate-50 border border-slate-100"
              >
                <span
                  className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-md text-white shrink-0 w-fit"
                  style={{ backgroundColor: primaryColor }}
                >
                  <Clock className="h-3 w-3" />
                  {item.time || 'TBA'}
                </span>
                <div className="min-w-0">
                  <h3 className="font-semibold text-slate-900">{item.title || 'Session'}</h3>
                  {item.speaker && (
                    <p className="text-xs font-medium text-slate-500 mt-0.5">By {item.speaker}</p>
                  )}
                  {item.description && (
                    <p className="text-sm text-slate-600 mt-1.5">{item.description}</p>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {section.type === 'speakers' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {(section.content?.speakers || []).map((sp, idx) => (
            <div
              key={idx}
              className="flex items-start gap-4 p-4 rounded-xl border border-slate-200 bg-slate-50/60"
            >
              {sp.avatarUrl ? (
                <img
                  src={sp.avatarUrl}
                  alt={sp.name}
                  className="h-14 w-14 rounded-full object-cover border border-slate-200 shrink-0"
                />
              ) : (
                <div
                  className="h-14 w-14 rounded-full flex items-center justify-center text-white font-bold text-lg shrink-0"
                  style={{ backgroundColor: primaryColor }}
                >
                  {(sp.name || 'S').charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <h3 className="font-semibold text-slate-900">{sp.name || 'Speaker Name'}</h3>
                {(sp.role || sp.company) && (
                  <p className="text-xs font-medium text-slate-500">
                    {[sp.role, sp.company].filter(Boolean).join(' · ')}
                  </p>
                )}
                {sp.bio && <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{sp.bio}</p>}
              </div>
            </div>
          ))}
        </div>
      )}

      {section.type === 'sponsors' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {(section.content?.sponsors || []).map((spon, idx) => (
            <div
              key={idx}
              className="flex flex-col items-center justify-center text-center p-4 rounded-xl border border-slate-200 bg-white"
            >
              {spon.logoUrl ? (
                <img
                  src={spon.logoUrl}
                  alt={spon.name}
                  className="h-12 object-contain mb-2"
                />
              ) : (
                <div className="h-10 w-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600 font-bold mb-2">
                  {(spon.name || 'P').charAt(0).toUpperCase()}
                </div>
              )}
              <p className="text-sm font-semibold text-slate-900">{spon.name || 'Sponsor'}</p>
              {spon.tier && <span className="text-xs text-slate-500">{spon.tier}</span>}
              {spon.websiteUrl && (
                <a
                  href={spon.websiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-xs hover:underline"
                  style={{ color: primaryColor }}
                >
                  Visit <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          ))}
        </div>
      )}

      {section.type === 'venue' && (
        <div className="space-y-2 text-sm text-slate-700">
          {section.content?.venueName && (
            <p className="font-semibold text-slate-900 flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0" style={{ color: primaryColor }} />
              {section.content.venueName}
            </p>
          )}
          {section.content?.address && <p className="text-slate-600 pl-6">{section.content.address}</p>}
          {section.content?.instructions && (
            <p className="text-slate-600 pl-6">{section.content.instructions}</p>
          )}
          {section.content?.mapLink && (
            <a
              href={section.content.mapLink}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 pl-6 font-medium hover:underline"
              style={{ color: primaryColor }}
            >
              Open Map <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      )}

      {section.type === 'faqs' && (
        <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
          {(section.content?.items || []).map((faq, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div key={idx} className="bg-white">
                <button
                  type="button"
                  onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                  className="w-full px-4 py-3 text-left flex items-center justify-between gap-3 text-sm font-semibold text-slate-900 hover:bg-slate-50"
                >
                  <span>{faq.question || 'Question'}</span>
                  {isOpen ? (
                    <ChevronUp className="h-4 w-4 text-slate-500 shrink-0" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-slate-500 shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <div className="px-4 pb-3 text-sm text-slate-600">
                    {faq.answer || 'Answer coming soon.'}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {section.type === 'contact' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          {section.content?.organizerName && (
            <div className="flex items-center gap-2 text-slate-700">
              <User className="h-4 w-4 shrink-0" style={{ color: primaryColor }} />
              <span>{section.content.organizerName}</span>
            </div>
          )}
          {section.content?.email && (
            <div className="flex items-center gap-2 text-slate-700">
              <Mail className="h-4 w-4 shrink-0" style={{ color: primaryColor }} />
              <span className="truncate">{section.content.email}</span>
            </div>
          )}
          {section.content?.phone && (
            <div className="flex items-center gap-2 text-slate-700">
              <Phone className="h-4 w-4 shrink-0" style={{ color: primaryColor }} />
              <span>{section.content.phone}</span>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

/**
 * Shared WYSIWYG Landing Page Renderer used in both Builder Preview and Public Event Page.
 */
export default function LandingPageRenderer({
  event,
  landingPage,
  registrationSlot = null,
  onRegisterCtaClick = null,
}) {
  const theme = landingPage?.theme_config || {
    primaryColor: '#2563eb',
    accentColor: '#f59e0b',
    backgroundColor: '#ffffff',
    fontFamily: 'Inter',
  };

  const templateKey = landingPage?.template_key || 'modern-classic';
  const bannerUrl = landingPage?.custom_banner_url || event?.banner_url;
  const heading = landingPage?.hero_heading || event?.title || 'Event Title';
  const subheading = landingPage?.hero_subheading || '';
  const highlights = landingPage?.highlights || [];
  const sections = [...(landingPage?.sections || [])].sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0)
  );

  const isMinimal = templateKey === 'minimal-editorial';
  const isBold = templateKey === 'bold-hero';

  return (
    <div
      style={{
        backgroundColor: theme.backgroundColor,
        fontFamily: `"${theme.fontFamily}", Inter, system-ui, sans-serif`,
      }}
      className="min-h-full text-slate-900"
    >
      {/* Hero Section */}
      {isBold ? (
        <div
          className="relative overflow-hidden text-white"
          style={{
            background: `linear-gradient(135deg, ${theme.primaryColor}, #0f172a)`,
          }}
        >
          {bannerUrl && (
            <img
              src={bannerUrl}
              alt={heading}
              className="absolute inset-0 w-full h-full object-cover opacity-25"
            />
          )}
          <div className="relative max-w-6xl mx-auto px-6 py-16 sm:py-20">
            <div className="flex items-center gap-3 mb-4 flex-wrap">
              {event?.logo_url && (
                <img
                  src={event.logo_url}
                  alt={event.title}
                  className="h-12 w-12 rounded-xl object-cover bg-white p-1"
                />
              )}
              <span
                className="px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider text-slate-950"
                style={{ backgroundColor: theme.accentColor }}
              >
                {event?.category || 'Event'}
              </span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight max-w-3xl">
              {heading}
            </h1>
            {subheading && (
              <p className="mt-4 text-base sm:text-lg text-white/90 max-w-2xl">{subheading}</p>
            )}
            <div className="mt-6 flex flex-wrap items-center gap-4 text-sm text-white/90">
              {event?.event_date && (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-4 w-4" />
                  {new Date(event.event_date).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                  {event?.start_time ? ` · ${event.start_time.slice(0, 5)}` : ''}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                {event?.mode === 'online' ? (
                  <>
                    <Globe className="h-4 w-4" /> Online Event
                  </>
                ) : (
                  <>
                    <MapPin className="h-4 w-4" /> {event?.venue_name || event?.mode}
                  </>
                )}
              </span>
            </div>
            {highlights.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-2">
                {highlights.map((h, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-white/15 backdrop-blur-sm"
                  >
                    <Sparkles className="h-3 w-3" /> {h}
                  </span>
                ))}
              </div>
            )}
            {onRegisterCtaClick && (
              <button
                type="button"
                onClick={onRegisterCtaClick}
                className="mt-8 px-6 py-3 rounded-xl font-semibold text-slate-950 shadow-lg transition-transform hover:scale-[1.02]"
                style={{ backgroundColor: theme.accentColor }}
              >
                Register Now
              </button>
            )}
          </div>
        </div>
      ) : isMinimal ? (
        <div className="border-b border-slate-200 bg-white/80">
          <div className="max-w-5xl mx-auto px-6 py-12">
            <p
              className="text-xs font-bold uppercase tracking-widest mb-2"
              style={{ color: theme.primaryColor }}
            >
              {event?.category || 'Event'} · {event?.mode || 'offline'}
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900">{heading}</h1>
            {subheading && <p className="mt-3 text-base text-slate-600 max-w-2xl">{subheading}</p>}
            {bannerUrl && (
              <img
                src={bannerUrl}
                alt={heading}
                className="mt-6 w-full h-64 sm:h-80 object-cover rounded-2xl border border-slate-200"
              />
            )}
            {highlights.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {highlights.map((h, i) => (
                  <span
                    key={i}
                    className="px-3 py-1 rounded-full text-xs font-medium border border-slate-200 bg-slate-50 text-slate-700"
                  >
                    {h}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* modern-classic */
        <div className="bg-white border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-6 py-10">
            {bannerUrl && (
              <div className="rounded-2xl overflow-hidden mb-8 border border-slate-200 h-56 sm:h-72 bg-slate-100">
                <img src={bannerUrl} alt={heading} className="w-full h-full object-cover" />
              </div>
            )}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="space-y-3 max-w-3xl">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span
                    className="px-3 py-1 rounded-full text-xs font-semibold text-white"
                    style={{ backgroundColor: theme.primaryColor }}
                  >
                    {event?.category || 'Event'}
                  </span>
                  {event?.event_date && (
                    <span className="text-xs font-medium text-slate-600 inline-flex items-center gap-1">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {new Date(event.event_date).toLocaleDateString()} ·{' '}
                      {event?.start_time?.slice(0, 5)}
                    </span>
                  )}
                </div>
                <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900">{heading}</h1>
                {subheading && <p className="text-base text-slate-600">{subheading}</p>}
                {highlights.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {highlights.map((h, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 rounded-md text-xs font-medium"
                        style={{
                          backgroundColor: `${theme.accentColor}22`,
                          color: '#0f172a',
                        }}
                      >
                        {h}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              {onRegisterCtaClick && (
                <button
                  type="button"
                  onClick={onRegisterCtaClick}
                  className="px-6 py-3 rounded-xl font-semibold text-white shadow-sm shrink-0"
                  style={{ backgroundColor: theme.primaryColor }}
                >
                  Register for Free
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Content + Optional Registration Column */}
      <div className="max-w-6xl mx-auto px-6 py-10">
        <div
          className={`grid gap-8 ${
            registrationSlot ? 'grid-cols-1 lg:grid-cols-12 items-start' : 'grid-cols-1'
          }`}
        >
          <div className={registrationSlot ? 'lg:col-span-7 space-y-6' : 'space-y-6'}>
            {sections.map((section) => (
              <SectionCard
                key={section.id}
                section={section}
                primaryColor={theme.primaryColor}
                accentColor={theme.accentColor}
                isMinimal={isMinimal}
              />
            ))}

            {event?.gallery_urls?.length > 0 && (
              <div className="bg-white/95 rounded-2xl border border-slate-200 p-6">
                <h2 className="text-xl font-bold text-slate-900 mb-4">Gallery</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {event.gallery_urls.map((url, idx) => (
                    <img
                      key={idx}
                      src={url}
                      alt={`Gallery ${idx + 1}`}
                      className="h-32 w-full object-cover rounded-lg border border-slate-200"
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {registrationSlot && (
            <div id="registration-section" className="lg:col-span-5 lg:sticky lg:top-6">
              {registrationSlot}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
