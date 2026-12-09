const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { getPrisma, closePrisma, parseDateOnly, parseTimeOnly } = require('../src/config/prisma');
const logger = require('../src/shared/utils/logger');

function daysFromToday(days) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function timestampDaysAgo(daysAgo, hourOffset = 10) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - daysAgo);
  d.setUTCHours(hourOffset, (daysAgo * 13) % 60, 0, 0);
  return d;
}

function buildRichSections(event, orgName) {
  return [
    {
      id: `sec-about-${event.slug}`,
      type: 'about',
      title: 'About the Event',
      isVisible: true,
      order: 0,
      content: {
        body: `${event.description}\n\nJoin practitioners, builders, and community leaders hosted by ${orgName} for hands-on sessions, live demos, and networking.`,
      },
    },
    {
      id: `sec-schedule-${event.slug}`,
      type: 'schedule',
      title: 'Event Schedule',
      isVisible: true,
      order: 1,
      content: {
        items: [
          {
            time: '09:30 - 10:15',
            title: 'Check-In, Coffee & Networking',
            speaker: 'Organizing Team',
            description: 'Badge pickup via QR pass and morning refreshments.',
          },
          {
            time: '10:15 - 11:30',
            title: `Opening Keynote: Building at Scale`,
            speaker: 'Aarav Mehta',
            description: 'Architectural lessons, real-world benchmarks, and live Q&A.',
          },
          {
            time: '11:45 - 13:15',
            title: 'Hands-On Workshop & Live Demo Lab',
            speaker: 'Priya Nair',
            description: 'Interactive deep-dive session with practical takeaways.',
          },
          {
            time: '14:15 - 16:30',
            title: 'Lightning Talks & Closing Panel',
            speaker: 'Panel Guests',
            description: 'Community showcase, awards, and closing remarks.',
          },
        ],
      },
    },
    {
      id: `sec-speakers-${event.slug}`,
      type: 'speakers',
      title: 'Speakers & Guests',
      isVisible: true,
      order: 2,
      content: {
        speakers: [
          {
            name: 'Aarav Mehta',
            role: 'Principal Systems Architect',
            company: 'CloudScale Labs',
            bio: '12+ years building distributed platforms and developer tooling.',
            avatarUrl: '',
          },
          {
            name: 'Priya Nair',
            role: 'Head of Product Engineering',
            company: 'NovaStack',
            bio: 'Leads full-stack AI product teams and mentors early-stage founders.',
            avatarUrl: '',
          },
          {
            name: 'Rohan Kulkarni',
            role: 'Staff Security Engineer',
            company: 'ShieldOps',
            bio: 'Focuses on multi-tenant isolation, API security, and zero-trust infra.',
            avatarUrl: '',
          },
        ],
      },
    },
    {
      id: `sec-sponsors-${event.slug}`,
      type: 'sponsors',
      title: 'Sponsors & Partners',
      isVisible: true,
      order: 3,
      content: {
        sponsors: [
          { name: 'Addon Cloud', tier: 'Title Sponsor', logoUrl: '', websiteUrl: 'https://example.com' },
          { name: 'DevPulse HQ', tier: 'Gold Partner', logoUrl: '', websiteUrl: 'https://example.com' },
          { name: 'ByteCraft Community', tier: 'Community Partner', logoUrl: '', websiteUrl: 'https://example.com' },
        ],
      },
    },
    {
      id: `sec-venue-${event.slug}`,
      type: 'venue',
      title: 'Venue Details',
      isVisible: true,
      order: 4,
      content: {
        venueName: event.venue_name || 'Online Interactive Stage',
        address: event.venue_address || 'Streaming link emailed upon registration',
        instructions: 'Bring your QR confirmation pass (digital or PDF) for fast check-in.',
        mapLink: 'https://maps.google.com',
      },
    },
    {
      id: `sec-faqs-${event.slug}`,
      type: 'faqs',
      title: 'Frequently Asked Questions',
      isVisible: true,
      order: 5,
      content: {
        items: [
          {
            question: 'Is registration completely free?',
            answer: 'Yes! All ticket categories are 100% free while seats remain available.',
          },
          {
            question: 'How do I receive my ticket?',
            answer: 'Right after submitting the form you receive a confirmation page with a downloadable QR pass and PDF view.',
          },
          {
            question: 'Can students and working professionals both attend?',
            answer: 'Absolutely — choose the Student Pass or General Admission tier when registering.',
          },
        ],
      },
    },
    {
      id: `sec-contact-${event.slug}`,
      type: 'contact',
      title: 'Contact Information',
      isVisible: true,
      order: 6,
      content: {
        organizerName: event.organizer_name,
        email: event.contact_email,
        phone: event.contact_phone || '+91 98765 43210',
      },
    },
  ];
}

