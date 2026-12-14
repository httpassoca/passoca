// Project cards shown on /projects, also indexed by the search palette.
export type Project = {
  name: string;
  description: string;
  features: string[];
  imageSrc?: string;
  imageAlt?: string;
  githubUrl?: string;
  websiteUrl?: string;
};

export const projects: Project[] = [
  {
    name: "dssoca",
    description:
      "My own Svelte 5 design system — signal green on near-black, monospace-forward, zero border-radius. It powers this very website.",
    features: [
      "Two orthogonal axes: color (dark/light) and size (sm/md/lg)",
      "Token-driven CSS custom properties — flip an axis on any ancestor and everything rescales",
      "Tokens-only import for apps that own their global styles",
      "Published on npm with CI and full docs",
    ],
    imageSrc: "/imgs/projects/dssoca.gif",
    imageAlt: "dssoca docs site — hero, component gallery and theme toggle",
    githubUrl: "https://github.com/httpassoca/dssoca",
    websiteUrl: "https://dssoca.passoca.dev",
  },
  {
    name: "guessoca",
    description:
      "Online \"Who am I?\" for 2 to 8 friends on a voice call, played on a neon rooftop at night. Everyone writes someone else's post-it and sees every forehead but their own.",
    features: [
      "Realtime rooms with a 4-letter code, no sign-up",
      "On your turn, ask yes/no questions out loud; \"Got it!\" opens a 15-second vote",
      "Walk, jump, stand on heads and shove friends off the roof between turns",
      "30 pixel-art characters, plus optional chatty bots that crash the party",
      "Moderator tools: turn timer, player limit, pass, pause, reorder, kick",
      "Keyboard-first desktop game in Portuguese and English",
    ],
    imageSrc: "/imgs/projects/guessoca.png",
    imageAlt: "guessoca landing page: create a room, how it works, and the character picker",
    githubUrl: "https://github.com/httpassoca/guessoca",
    websiteUrl: "https://guess.passoca.dev",
  },
  {
    name: "Bloodborne Sudoku",
    description:
      "A Bloodborne-themed Sudoku with a custom UI and game feel — built to be playable and polished on mobile. AI btw.",
    features: [
      "Multiple difficulties + new puzzle generation",
      "Notes/pencil marks + error highlighting",
      "Keyboard support (desktop) + touch-first controls (mobile)",
      "Bloodborne-inspired theme, typography and sound design",
      "Multiplayer coop and duel modes",
    ],
    imageSrc: "/imgs/projects/bloodborne-sudoku.gif",
    imageAlt: "Bloodborne Sudoku gameplay screenshot",
    githubUrl: "https://github.com/httpassoca/bloodborne-sudoku",
    websiteUrl: "https://sudoku.passoca.dev",
  },
];
