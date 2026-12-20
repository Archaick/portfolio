// All page text lives here so it is easy to review and change.
// Source: Saeed's resume (Nov 2026) + HANDOVER.md. Items marked TODO need Saeed's confirmation.

export const profile = {
  name: 'Saeed J. Hareez',
  line: 'Founder-developer building learning platforms that connect Saudi Arabia and Indonesia.',
  headline: ['I build learning platforms.', 'From Saudi Arabia to Indonesia.'],
  sub: 'Co-founder of JISR · Web developer & international coordinator at Markaz Tadarus · Jakarta, Indonesia',
  email: 'saeedhareez@gmail.com',
  linkedin: 'https://www.linkedin.com/in/saeed-hareez-398685288',
  github: 'https://github.com/Archaick',
}

// Skill tiles that fall into the hero's physics playground.
export const tiles = [
  'React', 'Next.js', 'Firebase', 'Arabic RTL', 'TypeScript', 'PWA', 'Tailwind',
  'REST APIs', 'Mantine', 'Git', 'i18n', 'Audit trails', 'Payments', 'Role-based access',
]

// The glowing number widgets under the hero.
export const impact = [
  { value: 140, suffix: '+', unit: 'Active students', foot: 'JISR · first cohort', fx: 'swirl' },
  { value: 3, suffix: '', unit: 'Signed agreements', foot: 'Universities & foundations', fx: 'merge' },
  { value: 3, suffix: '', unit: 'Countries', foot: 'ID · SA · TR', fx: 'routes' },
  { value: 7, suffix: '+', unit: 'Years of work', foot: 'Since 2019', fx: 'fill' },
]

export const projects = [
  {
    id: 'jisr',
    flag: 'Flagship · Co-founder',
    name: 'JISR',
    tagline: 'An online Arabic programme for Indonesians',
    url: 'https://ar-jisr.web.app',
    host: 'ar-jisr.web.app',
    stat: { value: '140+', label: 'active students in the first cohort' },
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
    id: 'tadarus',
    flag: 'Markaz Tadarus Indonesia',
    name: 'Tadarus Guru & Tadarus Global',
    tagline: 'A learning platform for teachers and students in Indonesian schools, followed in real time by Alnpaa in Saudi Arabia',
    url: 'https://markaztadarus.com',
    host: 'markaztadarus.com',
    problem: 'Alnpaa, a Saudi education foundation, supports teacher and student programmes in schools across Indonesia. It needed to see, as it happens, where its programmes are spreading and how each school, teacher and student is progressing.',
    built: [
      'A mobile-friendly learning app for teachers and students, with lessons, quizzes and audio; progress saves as they learn',
      'Schools join with a code; school admins approve their teachers and students and follow their progress',
      'A live world map for Alnpaa showing every programme, every school and who is learning right now',
    ],
    stack: ['React', 'Mantine', 'Firebase', 'd3-geo', 'PWA'],
    demo: 'globe',
  },
  {
    id: 'hijaz',
    flag: 'Foundation website & internal portal',
    name: 'Markaz Al-Hijaz',
    tagline: 'A foundation’s public website and the internal portal its small team runs everything from, in Indonesian, English and Arabic',
    url: 'https://markazalhijaz.org',
    host: 'markazalhijaz.org',
    problem: 'The foundation runs many programmes with a small team. It needed one place to issue certificates anyone can verify, collect registrations, share links and publish news, without calling a developer each time.',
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
    id: 'campaign',
    flag: 'Concept · NGO campaign website',
    name: 'Campaign map & town explainer',
    tagline: 'The interactive core of an advocacy website: where every country stands, how that changed, and what it means for one town',
    problem: 'Campaign websites often list facts that visitors scroll past. A diplomat, journalist or supporter should see in seconds where their own country stands, and understand the harm the campaign is about, without graphic images.',
    built: [
      'A world map coloured by who has signed, with layers, a month-by-month play button and figures that recalculate from the data',
      'A country check, a share link that opens the map at the chosen month, and the data as a CSV download',
      'An illustrated village street at three moments (the attack, weeks after, years after), usable by keyboard',
      'Built so staff update one table and the map, figures and country pages all follow',
    ],
    stack: ['React', 'd3-geo', 'Firebase'],
    demo: 'campaign',
  },
]

export const smallBuilds = []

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

// Field work and travel, shown in the "On the ground" carousel. Photos live in
// src/assets/journey/<img>.webp (cropped and compressed, ~1000px wide).
export const journey = [
  { img: 'uir-visit', title: 'Official visit, Universitas Islam Riau', place: 'Pekanbaru, Indonesia', when: 'January 2026', alt: 'Saeed with a visiting delegation in front of the Universitas Islam Riau campus banner' },
  { img: 'sanabil-meeting', title: 'Partnership meeting with Alnpaa', titleAr: 'مؤسسة النبأ العظيم', place: '', when: '', alt: 'Saeed seated with the Alnpaa delegation and foundation leaders in a meeting room' },
  { img: 'qurban-1', title: 'Meat distribution for families in need', place: 'Widows, orphan families and low-income households · Jonggol, Bogor', when: '', alt: 'Volunteers handing packed meat to women from local families' },
  { img: 'qurban-2', title: 'Serving the community, one line at a time', place: 'Widows, orphan families and low-income households · Jonggol, Bogor', when: '', alt: 'A volunteer in an Al-Hijaz vest passing meat packages to a resident' },
]

export const experience = [
  { role: 'Web Developer & International Relations Coordinator', org: 'Markaz Tadarus Indonesia', when: '2025 – now', where: 'Jakarta', logo: 'tadarus' },
  { role: 'Co-founder & sole developer', org: 'JISR', when: '2026 – now', where: 'Online', logo: 'jisr' },
  { role: 'Web Developer', org: 'Yayasan Al-Hijaz · markazalhijaz.org', when: '2024 – now', where: 'Jakarta', logo: 'hijaz', note: 'Multilingual site and admin system, with certificates verified live by QR code.' },
  { role: 'Language Consultant & Linguistic QA Analyst', org: 'Appen', when: '2019 – 2023', where: 'Saudi Arabia', logo: 'appen', note: 'Saudi-Hijazi Arabic localisation and QA for AI speech and text data.' },
]

export const education = [
  { name: 'BSc Computer Science', org: 'University of the People', when: '2021 – 2024', logo: 'uopeople' },
  { name: 'Humanitarian Coordination & Information Management', org: 'UNICEF', when: '2026', logo: 'unicef' },
  { name: 'Google IT Support Professional Certificate', org: 'Google · Coursera', when: '2021', logo: 'google' },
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
