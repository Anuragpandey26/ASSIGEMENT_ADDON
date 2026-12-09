const { z } = require('zod');

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Organization name must be at least 2 characters').max(150),
  email: z.string().trim().email('Please provide a valid email address').max(255),
  phone: z
    .string()
    .trim()
    .min(7, 'Phone number must be at least 7 digits')
    .max(30)
    .regex(/^[+\d\s()-]+$/, 'Invalid phone number format'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128),
  description: z
    .string()
    .trim()
    .max(2000, 'Description cannot exceed 2000 characters')
    .optional()
    .default(''),
});

const loginSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

module.exports = {
  registerSchema,
  loginSchema,
};