const RICH_FORM_FIELDS = [
  {
    field_key: 'full_name',
    label: 'Full Name',
    field_type: 'short_text',
    placeholder: 'Enter your full name',
    is_required: true,
    options: [],
    validation_rules: { minLength: 2, maxLength: 100 },
  },
  {
    field_key: 'email',
    label: 'Email Address',
    field_type: 'email',
    placeholder: 'you@example.com',
    is_required: true,
    options: [],
    validation_rules: {},
  },
  {
    field_key: 'phone',
    label: 'Phone Number',
    field_type: 'phone',
    placeholder: '+91 98765 43210',
    is_required: true,
    options: [],
    validation_rules: {},
  },
  {
    field_key: 'organization_or_college',
    label: 'College / Company',
    field_type: 'short_text',
    placeholder: 'IIT Delhi / Acme Corp',
    is_required: true,
    options: [],
    validation_rules: {},
  },
  {
    field_key: 'role_track',
    label: 'Role / Track',
    field_type: 'dropdown',
    placeholder: 'Select your role',
    is_required: true,
    options: ['Student', 'Software Engineer', 'Product / Design', 'Founder / Lead'],
    validation_rules: {},
  },
  {
    field_key: 'tshirt_size',
    label: 'T-Shirt Size',
    field_type: 'radio',
    placeholder: '',
    is_required: false,
    options: ['S', 'M', 'L', 'XL'],
    validation_rules: {},
  },
  {
    field_key: 'interests',
    label: 'Topics of Interest',
    field_type: 'checkbox',
    placeholder: '',
    is_required: false,
    options: ['AI & ML', 'Full-Stack Web', 'Cloud & DevOps', 'UI/UX Design'],
    validation_rules: {},
  },
  {
    field_key: 'experience_years',
    label: 'Years of Experience',
    field_type: 'number',
    placeholder: '0 - 20',
    is_required: false,
    options: [],
    validation_rules: { min: 0, max: 50 },
  },
  {
    field_key: 'expectations',
    label: 'What do you hope to learn?',
    field_type: 'long_text',
    placeholder: 'Share your goals for this event...',
    is_required: false,
    options: [],
    validation_rules: { maxLength: 500 },
  },
];

