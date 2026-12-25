export const SITE = {
  url: 'https://tikho.me',
  name: 'tikho.me',
  title: 'tikho.me: platform engineering notes',
  description:
    'Notes on platform engineering, Kubernetes, AWS and cloud infrastructure by Anatoli Tsikhamirau.',
  locale: 'en_US',
  ogImage: '/og-image.png',
};

export const AUTHOR = {
  name: 'Anatoli Tsikhamirau',
  role: 'Platform Engineer',
  url: 'https://tikho.me/about/',
  github: 'https://github.com/atsikham',
  linkedin: 'https://www.linkedin.com/in/anatoli-tsikhamirau/',
  email: 'tihomirovanatoliy@gmail.com',
};

export const PEOPLE = {
  'Anatoli Tsikhamirau': AUTHOR.url,
  'Pawel Kolakowski': 'https://www.linkedin.com/in/pkolakow/',
};

// Announcements: only the maintainer and giscus can start threads, so each post gets exactly one.
export const GISCUS = {
  repo: 'atsikham/blog',
  repoId: 'R_kgDOR2TtPg',
  category: 'Announcements',
  categoryId: 'DIC_kwDOR2TtPs4DNY5D',
};

// Visit stats: https://tikho.goatcounter.com. Empty string turns them off.
export const GOATCOUNTER = 'tikho';
