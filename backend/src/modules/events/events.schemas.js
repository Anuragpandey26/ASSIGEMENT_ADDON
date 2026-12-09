const { z } = require('zod');

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_REGEX = /^\d{2}:\d{2}(:\d{2})?$/;

const optionalUrl = z
  .string()
  .trim()
  .optional()
  .default('')
  .refine((val) => !val || /^https?:\/\/.+/.test(val), {
    message: 'Must be a valid http:// or https:// URL',
  });

const eventIdParamSchema = z.object({
  eventId: z.string().uuid('Invalid event ID'),
});

const listEventsQuerySchema = z.object({
  status: z
    .enum(['all', 'draft', 'published', 'closed', 'cancelled', 'taken_down'])
    .optional()
    .default('all'),
  category: z.string().trim().max(80).optional().default('all'),
  mode: z.enum(['all', 'online', 'offline', 'hybrid']).optional().default('all'),
  search: z.string().trim().max(120).optional().default(''),
});

const baseEventObject = z.object({
  title: z.string().trim().min(3, 'Event title must be at least 3 characters').max(200),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(10000),
  category: z.string().trim().min(2, 'Category is required').max(80),
  event_date: z.string().regex(DATE_REGEX, 'Event date must be YYYY-MM-DD'),
  end_date: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v === '' ? null : v))
    .refine((v) => v === null || v === undefined || DATE_REGEX.test(v), {
      message: 'End date must be YYYY-MM-DD',
    }),
  start_time: z.string().regex(TIME_REGEX, 'Start time must be HH:MM'),
  end_time: z.string().regex(TIME_REGEX, 'End time must be HH:MM'),
  mode: z.enum(['online', 'offline', 'hybrid']),
  venue_name: z.string().trim().max(200).optional().default(''),
  venue_address: z.string().trim().max(1000).optional().default(''),
  online_meeting_url: optionalUrl,
  organizer_name: z.string().trim().min(2, 'Organizer name is required').max(150),
  contact_email: z.string().trim().email('Valid contact email is required').max(255),
  contact_phone: z.string().trim().max(30).optional().default(''),
  promo_video_url: optionalUrl,
});

function validateEventRules(data, ctx) {
  if (data.end_date && data.end_date < data.event_date) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['end_date'],
      message: 'End date cannot be earlier than event date',
    });
  }

  const sameDay = !data.end_date || data.end_date === data.event_date;
  if (sameDay && data.start_time && data.end_time && data.end_time <= data.start_time) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['end_time'],
      message: 'End time must be after start time',
    });
  }

  if ((data.mode === 'offline' || data.mode === 'hybrid') && !data.venue_name) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['venue_name'],
      message: 'Venue name is required for offline or hybrid events',
    });
  }

  if ((data.mode === 'online' || data.mode === 'hybrid') && !data.online_meeting_url) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['online_meeting_url'],
      message: 'Meeting link is required for online or hybrid events',
    });
  }
}

const createEventSchema = baseEventObject.superRefine(validateEventRules);

const updateEventSchema = baseEventObject.superRefine(validateEventRules);

const updateStatusSchema = z.object({
  status: z.enum(['draft', 'published', 'closed', 'cancelled']),
});

module.exports = {
  eventIdParamSchema,
  listEventsQuerySchema,
  createEventSchema,
  updateEventSchema,
  updateStatusSchema,
  validateEventRules,
};