const DEMO_ATTENDEES = [
  ['Ananya Sharma', 'ananya.sharma@demo.in', '+91 98111 10001', 'IIT Delhi', 'Student', 'M', ['AI & ML', 'Full-Stack Web'], 1],
  ['Vikramaditya Rao', 'vikram.rao@demo.in', '+91 98111 10002', 'Flipkart', 'Software Engineer', 'L', ['Cloud & DevOps', 'Full-Stack Web'], 4],
  ['Meera Krishnan', 'meera.k@demo.in', '+91 98111 10003', 'NIT Trichy', 'Student', 'S', ['UI/UX Design', 'AI & ML'], 0],
  ['Siddharth Verma', 'sid.verma@demo.in', '+91 98111 10004', 'Razorpay', 'Product / Design', 'M', ['UI/UX Design'], 5],
  ['Kabir Malhotra', 'kabir.m@demo.in', '+91 98111 10005', 'Zomato', 'Software Engineer', 'XL', ['Cloud & DevOps'], 3],
  ['Ishita Banerjee', 'ishita.b@demo.in', '+91 98111 10006', 'Jadavpur University', 'Student', 'S', ['AI & ML'], 1],
  ['Arjun Deshmukh', 'arjun.d@demo.in', '+91 98111 10007', 'Postman', 'Founder / Lead', 'L', ['Full-Stack Web', 'Cloud & DevOps'], 7],
  ['Neha Joshi', 'neha.joshi@demo.in', '+91 98111 10008', 'BITS Pilani', 'Student', 'M', ['Full-Stack Web'], 0],
  ['Raghavendra Iyer', 'raghav.iyer@demo.in', '+91 98111 10009', 'Freshworks', 'Software Engineer', 'L', ['AI & ML', 'Cloud & DevOps'], 6],
  ['Tanvi Kapoor', 'tanvi.k@demo.in', '+91 98111 10010', 'CRED', 'Product / Design', 'S', ['UI/UX Design', 'Full-Stack Web'], 4],
  ['Devansh Patel', 'devansh.p@demo.in', '+91 98111 10011', 'DAIICT', 'Student', 'M', ['Full-Stack Web'], 1],
  ['Shruti Kulkarni', 'shruti.k@demo.in', '+91 98111 10012', 'Atlassian', 'Software Engineer', 'M', ['Cloud & DevOps'], 5],
  ['Aditya Narayan', 'aditya.n@demo.in', '+91 98111 10013', 'IIIT Hyderabad', 'Student', 'L', ['AI & ML'], 2],
  ['Kavya Menon', 'kavya.m@demo.in', '+91 98111 10014', 'Swiggy', 'Product / Design', 'S', ['UI/UX Design'], 3],
  ['Pranav Singhania', 'pranav.s@demo.in', '+91 98111 10015', 'Zerodha', 'Software Engineer', 'XL', ['Full-Stack Web', 'Cloud & DevOps'], 6],
  ['Riya Chatterjee', 'riya.c@demo.in', '+91 98111 10016', 'DTU Delhi', 'Student', 'S', ['AI & ML', 'UI/UX Design'], 1],
  ['Harshvardhan Gupta', 'harsh.g@demo.in', '+91 98111 10017', 'Meesho', 'Founder / Lead', 'L', ['AI & ML', 'Full-Stack Web'], 8],
  ['Pooja Reddy', 'pooja.r@demo.in', '+91 98111 10018', 'Vellore Institute', 'Student', 'M', ['Full-Stack Web'], 0],
];

