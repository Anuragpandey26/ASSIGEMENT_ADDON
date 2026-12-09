const { z } = require('zod');

const adminLoginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

const orgIdParamSchema = z.object({
  orgId: z.string().uuid('Invalid organization ID'),
});

const eventIdParamSchema = z.object({
  eventId: z.string().uuid('Invalid event ID'),
});

const toggleOrgStatusSchema = z.object({
  is_active: z.boolean(),
});

const moderateEventSchema = z
  .object({
    action: z.enum(['takedown', 'restore']),
    reason: z.string().trim().max(1000).optional().default(''),
  })
  .superRefine((data, ctx) => {
    if (data.action === 'takedown' && data.reason.length < 5) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['reason'],
        message: 'Takedown reason must be at least 5 characters',
      });
    }
  });

const adminListQuerySchema = z.object({
  search: z.string().trim().max(120).optional().default(''),
  status: z.string().trim().max(40).optional().default('all'),
  category: z.string().trim().max(80).optional().default('all'),
  mode: z.string().trim().max(20).optional().default('all'),
});

module.exports = {
  adminLoginSchema,
  orgIdParamSchema,
  eventIdParamSchema,
  toggleOrgStatusSchema,
  moderateEventSchema,
  adminListQuerySchema,
};
