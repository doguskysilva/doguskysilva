export default defineAppConfig({
  url: 'https://blog.dogusky.cloud',
  language: 'pt-br',
  avatar: '/images/me.jpeg',
  description: "I'm Doug, Software Engineer, passionate about technology, programming, and uncovering how things truly work",
  name: 'Doug',
  pagination: {
    per_page: 6,
  },
  table_of_contents: false,
  toc: {
    showChildren: true,
  },
  socials: {
    github: 'https://github.com/doguskysilva',
    linkedin: 'https://www.linkedin.com/in/douglas-silva-michalski/',
    sharing_networks: ['facebook', 'twitter', 'linkedin'],
  },
  authors: [
    {
      default: true,
      name: 'Douglas Silva',
      username: 'doguskysilva',
      description: '',
      avatar: '/images/me.jpeg',
      socials: {
        github: 'https://github.com/doguskysilva',
        linkedin: 'https://www.linkedin.com/in/douglas-silva-michalski/',
      },
    },
  ],
  menu: [
    { name: 'posts', path: '/posts' },
    { name: 'about', path: '/about' },
  ],
})
