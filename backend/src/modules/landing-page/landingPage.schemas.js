const { z } = require('zod');

const TEMPLATE_KEYS = ['modern-classic', 'bold-hero', 'minimal-editorial'];
const FONT_FAMILIES = ['Inter', 'Poppins', 'Playfair Display', 'Space Grotesk', 'DM Sans'];
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

const optionalUrlOrPath = z
  .string()
  .trim()
  .optional()
  .nullable()
  .default('')
  .refine((val) => !val || val.startsWith('/uploads/') || /^https?:\/\/.+/.test(val), {
    message: 'Must be a valid URL or uploaded asset path',
  });

const aboutSectionSchema = z.object({
  id: z.string().min(1),
  type: z.literal('about'),
  title: z.string().trim().min(1).max(120),
  isVisible: z.boolean().default(true),
  order: z.number().int().min(0).optional(),
  content: z.object({
    body: z.string().max(10000).default(''),
  }),
});

const scheduleSectionSchema = z.object({
  id: z.string().min(1),
  type: z.literal('schedule'),
  title: z.string().trim().min(1).max(120),
  isVisible: z.boolean().default(true),
  order: z.number().int().min(0).optional(),
  content: z.object({
    items: z
      .array(
        z.object({
          time: z.string().trim().max(80).default(''),
          title: z.string().trim().max(160).default(''),
          speaker: z.string().trim().max(120).optional().default(''),
          description: z.string().trim().max(1000).optional().default(''),
        })
      )
      .max(50)
      .default([]),
  }),
});

const speakersSectionSchema = z.object({
  id: z.string().min(1),
  type: z.literal('speakers'),
  title: z.string().trim().min(1).max(120),
  isVisible: z.boolean().default(true),
  order: z.number().int().min(0).optional(),
  content: z.object({
    speakers: z
      .array(
        z.object({
          name: z.string().trim().max(120).default(''),
          role: z.string().trim().max(120).optional().default(''),
          company: z.string().trim().max(120).optional().default(''),
          bio: z.string().trim().max(1000).optional().default(''),
          avatarUrl: optionalUrlOrPath,
        })
      )
      .max(50)
      .default([]),
  }),
});

const sponsorsSectionSchema = z.object({
  id: z.string().min(1),
  type: z.literal('sponsors'),
  title: z.string().trim().min(1).max(120),
  isVisible: z.boolean().default(true),
  order: z.number().int().min(0).optional(),
  content: z.object({
    sponsors: z
      .array(
        z.object({
          name: z.string().trim().max(120).default(''),
          tier: z.string().trim().max(60).optional().default('Partner'),
          logoUrl: optionalUrlOrPath,
          websiteUrl: optionalUrlOrPath,
        })
      )
      .max(50)
      .default([]),
  }),
});

const venueSectionSchema = z.object({
  id: z.string().min(1),
  type: z.literal('venue'),
  title: z.string().trim().min(1).max(120),
  isVisible: z.boolean().default(true),
  order: z.number().int().min(0).optional(),
  content: z.object({
    venueName: z.string().trim().max(200).optional().default(''),
    address: z.string().trim().max(500).optional().default(''),
    instructions: z.string().trim().max(1000).optional().default(''),
    mapLink: optionalUrlOrPath,
  }),
});

const faqsSectionSchema = z.object({
  id: z.string().min(1),
  type: z.literal('faqs'),
  title: z.string().trim().min(1).max(120),
  isVisible: z.boolean().default(true),
  order: z.number().int().min(0).optional(),
  content: z.object({
    items: z
      .array(
        z.object({
          question: z.string().trim().max(300).default(''),
          answer: z.string().trim().max(2000).default(''),
        })
      )
      .max(40)
      .default([]),
  }),
});

const contactSectionSchema = z.object({
  id: z.string().min(1),
  type: z.literal('contact'),
  title: z.string().trim().min(1).max(120),
  isVisible: z.boolean().default(true),
  order: z.number().int().min(0).optional(),
  content: z.object({
    organizerName: z.string().trim().max(150).optional().default(''),
    email: z.string().trim().max(255).optional().default(''),
    phone: z.string().trim().max(40).optional().default(''),
  }),
});

const sectionSchema = z.discriminatedUnion('type', [
  aboutSectionSchema,
  scheduleSectionSchema,
  speakersSectionSchema,
  sponsorsSectionSchema,
  venueSectionSchema,
  faqsSectionSchema,
  contactSectionSchema,
]);

const themeConfigSchema = z.object({
  primaryColor: z.string().regex(HEX_COLOR, 'Invalid primary hex color').default('#2563eb'),
  accentColor: z.string().regex(HEX_COLOR, 'Invalid accent hex color').default('#f59e0b'),
  backgroundColor: z.string().regex(HEX_COLOR, 'Invalid background hex color').default('#ffffff'),
  fontFamily: z.enum(FONT_FAMILIES).default('Inter'),
});

const updateLandingPageSchema = z.object({
  template_key: z.enum(TEMPLATE_KEYS),
  hero_heading: z.string().trim().min(1, 'Hero heading is required').max(220),
  hero_subheading: z.string().trim().max(1000).optional().default(''),
  highlights: z.array(z.string().trim().min(1).max(80)).max(10).default([]),
  custom_banner_url: optionalUrlOrPath,
  theme_config: themeConfigSchema,
  sections: z.array(sectionSchema).max(25),
});

const eventIdParamSchema = z.object({
  eventId: z.string().uuid('Invalid event ID'),
});

module.exports = {
  TEMPLATE_KEYS,
  FONT_FAMILIES,
  eventIdParamSchema,
  updateLandingPageSchema,
};
