const { z } = require('zod');

const eventIdParamSchema = z.object({
  eventId: z.string().uuid('Invalid event ID'),
});

const ticketParamSchema = z.object({
  eventId: z.string().uuid('Invalid event ID'),
  ticketId: z.string().uuid('Invalid ticket category ID'),
});

const createTicketSchema = z.object({
  name: z.string().trim().min(1, 'Ticket name is required').max(100),
  description: z.string().trim().max(500).optional().nullable().default(''),
  quantity: z.coerce.number().int('Quantity must be a whole number').min(1, 'Quantity must be at least 1').max(1000000),
  is_active: z.boolean().optional().default(true),
});

const updateTicketSchema = z.object({
  name: z.string().trim().min(1, 'Ticket name is required').max(100),
  description: z.string().trim().max(500).optional().nullable().default(''),
  quantity: z.coerce.number().int('Quantity must be a whole number').min(0, 'Quantity cannot be negative').max(1000000),
  is_active: z.boolean().default(true),
});

const optionalDateTime = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((v) => {
    if (v === undefined || v === null || String(v).trim() === '') return null;
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? 'INVALID_DATE' : d.toISOString();
  })
  .refine((v) => v !== 'INVALID_DATE', {
    message: 'Invalid registration date/time',
  });

const updateTicketSettingsSchema = z
  .object({
    max_capacity: z
      .union([z.coerce.number().int().positive('Max capacity must be greater than 0').max(1000000), z.literal(''), z.null(), z.undefined()])
      .transform((v) => (v === '' || v === undefined ? null : v)),
    registration_start_at: optionalDateTime,
    registration_end_at: optionalDateTime,
  })
  .superRefine((data, ctx) => {
    if (
      data.registration_start_at &&
      data.registration_end_at &&
      new Date(data.registration_end_at) <= new Date(data.registration_start_at)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['registration_end_at'],
        message: 'Registration end date must be after start date',
      });
    }
  });

module.exports = {
  eventIdParamSchema,
  ticketParamSchema,
  createTicketSchema,
  updateTicketSchema,
  updateTicketSettingsSchema,
};
