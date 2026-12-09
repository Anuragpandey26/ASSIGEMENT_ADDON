const { z } = require('zod');

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const eventIdParamSchema = z.object({
  eventId: z.string().uuid('Invalid event ID'),
});

const registrationParamSchema = z.object({
  eventId: z.string().uuid('Invalid event ID'),
  regId: z.string().uuid('Invalid registration ID'),
});

const listRegistrationsQuerySchema = z
  .object({
    q: z.string().trim().max(120).optional().default(''),
    ticketCategoryId: z
      .string()
      .trim()
      .optional()
      .default('')
      .refine((v) => !v || /^[0-9a-f-]{36}$/i.test(v), 'Invalid ticketCategoryId'),
    from: z
      .string()
      .trim()
      .optional()
      .default('')
      .refine((v) => !v || DATE_REGEX.test(v), 'from must be YYYY-MM-DD'),
    to: z
      .string()
      .trim()
      .optional()
      .default('')
      .refine((v) => !v || DATE_REGEX.test(v), 'to must be YYYY-MM-DD'),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(25),
  })
  .superRefine((data, ctx) => {
    if (data.from && data.to && data.to < data.from) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['to'],
        message: 'End date cannot be earlier than start date',
      });
    }
  });

module.exports = {
  eventIdParamSchema,
  registrationParamSchema,
  listRegistrationsQuerySchema,
};
