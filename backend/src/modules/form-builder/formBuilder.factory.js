const { z } = require('zod');

const PHONE_REGEX = /^[+\d\s()-]{7,20}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Factory that converts DB-stored form field definitions into a strict runtime Zod schema.
 */
function buildDynamicRegistrationSchema(fields) {
  const shape = {};

  for (const field of fields) {
    const rules = field.validation_rules || {};
    const required = Boolean(field.is_required);
    const label = field.label || field.field_key;
    let schema;

    switch (field.field_type) {
      case 'short_text':
      case 'long_text': {
        let str = z.string().trim();
        if (required) {
          str = str.min(1, `${label} is required`);
        }
        if (rules.minLength !== undefined) {
          str = str.refine(
            (val) => (!required && val === '') || val.length >= rules.minLength,
            `${label} must be at least ${rules.minLength} characters`
          );
        }
        if (rules.maxLength !== undefined) {
          str = str.max(rules.maxLength, `${label} must be at most ${rules.maxLength} characters`);
        }
        schema = required ? str : str.optional().default('');
        break;
      }

      case 'email': {
        let str = z.string().trim();
        if (required) {
          str = str.min(1, `${label} is required`).email(`${label} must be a valid email`);
        } else {
          str = str.refine(
            (val) => val === '' || z.string().email().safeParse(val).success,
            `${label} must be a valid email`
          );
        }
        schema = required ? str : str.optional().default('');
        break;
      }

      case 'phone': {
        let str = z.string().trim();
        if (required) {
          str = str
            .min(1, `${label} is required`)
            .regex(PHONE_REGEX, `${label} must be a valid phone number`);
        } else {
          str = str.refine(
            (val) => val === '' || PHONE_REGEX.test(val),
            `${label} must be a valid phone number`
          );
        }
        schema = required ? str : str.optional().default('');
        break;
      }

      case 'number': {
        schema = z.any().superRefine((val, ctx) => {
          const isEmpty = val === undefined || val === null || val === '';
          if (isEmpty) {
            if (required) {
              ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${label} is required` });
            }
            return;
          }
          const num = Number(val);
          if (!Number.isFinite(num)) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${label} must be a valid number` });
            return;
          }
          if (rules.min !== undefined && num < rules.min) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: `${label} must be at least ${rules.min}`,
            });
          }
          if (rules.max !== undefined && num > rules.max) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: `${label} must be at most ${rules.max}`,
            });
          }
        });
        break;
      }

      case 'dropdown':
      case 'radio': {
        const allowed = new Set(field.options || []);
        let str = z.string().trim();
        if (required) {
          str = str.min(1, `Please select an option for ${label}`);
        }
        str = str.refine(
          (val) => (!required && val === '') || allowed.has(val),
          `Invalid selection for ${label}`
        );
        schema = required ? str : str.optional().default('');
        break;
      }

      case 'checkbox': {
        const allowed = new Set(field.options || []);
        let arr = z.array(z.string());
        if (required) {
          arr = arr.min(1, `Select at least one option for ${label}`);
        }
        arr = arr.refine(
          (vals) => vals.every((v) => allowed.has(v)),
          `Invalid option selected for ${label}`
        );
        schema = required ? arr : arr.optional().default([]);
        break;
      }

      case 'date': {
        let str = z.string().trim();
        if (required) {
          str = str.min(1, `${label} is required`).regex(DATE_REGEX, `${label} must be YYYY-MM-DD`);
        } else {
          str = str.refine(
            (val) => val === '' || DATE_REGEX.test(val),
            `${label} must be YYYY-MM-DD`
          );
        }
        schema = required ? str : str.optional().default('');
        break;
      }

      case 'file': {
        let str = z.string().trim();
        if (required) {
          str = str.min(1, `${label} file is required`);
        }
        schema = required ? str : str.optional().default('');
        break;
      }

      default:
        schema = z.any();
    }

    shape[field.field_key] = schema;
  }

  return z.object(shape);
}

module.exports = {
  buildDynamicRegistrationSchema,
};
