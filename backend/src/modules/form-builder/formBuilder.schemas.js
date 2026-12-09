const { z } = require('zod');

const FIELD_TYPES = [
  'short_text',
  'long_text',
  'email',
  'phone',
  'number',
  'dropdown',
  'radio',
  'checkbox',
  'date',
  'file',
];

const OPTION_TYPES = new Set(['dropdown', 'radio', 'checkbox']);

const eventIdParamSchema = z.object({
  eventId: z.string().uuid('Invalid event ID'),
});

const validationRulesSchema = z
  .object({
    minLength: z.coerce.number().int().min(0).max(5000).optional(),
    maxLength: z.coerce.number().int().min(1).max(10000).optional(),
    min: z.coerce.number().optional(),
    max: z.coerce.number().optional(),
  })
  .optional()
  .default({})
  .superRefine((rules, ctx) => {
    if (
      rules.minLength !== undefined &&
      rules.maxLength !== undefined &&
      rules.minLength > rules.maxLength
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['minLength'],
        message: 'minLength cannot exceed maxLength',
      });
    }
    if (rules.min !== undefined && rules.max !== undefined && rules.min > rules.max) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['min'],
        message: 'min cannot exceed max',
      });
    }
  });

const fieldConfigSchema = z
  .object({
    field_key: z
      .string()
      .trim()
      .regex(/^[a-z][a-z0-9_]{1,60}$/, 'field_key must be lowercase letters, numbers, or underscores'),
    label: z.string().trim().min(1, 'Field label is required').max(150),
    field_type: z.enum(FIELD_TYPES),
    placeholder: z.string().trim().max(200).optional().nullable().default(''),
    is_required: z.boolean().default(false),
    options: z.array(z.string().trim().min(1, 'Option cannot be empty').max(120)).max(50).default([]),
    validation_rules: validationRulesSchema,
  })
  .superRefine((field, ctx) => {
    if (OPTION_TYPES.has(field.field_type) && (!field.options || field.options.length === 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['options'],
        message: `${field.field_type} field requires at least one option`,
      });
    }
  });

const replaceFormFieldsSchema = z
  .object({
    fields: z.array(fieldConfigSchema).min(1, 'At least one registration field is required').max(40),
  })
  .superRefine((data, ctx) => {
    const seenKeys = new Set();
    let hasRequiredEmail = false;

    data.fields.forEach((field, idx) => {
      if (seenKeys.has(field.field_key)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['fields', idx, 'field_key'],
          message: `Duplicate field key "${field.field_key}"`,
        });
      }
      seenKeys.add(field.field_key);

      if (field.field_type === 'email' && field.is_required) {
        hasRequiredEmail = true;
      }
    });

    if (!hasRequiredEmail) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['fields'],
        message: 'At least one required email field is required to send confirmation emails',
      });
    }
  });

module.exports = {
  FIELD_TYPES,
  OPTION_TYPES,
  eventIdParamSchema,
  replaceFormFieldsSchema,
};