async function upsertEventBundle(prisma, org, spec) {
  const existing = await prisma.event.findUnique({ where: { slug: spec.slug } });
  let event;

  if (!existing) {
    event = await prisma.event.create({
      data: {
        organization_id: org.id,
        title: spec.title,
        slug: spec.slug,
        description: spec.description,
        category: spec.category,
        event_date: parseDateOnly(spec.event_date),
        end_date: spec.end_date ? parseDateOnly(spec.end_date) : null,
        start_time: parseTimeOnly(spec.start_time || '09:30'),
        end_time: parseTimeOnly(spec.end_time || '17:30'),
        mode: spec.mode,
        venue_name: spec.venue_name || null,
        venue_address: spec.venue_address || null,
        online_meeting_url: spec.online_meeting_url || null,
        organizer_name: org.name,
        contact_email: org.email,
        contact_phone: org.phone,
        promo_video_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        max_capacity: spec.max_capacity || null,
        registration_start_at: spec.registration_start_at || null,
        registration_end_at: spec.registration_end_at || null,
        status: spec.status,
        takedown_reason: spec.takedown_reason || null,
      },
    });
  } else {
    event = existing;
  }

  // Ensure Landing Page exists with rich sections
  await prisma.eventLandingPage.upsert({
    where: { event_id: event.id },
    update: {},
    create: {
      event_id: event.id,
      template_key: spec.template_key || 'bold-hero',
      hero_heading: spec.title,
      hero_subheading: spec.description,
      highlights: spec.highlights || ['Free Entry', 'Live Q&A', 'QR Pass', 'Certificate'],
      theme_config: spec.theme_config || {
        primaryColor: '#4f46e5',
        accentColor: '#f59e0b',
        backgroundColor: '#f8fafc',
        fontFamily: 'Space Grotesk',
      },
      sections: buildRichSections(
        {
          ...spec,
          organizer_name: org.name,
          contact_email: org.email,
          contact_phone: org.phone,
        },
        org.name
      ),
    },
  });

  // Ensure rich Form Fields exist
  const existingFields = await prisma.eventFormField.count({ where: { event_id: event.id } });
  if (existingFields <= 3) {
    await prisma.eventFormField.deleteMany({ where: { event_id: event.id } });
    await prisma.eventFormField.createMany({
      data: RICH_FORM_FIELDS.map((f, idx) => ({
        event_id: event.id,
        ...f,
        sort_order: idx,
      })),
    });
  }

  // Ensure Ticket Categories exist
  const ticketMap = {};
  for (let i = 0; i < (spec.tickets || []).length; i += 1) {
    const tSpec = spec.tickets[i];
    const t = await prisma.ticketCategory.upsert({
      where: { event_id_name: { event_id: event.id, name: tSpec.name } },
      update: {},
      create: {
        event_id: event.id,
        name: tSpec.name,
        description: tSpec.description,
        quantity: tSpec.quantity,
        registered_count: 0,
        sort_order: i,
        is_active: tSpec.is_active !== false,
      },
    });
    ticketMap[tSpec.name] = t;
  }

  // Seed Registrations if none exist yet for this event
  if (spec.registrationsCount > 0) {
    const currentRegs = await prisma.registration.count({ where: { event_id: event.id } });
    if (currentRegs === 0) {
      const ticketList = Object.values(ticketMap).filter((t) => t.is_active);
      if (ticketList.length > 0) {
        const countByTicket = {};
        const count = Math.min(spec.registrationsCount, DEMO_ATTENDEES.length);
        for (let i = 0; i < count; i += 1) {
          const att = DEMO_ATTENDEES[i];
          const chosenTicket = ticketList[i % ticketList.length];
          const used = countByTicket[chosenTicket.id] || 0;
          if (used >= chosenTicket.quantity) continue;
          countByTicket[chosenTicket.id] = used + 1;

          const dayBucket = i % 7;
          const regCode = `REG-27-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
          const qrToken = crypto.randomBytes(20).toString('hex');

          await prisma.registration.create({
            data: {
              registration_code: regCode,
              event_id: event.id,
              ticket_category_id: chosenTicket.id,
              participant_name: att[0],
              participant_email: `${spec.slug.slice(0, 8)}.${att[1]}`,
              participant_phone: att[2],
              form_responses: {
                full_name: att[0],
                email: `${spec.slug.slice(0, 8)}.${att[1]}`,
                phone: att[2],
                organization_or_college: att[3],
                role_track: att[4],
                tshirt_size: att[5],
                interests: att[6],
                experience_years: att[7],
                expectations: 'Excited to connect with peers and learn practical insights!',
              },
              qr_token: qrToken,
              status: 'confirmed',
              email_status: 'sent',
              created_at: timestampDaysAgo(dayBucket, 9 + (i % 9)),
            },
          });
        }

        for (const [ticketId, inc] of Object.entries(countByTicket)) {
          await prisma.ticketCategory.update({
            where: { id: ticketId },
            data: { registered_count: inc },
          });
        }
      }
    }
  }

  // Seed Event Reports if specified
  if (spec.reports && spec.reports.length > 0) {
    const existingReports = await prisma.eventReport.count({ where: { event_id: event.id } });
    if (existingReports === 0) {
      for (const rep of spec.reports) {
        await prisma.eventReport.create({
          data: {
            event_id: event.id,
            reporter_email: rep.email,
            reason: rep.reason,
            status: rep.status || 'open',
          },
        });
      }
    }
  }

  return event;
}

async function runDemoSeed() {
  const prisma = getPrisma();
  const defaultPasswordHash = await bcrypt.hash('Anurag@0326', 10);

  // 1. Ensure ANURAG ORG exists (preserve password if user already registered)
  let anuragOrg = await prisma.organization.findFirst({
    where: { email: { equals: 'anuragkumarpandey2001@gmail.com', mode: 'insensitive' } },
  });

  if (!anuragOrg) {
    anuragOrg = await prisma.organization.create({
      data: {
        name: 'ANURAG ORG',
        slug: 'anurag-org',
        email: 'anuragkumarpandey2001@gmail.com',
        phone: '+91 98765 43210',
        password_hash: defaultPasswordHash,
        description: 'Community-driven technology conferences, developer bootcamps, and hackathons.',
        is_active: true,
      },
    });
  }

  // Enrich ANURAG ORG's existing "test event" if present so all its tabs are populated too
  const existingTestEvent = await prisma.event.findFirst({
    where: { organization_id: anuragOrg.id, slug: 'test-event' },
  });
  if (existingTestEvent) {
    await upsertEventBundle(prisma, anuragOrg, {
      title: existingTestEvent.title,
      slug: existingTestEvent.slug,
      description: existingTestEvent.description,
      category: existingTestEvent.category,
      event_date: daysFromToday(2),
      mode: existingTestEvent.mode,
      venue_name: existingTestEvent.venue_name,
      venue_address: existingTestEvent.venue_address,
      status: existingTestEvent.status,
      tickets: [
        { name: 'General Pass', description: 'Standard entry ticket', quantity: 50 },
        { name: 'Student Pass', description: 'Valid student ID required', quantity: 30 },
      ],
      registrationsCount: 4,
    });
  }

  const anuragEvents = [
    {
      title: 'TechFusion Summit 2027',
      slug: 'techfusion-summit-2027',
      description: 'Flagship multi-track developer conference covering AI engineering, scalable backends, and cloud-native architecture.',
      category: 'Conference',
      event_date: daysFromToday(18),
      end_date: daysFromToday(19),
      start_time: '09:30',
      end_time: '17:30',
      mode: 'hybrid',
      venue_name: 'Bharat Mandapam Convention Hall',
      venue_address: 'Pragati Maidan, New Delhi',
      online_meeting_url: 'https://stream.eventcraft.dev/techfusion-2027',
      status: 'published',
      template_key: 'bold-hero',
      highlights: ['2 Days', '15+ Speakers', 'Free Swag Kit', 'QR Entry Pass'],
      theme_config: {
        primaryColor: '#4f46e5',
        accentColor: '#f59e0b',
        backgroundColor: '#f8fafc',
        fontFamily: 'Space Grotesk',
      },
      max_capacity: 250,
      registration_start_at: timestampDaysAgo(14),
      registration_end_at: new Date(Date.now() + 17 * 86400000),
      tickets: [
        { name: 'General Admission', description: 'Full access to keynotes and tracks', quantity: 120 },
        { name: 'Student Pass', description: 'Complimentary pass for university students', quantity: 80 },
        { name: 'VIP Speaker Guest', description: 'Reserved front-row seating & lounge', quantity: 25 },
        { name: 'Early Bird (Closed)', description: 'Initial release wave', quantity: 25, is_active: false },
      ],
      registrationsCount: 18,
    },
    {
      title: 'Full-Stack & AI Agent Bootcamp',
      slug: 'fullstack-ai-agent-bootcamp',
      description: 'Hands-on weekend workshop building production Node.js, PostgreSQL, Prisma, and LLM workflows from scratch.',
      category: 'Workshop',
      event_date: daysFromToday(9),
      start_time: '10:00',
      end_time: '16:30',
      mode: 'offline',
      venue_name: '91Springboard Innovation Hub',
      venue_address: 'Sector 18, Gurugram',
      status: 'published',
      template_key: 'modern-classic',
      highlights: ['Hands-On Lab', 'Certificate Included', 'Free Lunch'],
      theme_config: {
        primaryColor: '#0284c7',
        accentColor: '#10b981',
        backgroundColor: '#ffffff',
        fontFamily: 'Inter',
      },
      max_capacity: 80,
      tickets: [
        { name: 'Workshop Seat', description: 'Includes lab workbook & Wi-Fi access', quantity: 60 },
        { name: 'Mentor Pass', description: 'Helping hands & co-facilitators', quantity: 20 },
      ],
      registrationsCount: 8,
    },
    {
      title: 'BuildSprint 24h Hackathon',
      slug: 'buildsprint-24h-hackathon',
      description: '24-hour product hackathon challenging student and indie teams to ship real-world SaaS tools.',
      category: 'Hackathon',
      event_date: daysFromToday(30),
      end_date: daysFromToday(31),
      start_time: '09:00',
      end_time: '18:00',
      mode: 'offline',
      venue_name: 'IIIT Campus Auditorium',
      venue_address: 'Okhla Phase III, New Delhi',
      status: 'published',
      template_key: 'bold-hero',
      highlights: ['24-Hour Sprint', 'Mentorship', 'Demo Day'],
      tickets: [
        { name: 'Hacker Pass', description: 'Individual or team participant', quantity: 150 },
        { name: 'Volunteer Pass', description: 'Event crew & logistics', quantity: 20 },
      ],
      registrationsCount: 6,
    },
    {
      title: 'Cloud Architecture Masterclass',
      slug: 'cloud-architecture-masterclass',
      description: 'Deep-dive online webinar on PostgreSQL connection pooling, multi-tenant isolation, and zero-downtime deployments.',
      category: 'Webinar',
      event_date: daysFromToday(25),
      start_time: '18:00',
      end_time: '20:00',
      mode: 'online',
      online_meeting_url: 'https://meet.eventcraft.dev/cloud-masterclass',
      status: 'draft',
      template_key: 'minimal-editorial',
      highlights: ['Live Architecture Review', 'Q&A Session'],
      theme_config: {
        primaryColor: '#0f172a',
        accentColor: '#10b981',
        backgroundColor: '#ffffff',
        fontFamily: 'Playfair Display',
      },
      tickets: [
        { name: 'Online Attendee', description: 'Live stream + recording link', quantity: 300 },
      ],
      registrationsCount: 0,
    },
    {
      title: 'Startup Founders & Builders Mixer',
      slug: 'startup-founders-builders-mixer',
      description: 'Curated evening meetup for early-stage founders, indie hackers, and engineering leads.',
      category: 'Meetup',
      event_date: daysFromToday(40),
      start_time: '17:30',
      end_time: '20:30',
      mode: 'offline',
      venue_name: 'WeWork CyberHub',
      venue_address: 'DLF Cyber City, Gurugram',
      status: 'draft',
      template_key: 'modern-classic',
      tickets: [
        { name: 'Founder / Builder', description: 'Open networking pass', quantity: 50 },
      ],
      registrationsCount: 0,
    },
    {
      title: 'Spring Design & UX Systems Forum',
      slug: 'spring-design-ux-forum',
      description: 'Intimate seminar exploring design tokens, accessible UI patterns, and rapid prototyping.',
      category: 'Seminar',
      event_date: daysFromToday(6),
      start_time: '11:00',
      end_time: '15:00',
      mode: 'hybrid',
      venue_name: 'Design Loft Studio',
      venue_address: 'Hauz Khas, New Delhi',
      online_meeting_url: 'https://stream.eventcraft.dev/ux-forum',
      status: 'closed',
      template_key: 'minimal-editorial',
      max_capacity: 5,
      tickets: [
        { name: 'Design Pass', description: 'Limited capacity seminar pass', quantity: 5 },
      ],
      registrationsCount: 5,
    },
    {
      title: 'Winter Open Source Day 2026',
      slug: 'winter-open-source-day-2026',
      description: 'Community sprint celebrating open-source maintainers, first-time contributors, and documentation workshops.',
      category: 'Conference',
      event_date: daysFromToday(-14),
      start_time: '10:00',
      end_time: '17:00',
      mode: 'offline',
      venue_name: 'TechPark Hall B',
      venue_address: 'Noida Sector 62',
      status: 'closed',
      template_key: 'modern-classic',
      tickets: [
        { name: 'Contributor Pass', description: 'Full-day sprint access', quantity: 60 },
      ],
      registrationsCount: 6,
    },
    {
      title: 'Legacy Web3 Protocol Meetup',
      slug: 'legacy-web3-protocol-meetup',
      description: 'Rescheduled community discussion on smart contract auditing and tooling.',
      category: 'Meetup',
      event_date: daysFromToday(15),
      start_time: '16:00',
      end_time: '18:00',
      mode: 'online',
      online_meeting_url: 'https://meet.eventcraft.dev/web3-meetup',
      status: 'cancelled',
      template_key: 'modern-classic',
      tickets: [
        { name: 'Virtual Seat', description: 'Online pass', quantity: 100 },
      ],
      registrationsCount: 0,
    },
  ];

  for (const spec of anuragEvents) {
    await upsertEventBundle(prisma, anuragOrg, spec);
  }

  // 2. Seed Additional Organizations & Events for Admin Panel
  const partnerOrgsSpec = [
    {
      name: 'Apex Developer Collective',
      slug: 'apex-developer-collective',
      email: 'team@apexdevs.org',
      phone: '+91 98200 11223',
      is_active: true,
      description: 'Engineering meetups and backend architecture summits across Bengaluru.',
      events: [
        {
          title: 'Bengaluru Systems Engineering Summit',
          slug: 'blr-systems-summit-2027',
          description: 'Deep technical talks on databases, observability, and high-throughput APIs.',
          category: 'Conference',
          event_date: daysFromToday(22),
          mode: 'offline',
          venue_name: 'NIMHANS Convention Centre',
          venue_address: 'Bengaluru, Karnataka',
          status: 'published',
          tickets: [{ name: 'Engineer Pass', description: 'General admission', quantity: 200 }],
          registrationsCount: 7,
        },
        {
          title: 'PostgreSQL Internals Workshop',
          slug: 'postgres-internals-workshop',
          description: 'Query planner, indexing strategies, and MVCC explained.',
          category: 'Workshop',
          event_date: daysFromToday(35),
          mode: 'online',
          online_meeting_url: 'https://meet.apexdevs.org/pg',
          status: 'draft',
          tickets: [{ name: 'Online Pass', description: 'Free live access', quantity: 150 }],
          registrationsCount: 0,
        },
      ],
    },
    {
      name: 'Campus Robotics Guild',
      slug: 'campus-robotics-guild',
      email: 'hello@campusrobotics.edu',
      phone: '+91 98300 44556',
      is_active: true,
      description: 'Student robotics competitions, hardware labs, and embedded workshops.',
      events: [
        {
          title: 'RoboWars & Autonomous Drone Expo',
          slug: 'robowars-drone-expo-2027',
          description: 'Annual inter-college robotics showdown and hardware showcase.',
          category: 'Cultural',
          event_date: daysFromToday(12),
          mode: 'offline',
          venue_name: 'Central Sports Arena',
          venue_address: 'Pune, Maharashtra',
          status: 'published',
          tickets: [{ name: 'Spectator Pass', description: 'Arena seating', quantity: 300 }],
          registrationsCount: 5,
          reports: [
            {
              email: 'safety.monitor@demo.in',
              reason: 'Need verification of venue drone safety clearance guidelines on event page.',
              status: 'open',
            },
          ],
        },
        {
          title: 'Unverified Crypto Giveaway Promo',
          slug: 'unverified-crypto-giveaway',
          description: 'Promotional listing flagged by community moderation.',
          category: 'Other',
          event_date: daysFromToday(8),
          mode: 'online',
          online_meeting_url: 'https://example.com/promo',
          status: 'taken_down',
          takedown_reason: 'Violates platform policy against unverified promotional giveaways.',
          tickets: [{ name: 'Entry', description: 'Standard', quantity: 100 }],
          registrationsCount: 0,
          reports: [
            {
              email: 'trust@demo.in',
              reason: 'Suspicious external giveaway links reported by visitors.',
              status: 'reviewed',
            },
          ],
        },
      ],
    },
    {
      name: 'CloudNative India',
      slug: 'cloudnative-india',
      email: 'events@cloudnative.in',
      phone: '+91 98400 77889',
      is_active: true,
      description: 'Kubernetes, containers, and platform engineering community.',
      events: [
        {
          title: 'KubeDay Community Edition',
          slug: 'kubeday-community-2027',
          description: 'A full day of cloud-native case studies, Helm labs, and lightning talks.',
          category: 'Conference',
          event_date: daysFromToday(28),
          mode: 'hybrid',
          venue_name: 'Hyderabad HICC',
          venue_address: 'Madhapur, Hyderabad',
          online_meeting_url: 'https://stream.cloudnative.in/kubeday',
          status: 'published',
          tickets: [{ name: 'Community Pass', description: 'In-person or virtual', quantity: 250 }],
          registrationsCount: 6,
        },
        {
          title: 'Platform Engineering Q1 Townhall',
          slug: 'platform-eng-q1-townhall',
          description: 'Cancelled quarterly sync.',
          category: 'Webinar',
          event_date: daysFromToday(5),
          mode: 'online',
          online_meeting_url: 'https://meet.cloudnative.in/q1',
          status: 'cancelled',
          tickets: [{ name: 'Virtual Seat', description: 'Zoom link', quantity: 100 }],
          registrationsCount: 0,
        },
      ],
    },
    {
      name: 'DesignCraft Studio',
      slug: 'designcraft-studio',
      email: 'studio@designcraft.co',
      phone: '+91 98500 99001',
      is_active: true,
      description: 'Product design critiques, Figma workshops, and UX research roundtables.',
      events: [
        {
          title: 'Typography & Micro-Interactions Lab',
          slug: 'typography-microinteractions-lab',
          description: 'Practical design craft session for frontend engineers and product designers.',
          category: 'Workshop',
          event_date: daysFromToday(16),
          mode: 'online',
          online_meeting_url: 'https://meet.designcraft.co/lab',
          status: 'published',
          tickets: [{ name: 'Designer Seat', description: 'Includes Figma kit', quantity: 90 }],
          registrationsCount: 4,
          reports: [
            {
              email: 'attendee.check@demo.in',
              reason: 'Duplicate listing test report for admin queue review.',
              status: 'open',
            },
          ],
        },
      ],
    },
    {
      name: 'FinTech Innovators Forum',
      slug: 'fintech-innovators-forum',
      email: 'ops@fintechforum.org',
      phone: '+91 98600 22334',
      is_active: false,
      description: 'Account temporarily deactivated pending organizer verification.',
      events: [
        {
          title: 'Payments & Compliance Roundtable',
          slug: 'payments-compliance-roundtable',
          description: 'Closed roundtable on regulatory APIs and fraud detection.',
          category: 'Seminar',
          event_date: daysFromToday(-7),
          mode: 'offline',
          venue_name: 'BKC Financial Centre',
          venue_address: 'Mumbai, Maharashtra',
          status: 'closed',
          tickets: [{ name: 'Delegate', description: 'Invite only', quantity: 40 }],
          registrationsCount: 3,
        },
      ],
    },
  ];

  for (const orgSpec of partnerOrgsSpec) {
    let org = await prisma.organization.findFirst({
      where: { email: { equals: orgSpec.email, mode: 'insensitive' } },
    });
    if (!org) {
      org = await prisma.organization.create({
        data: {
          name: orgSpec.name,
          slug: orgSpec.slug,
          email: orgSpec.email,
          phone: orgSpec.phone,
          password_hash: defaultPasswordHash,
          description: orgSpec.description,
          is_active: orgSpec.is_active,
        },
      });
    }

    for (const evSpec of orgSpec.events) {
      await upsertEventBundle(prisma, org, evSpec);
    }
  }

  logger.info('Comprehensive demo seed completed successfully');
}

runDemoSeed()
  .then(async () => {
    await closePrisma();
    process.exit(0);
  })
  .catch(async (err) => {
    logger.error('Demo seed failed', { error: err.message, stack: err.stack });
    await closePrisma();
    process.exit(1);
  });
