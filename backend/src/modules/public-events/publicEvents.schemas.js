const { z } = require('zod');

const slugParamSchema = z.object({
  slug: z.string().trim().min(1).max(220),
});

const regCodeParamSchema = z.object({
  code: z.string().trim().min(4).max(32),
});

const confirmationQuerySchema = z.object({
  token: z.string().trim().min(10, 'Valid confirmation token is required'),
});

const ticketHtmlQuerySchema = z.object({
  token: z.string().trim().min(10, 'Valid confirmation token is required'),
  download: z.enum(['0', '1']).optional().default('0'),
  autoprint: z.enum(['0', '1']).optional().default('0'),
});

const reportEventSchema = z.object({
  reporter_email: z
    .string()
    .trim()
    .email('Valid email is required')
    .optional()
    .or(z.literal(''))
    .default(''),
  reason: z.string().trim().min(5, 'Please describe the reason (at least 5 characters)').max(1000),
});

module.exports = {
  slugParamSchema,
  regCodeParamSchema,
  confirmationQuerySchema,
  ticketHtmlQuerySchema,
  reportEventSchema,
};
