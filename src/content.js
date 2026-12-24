// All page text lives here so it is easy to review and change.
// Source: Saeed's resume (Nov 2026) + HANDOVER.md. Items marked TODO need Saeed's confirmation.

export const profile = {
  name: 'Saeed J. Hareez',
  line: 'Founder-developer building learning platforms that connect Saudi Arabia and Indonesia.',
  headline: 'I build platforms that connect people, from\u00a0Saudi\u00a0Arabia to\u00a0Indonesia.',
  closing: 'Let’s build something that does the job.',
  closingSub: 'Something people open a second time. I’m open to roles, projects and partnerships.',
  sub: 'Co-founder of JISR, web developer and international coordinator at Markaz Tadarus. Based in Jakarta.',
  email: 'saeedhareez@gmail.com',
  linkedin: 'https://www.linkedin.com/in/saeed-hareez-398685288',
  github: 'https://github.com/Archaick',
}

export const projects = [
  {
    id: 'campaign',
    role: 'My own concept. It grew out of my proposal for an international NGO’s website tender in December 2026. Demo data, not a client’s website.',
    name: 'Campaign map & town explainer',
    tagline: 'The interactive core of an advocacy website: where every country stands, how that changed, and what it means for one town',
    problem: 'Campaign websites often list facts that visitors scroll past. Here a diplomat, journalist or supporter sees in seconds where their own country stands, without graphic images.',
    built: [
      'A world map coloured by who has signed, with layers, a month-by-month play button and figures that recalculate from the data',
      'A country check, a share link that opens the map at the chosen month, and the data as a CSV download',
      'A realistic 3D street you walk down by scrolling: before the attack, the moment, weeks after and years after',
      'Built so staff update one table and the map, figures and country pages all follow',
    ],
    stack: ['React', 'd3-geo', 'Firebase'],
    demo: 'campaign',
    page: { href: '/one-street', label: 'See it as a full page' },
  },
  {
    id: 'tadarus',
    role: 'Web developer, for Markaz Tadarus Indonesia.',
    name: 'Tadarus Guru & Tadarus Global',
    tagline: 'A learning platform for teachers and students in Indonesian schools, followed in real time by Alnpaa in Saudi Arabia',
    url: 'https://markaztadarus.com',
    host: 'markaztadarus.com',
    problem: 'Alnpaa, a Saudi education foundation, supports programmes in schools across Indonesia. It needed to see, as it happens, where they are spreading and how each school is progressing.',
    built: [
      'A mobile-friendly learning app for teachers and students, with lessons, quizzes and audio; progress saves as they learn',
      'Schools join with a code; school admins approve their teachers and students and follow their progress',
      'A live world map for Alnpaa showing every programme, every school and who is learning right now',
    ],
    stack: ['React', 'Mantine', 'Firebase', 'd3-geo', 'PWA'],
    demo: 'globe',
  },
  {
    id: 'jisr',
    role: 'Co-founder and sole developer. 140+ active students in the first cohort.',
    name: 'JISR',
    tagline: 'An online Arabic programme for Indonesians',
    url: 'https://ar-jisr.web.app',
    host: 'ar-jisr.web.app',
    problem:
      'Indonesians who want to learn Arabic had few structured, affordable online programmes built for them.',
    built: [
      'A complete learning platform, built end to end as the sole developer',
      'Arabic right-to-left support alongside Indonesian',
      'Online payments and built-in accounting',
    ],
    stack: ['React', 'Firebase', 'JavaScript', 'Tailwind CSS'],
    demo: 'quiz',
  },
  {
    id: 'hijaz',
    role: 'Web developer. Public website and internal portal.',
    name: 'Markaz Al-Hijaz',
    tagline: 'A foundation’s public website and the internal portal its small team runs everything from, in Indonesian, English and Arabic',
    url: 'https://markazalhijaz.org',
    host: 'markazalhijaz.org',
    problem: 'The team needed one place to issue certificates anyone can verify, collect registrations, share links and publish news, without calling a developer each time.',
    built: [
      'Certificates issued in bulk from Excel, with signatures, stamps and a QR code anyone can scan to prove it is genuine',
      'A form builder (quizzes, file uploads, printable PDF answers) and short links with branded QR codes and click counts',
      'News, donations and a partner globe, with full Arabic right-to-left support',
      'Access control by role, a full activity history and a recycle bin, so nothing is lost by mistake',
    ],
    stack: ['Next.js', 'next-intl', 'Mantine', 'Firebase'],
    demo: 'portal',
  },
  {
    id: 'village',
    role: 'Web developer, for Baitullah Al-Hijaz. A real village, shown with its agreement. The points here are examples.',
    name: 'A village you can watch grow',
    tagline: 'At Baitullah Al-Hijaz, a mosque in West Sumatra, donors sponsor the homes around it and see the good it does in real time',
    url: 'https://baitullah-alhijaz.web.app/en',
    host: 'baitullah-alhijaz.web.app',
    problem: 'Join a class or an activity, and your home earns a star. Families have a reason to take part, and donors see the progress as it happens: in the mosque, in education, and in the care of orphans and widows.',
    built: [
      'The real village in 3D, with its lanes, its homes and the light of every hour',
      'Stars that grow from silver to gold to platinum as a home joins more activities',
      'A portal where the mosque’s team records each activity in a few taps',
      'Privacy for the families: homes appear by number, and a star shows only when the family agrees',
    ],
    stack: ['React', 'TypeScript', 'three.js', 'Firebase'],
    demo: 'village',
  },
]

