export const workDisciplines = {
  product: 'Product design',
  uiux: 'UI/UX design',
} as const;

export type WorkDiscipline = keyof typeof workDisciplines;

export type ProjectImage = {
  src: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
};

export type Project = {
  id: string;
  name: string;
  discipline: WorkDiscipline;
  focus: string;
  status: string;
  summary: string;
  color: string;
  cover: ProjectImage;
  gallery: ProjectImage[];
  notes: { title: string; text: string }[];
  wide?: boolean;
};

function image(file: string, alt: string, caption: string, width = 1248, height = 832): ProjectImage {
  return { src: `/media/work/${file}.webp`, alt, caption, width, height };
}

export const projects: Project[] = [
  {
    id: 'rove',
    name: 'Rove',
    discipline: 'uiux',
    focus: 'Social discovery',
    status: 'Service design concept',
    summary: 'A mobile experience that helps adults meet people through the places and routines they already return to.',
    color: '#d9c4fb',
    cover: image('rove', 'Rove mobile designs for Home, Explore and Circles, shown side by side.', 'Home, Explore and Circles screens from the Rove concept.'),
    gallery: [
      image('rove-screens', 'Five Rove screens for Home, Explore, Circles, Voice and Messages.', 'Five connected views for discovering places, joining circles and keeping in touch.', 1400, 662),
      image('rove-architecture', 'Rove’s information architecture maps onboarding and five main areas of the app.', 'The information architecture from the project poster.', 1400, 335),
    ],
    notes: [
      {
        title: 'The brief',
        text: 'How might adults build friendships without the pressure of approaching a stranger or making plans right away? I used familiar places and repeat visits as the starting point.',
      },
      {
        title: 'The experience',
        text: 'A map surfaces nearby places and circles. Voice rooms let people listen before speaking, while circles and messages make it possible to reconnect at their own pace.',
      },
    ],
  },
  {
    id: 'slide-n-fold',
    name: 'Slide-N-Fold Chair',
    discipline: 'product',
    focus: 'Furniture',
    status: 'Beta prototype',
    summary: 'A wooden folding chair that provides extra seating and can be stored compactly in small spaces.',
    color: '#eccdab',
    cover: image('slide-n-fold', 'The stained wooden beta chair folded flat on the left and set up for sitting on the right.', 'The beta prototype in its folded and open positions.'),
    gallery: [
      image('slide-n-fold-details', 'Close-up of the chair’s backrest and wooden frame beside its folded profile.', 'Backrest, joinery and folded profile of the beta prototype.', 1280, 755),
      image('slide-n-fold-model', 'A light wooden 3D chair model placed in a furnished room.', 'The 3D model shown in an interior setting.', 1166, 595),
    ],
    notes: [
      {
        title: 'The brief',
        text: 'I wanted a portable chair that fit a small room, folded away between uses, and felt at home alongside everyday furniture.',
      },
      {
        title: 'From model to prototype',
        text: 'I specified a teakwood frame, a plywood seat and softwood legs. I worked through the cut parts, joinery and an oil-and-stain finish before documenting the beta prototype open and folded.',
      },
    ],
  },
  {
    id: 'gopratle',
    name: 'GoPratle',
    discipline: 'uiux',
    focus: 'Event marketplace',
    status: 'Academic case study · 2026',
    summary: 'An academic redesign of a two-sided event marketplace for hosts and event professionals.',
    color: '#f2d293',
    cover: image('gopratle', 'GoPratle discovery design with a Plan My Event action and event professional categories.', 'The discovery screen from the academic prototype.'),
    gallery: [
      image('gopratle-flow', 'Three GoPratle prototype screens for guided requirements, final review and proposal comparison.', 'The host journey moves from guided requirements to review and proposal comparison.', 1440, 518),
      image('gopratle-dashboard', 'A GoPratle dashboard prototype with active requests, proposals and bookings.', 'A dashboard organised around the next action on requests, proposals and bookings.', 1139, 422),
    ],
    notes: [
      {
        title: 'Two sides of the marketplace',
        text: 'Hosts need to describe an event once and compare proposals confidently. Professionals need a clear brief, relevant leads and a place to show their work.',
      },
      {
        title: 'The prototype',
        text: 'I mapped both journeys using public product information, broke the posting form into guided steps, and added an editable review. The comparison screen brings scope and price forward in each proposal.',
      },
    ],
  },
  {
    id: 'easy-pour',
    name: 'Easy-Pour Milk Pouch',
    discipline: 'product',
    focus: 'Packaging',
    status: 'Packaging concept',
    summary: 'A milk pouch with a tear tab that stays attached and a narrow channel for a more controlled pour.',
    color: '#e0ddd1',
    cover: image('easy-pour', 'A concept visualization of the Easy-Pour milk pouch with a shaped upper corner and a glass beside it.', 'Concept visualization of the pouch and the channeled spout.'),
    gallery: [
      image('easy-pour-system', 'Design board explaining the attached tear tab, narrow pouring channel and a sketch of the pouch opening.', 'The proposed tear-open and pour sequence, with a sketch of the spout.', 1399, 653),
    ],
    notes: [
      {
        title: 'Everyday friction',
        text: 'In research with 61 participants, I looked at how people opened and poured from milk pouches. Needing scissors to open the pouch and spilling milk while pouring stood out.',
      },
      {
        title: 'One pouch, two changes',
        text: 'I proposed a laser-scored tear tab that stays attached and a 1 cm pouring channel formed in the existing flexible film. The concept uses the pouch itself to guide the pour without adding a separate cap or clip.',
      },
    ],
  },
  {
    id: 'dolphin-trimmer',
    name: 'Dolphin Trimmer',
    discipline: 'product',
    focus: 'Biomimicry',
    status: 'Form study',
    summary: 'A biomimicry study that translates a dolphin’s silhouette into a handheld trimmer concept.',
    color: '#b6cdea',
    wide: true,
    cover: image('dolphin-trimmer', 'Four stages show a dolphin, an abstract silhouette, a refined grip and the final trimmer concept.', 'The form study moves from a dolphin silhouette to the trimmer concept.'),
    gallery: [
      image('dolphin-trimmer-detail', 'Close-up of the trimmer concept’s curved grip, circular head and recessed power button.', 'Detail of the textured handle, round trimming head and recessed power button.', 359, 738),
    ],
    notes: [
      {
        title: 'From nature to form',
        text: 'I started with the dolphin’s curved back and tapered silhouette. The first study simplified those curves into a single body, then refined the shape around where a hand would grip it.',
      },
      {
        title: 'The concept',
        text: 'A round head gives the device a clear working end. Texture distinguishes the grip, and a recessed button sits on the front face.',
      },
    ],
  },
];