// Logos come from Saeed's other projects (hijaz/public/partners). Waqf Al-I'jaz has no
// logo on file, so it shows its Arabic name. TODO: confirm the Riau and Gontor logos.
export const partnerships = [
  {
    kind: 'Educational cooperation',
    a: { name: 'Riau University', place: 'Indonesia', logo: 'uir' },
    b: { name: 'Waqf Al-I’jaz', place: 'Istanbul', ar: 'وقف الإعجاز' },
  },
  {
    kind: 'Higher-education cooperation',
    a: { name: 'YARSI University', place: 'Indonesia', logo: 'yarsi' },
    b: { name: 'Waqf Al-I’jaz', place: 'Istanbul', ar: 'وقف الإعجاز' },
  },
  {
    kind: 'Higher-education partnership',
    a: { name: 'UNIDA Gontor', place: 'Indonesia', logo: 'unida' },
    b: { name: 'Hidayaa', place: 'Makkah', logo: 'hidayaa' },
  },
]

// Field work and travel, shown under "On the ground". Photos live in
// src/assets/journey/<img>.webp (cropped and compressed, ~1000px wide).
export const journey = [
  { img: 'uir-visit', title: 'Official visit, Universitas Islam Riau', place: 'Pekanbaru, Indonesia', when: 'January 2026', alt: 'Saeed with a visiting delegation in front of the Universitas Islam Riau board, which shows the visiting speaker’s portrait' },
  { img: 'sanabil-meeting', title: 'Partnership meeting with Alnpaa', titleAr: 'مؤسسة النبأ العظيم', place: '', when: '', alt: 'Saeed seated with the Alnpaa delegation and foundation leaders in a meeting room' },
  { img: 'qurban-1', title: 'Meat distribution for families in need', place: 'Widows, orphan families and low-income households, Jonggol, Bogor', when: '', alt: 'Volunteers handing packed meat to women from local families' },
  { img: 'qurban-2', title: 'Serving the community, one line at a time', place: 'Widows, orphan families and low-income households, Jonggol, Bogor', when: '', alt: 'A volunteer in an Al-Hijaz vest passing meat packages to a resident' },
]

export const experience = [
  { role: 'Web Developer & International Relations Coordinator', org: 'Markaz Tadarus Indonesia', when: '2025 – now', where: 'Jakarta', logo: 'tadarus' },
  { role: 'Co-founder & sole developer', org: 'JISR', when: '2026 – now', where: 'Online', logo: 'jisr' },
  { role: 'Web Developer', org: 'Yayasan Al-Hijaz', when: '2024 – now', where: 'Jakarta', logo: 'hijaz', note: 'Multilingual site and admin system, with certificates verified live by QR code.' },
  { role: 'Language Consultant & Linguistic QA Analyst', org: 'Appen', when: '2019 – 2023', where: 'Saudi Arabia', logo: 'appen', note: 'Saudi-Hijazi Arabic localisation and QA for AI speech and text data.' },
]

export const education = [
  { name: 'BSc Computer Science', org: 'University of the People', when: '2021 – 2024', logo: 'uopeople' },
  { name: 'Humanitarian Coordination & Information Management', org: 'UNICEF', when: '2026', logo: 'unicef' },
  { name: 'Google IT Support Professional Certificate', org: 'Google, on Coursera', when: '2021', logo: 'google' },
]

export const skills = [
  'React', 'Next.js', 'Firebase & Firestore rules', 'JavaScript', 'Tailwind CSS', 'Mantine',
  'Multilingual & RTL sites', 'PWAs', 'Admin systems with audit trails', 'Role-based access',
  'Payments & accounting flows',
]

export const languages = [
  { name: 'Arabic', level: 'Native' },
  { name: 'English', level: 'Fluent' },
  { name: 'Indonesian', level: 'Intermediate' },
]
