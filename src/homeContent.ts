export const aboutArt = [
  { key: 'moon', src: "https://shrug-person-78902957.figma.site/_components/v2/ebb2b8f25d8e24d5f0a5ca8af4c950de81aa2fd7/moon_icon.11395d36.png", x: -80, delay: 0.1 },
  { key: 'sculpture', src: "https://shrug-person-78902957.figma.site/_components/v2/ebb2b8f25d8e24d5f0a5ca8af4c950de81aa2fd7/p59_1.4659672e.png", x: -80, delay: 0.25 },
  { key: 'brick', src: "https://shrug-person-78902957.figma.site/_components/v2/ebb2b8f25d8e24d5f0a5ca8af4c950de81aa2fd7/lego_icon-1.703bb594.png", x: 80, delay: 0.15 },
  { key: 'orbit', src: "https://shrug-person-78902957.figma.site/_components/v2/ebb2b8f25d8e24d5f0a5ca8af4c950de81aa2fd7/Group_134-1.2e04f3ce.png", x: 80, delay: 0.3 },
] as const;

export const aboutCopy = "I’m Devyansh Sharma. I design physical products and digital experiences around how people use them. I’m a jack of all trades, master of none, often times better than master of one… Just kidding. I’m a master of all trades.";

export const services = [
  {
    name: 'Product Design',
    description: 'Designing physical products around ergonomics, materials, and how people use them in everyday settings.',
  },
  {
    name: 'UI/UX Design',
    description: 'Mapping user journeys, organizing information, and designing interfaces for mobile and web experiences.',
  },
  {
    name: 'User Research',
    description: 'Using interviews, personas, and usability testing to identify where people get stuck and what the design needs to support.',
  },
  {
    name: '3D Modeling',
    description: 'Developing sketches into CAD models and renders to study form, fit, and construction.',
  },
  {
    name: 'Prototyping',
    description: 'Exploring ideas through clickable interface flows, physical mock-ups, and working prototypes.',
  },
] as const;

export type HomeArtwork = {
  src: string;
  alt: string;
  width?: number;
  height?: number;
};

export type HomeProject = {
  id: string;
  name: string;
  category: 'UI/UX Design' | 'Product Design';
  summary: string;
  caseStudy: readonly { title: string; body: string }[];
  images: readonly [HomeArtwork, HomeArtwork, HomeArtwork];
  prototypeScreens?: readonly (HomeArtwork & { label: string })[];
};

function artwork(file: string, alt: string): HomeArtwork {
  return { src: '/media/work/' + file + '.webp', alt };
}

function spiritGuideScreen(file: string, label: string, alt: string) {
  return { ...artwork('spiritguide-' + file, alt), label, width: 932, height: 1880 };
}

export const homeProjects: readonly HomeProject[] = [
  {
    id: 'rove',
    name: 'Rove',
    category: 'UI/UX Design',
    summary: 'A mobile experience for building friendships through familiar places and routines. The prototype connects nearby places, local circles, voice rooms, and messages.',
    caseStudy: [
      { title: 'Challenge', body: 'Meeting new people as an adult can feel forced. I explored how familiar places and repeat visits could give people the chance to get to know one another gradually.' },
      { title: 'Design process', body: 'I mapped the experience from onboarding to Home, Explore, Voice, Circles, and Messages. The flow lets people listen, return, recognize familiar faces, and connect.' },
      { title: 'Outcome', body: 'The mobile prototype shows nearby places and groups on a map, lets people listen before joining a conversation, and makes it possible to follow up through circles and private messages.' },
    ],
    images: [
      artwork('rove-screens', 'Five Rove interface screens for Home, Explore, Circles, Voice, and Messages.'),
      artwork('rove-architecture-board', 'Rove’s information architecture maps onboarding and the app’s five main areas.'),
      artwork('rove', 'Rove’s Home, Explore, and Circles screens presented against a lavender background.'),
    ],
  },
  {
    id: 'sass-shave',
    name: 'Sass Shave',
    category: 'Product Design',
    summary: 'A V-head haptic trimmer concept for shaving the area between the buttocks. The recessed cutter, flexible neck, and tactile feedback address limited visibility and reach.',
    caseStudy: [
      { title: 'Challenge', body: 'The area between the buttocks is difficult to see and reach. The research highlighted concerns about nicks and irritation, as well as awkward positioning with conventional trimmers.' },
      { title: 'Design process', body: 'I used a dolphin’s silhouette to explore curved grips. I paired a V-shaped head with a recessed cutter and flexible neck, then proposed tactile cues to guide positioning.' },
      { title: 'Outcome', body: 'The form studies and final render show how the grip, head, and recessed control fit together in a handheld grooming concept.' },
    ],
    images: [
      artwork('sass-shave-sketches', 'Dolphin-inspired sketches explore grip shapes and trimming-head positions for Sass Shave.'),
      artwork('sass-shave-form-study', 'A dolphin silhouette and three successive models show how the trimmer’s curved body developed.'),
      artwork('sass-shave-cover', 'The dark-blue Sass Shave trimmer standing in its base beside the concept packaging.'),
    ],
  },
  {
    id: 'spiritguide',
    name: 'SpiritGuide',
    category: 'UI/UX Design',
    summary: 'A mobile app concept for choosing a bottle by occasion, taste, budget, and what’s on the shelf nearby.',
    caseStudy: [
      { title: 'Challenge', body: 'A crowded shelf offers little help choosing a bottle, and prices can vary from shop to shop. I wanted to make it easier to find options and compare them in one place.' },
      { title: 'Design process', body: 'I designed the Tonight screen to narrow choices by occasion and budget. The taste map offers another starting point and ranks bottles as people explore different flavor profiles.' },
      { title: 'Outcome', body: 'The prototype brings together a label scanning flow, bottle details with sample shop prices, and a personal shelf that shows how much is left in saved bottles.' },
    ],
    images: [
      artwork('spiritguide-taste-and-bottle', 'SpiritGuide’s taste map and bottle detail views show two ways to compare flavor profiles.'),
      artwork('spiritguide-scan-and-shelf', 'SpiritGuide’s label scanning and personal shelf screens side by side.'),
      {
        ...artwork('spiritguide-cover', 'SpiritGuide portfolio cover showing the Tonight, Taste, and Shelf screens.'),
        width: 1760,
        height: 1320,
      },
    ],
    prototypeScreens: [
      spiritGuideScreen('tonight', 'Tonight', 'Occasion and budget choices above a suggested bottle and sample nearby price.'),
      spiritGuideScreen('taste-map', 'Taste map', 'Bottles plotted by flavor with a ranked list of suggested matches.'),
      spiritGuideScreen('bottle', 'Bottle details', 'Tasting notes, flavor bars, and a comparison of sample prices at nearby shops.'),
      spiritGuideScreen('scan', 'Label scan', 'A bottle label in a viewfinder with options to compare prices or save the bottle.'),
      spiritGuideScreen('shelf', 'Personal shelf', 'Three saved bottles with fill levels and a control for logging a pour.'),
    ],
  },
  {
    id: 'e-rickshaw',
    name: 'Urban E-Rickshaw',
    category: 'Product Design',
    summary: 'A compact electric rickshaw concept for crowded Indian streets, with a narrow body, higher ground clearance, and a proposed side-entry ramp.',
    caseStudy: [
      { title: 'Challenge', body: 'Rickshaws need to navigate crowded lanes and uneven roads without compromising passenger access. I explored a smaller footprint with room for different boarding needs.' },
      { title: 'Design process', body: 'I sketched cabin profiles, roof lines, and wheel positions, then developed the form in CAD. The proposed cabin accommodates two to four passengers and includes a side-entry ramp.' },
      { title: 'Outcome', body: 'The CAD study and render show the proposed narrow body, panoramic roof, and higher-clearance chassis.' },
    ],
    images: [
      artwork('e-rickshaw-sketches', 'Hand sketches explore narrow rickshaw silhouettes, roof lines, and wheel placement.'),
      artwork('e-rickshaw-cad', 'A wireframe drawing of the redesigned electric rickshaw shows the roof, entry, and chassis.'),
      artwork('e-rickshaw-cover', 'A studio render of the e-rickshaw concept shows its open sides, panoramic roof, and burgundy seats.'),
    ],
  },
  {
    id: 'slide-n-fold',
    name: 'Slide-N-Fold Chair',
    category: 'Product Design',
    summary: 'A wooden folding chair for small spaces and extra seating. The beta prototype uses a teak frame and plywood seat and folds flat for storage.',
    caseStudy: [
      { title: 'Challenge', body: 'Extra seating in a small room should be easy to set up and compact enough to put away between uses.' },
      { title: 'Design process', body: 'I modeled the chair in 3D and worked through its folding geometry, joinery, and material selection. The build uses teak, plywood, and softwood with an oil-and-stain finish.' },
      { title: 'Outcome', body: 'I built a beta prototype and documented both the open and folded positions, along with the backrest and joinery.' },
    ],
    images: [
      artwork('slide-n-fold-model', 'The 3D model of the Slide-N-Fold Chair placed in a furnished room.'),
      artwork('slide-n-fold-details', 'A close-up of the wooden backrest beside the chair’s compact folded profile.'),
      artwork('slide-n-fold-beta', 'The stained wooden beta prototype of the Slide-N-Fold Chair in its open position.'),
    ],
  },
  {
    id: 'eco-sort-3000',
    name: 'Eco-Sort 3000',
    category: 'Product Design',
    summary: 'A sustainable household dustbin concept that separates wet, dry, and hazardous waste within a single body.',
    caseStudy: [
      { title: 'Challenge', body: 'Households often put different types of waste into one bin, and separate bins can take up too much space. I explored how sorting could fit into a single unit.' },
      { title: 'Design process', body: 'Bamboo’s segmented structure inspired the cylindrical body and its three compartments. The design board explores a sensor lid and an internal sorting mechanism.' },
      { title: 'Outcome', body: 'The prototype let me explore how the compartments, lid, and electronics could fit together in the proposed bin.' },
    ],
    images: [
      artwork('eco-sort-sketches', 'Annotated Eco-Sort 3000 sketches explore the lid, cylinder, and types of internal dividers.'),
      artwork('eco-sort-prototype', 'Eco-Sort 3000’s green prototype components and exposed electronics on a workbench.'),
      artwork('eco-sort-mechanism', 'An exploded drawing shows the sensor lid, sorting mechanism, and three waste compartments.'),
    ],
  },
];

const covers = homeProjects.map(({ images }) => images[2].src);
const processViews = homeProjects.map(({ images }) => images[0].src);
const detailViews = homeProjects.map(({ images }) => images[1].src).reverse();
const coverRow = [...covers, ...processViews, covers[0]].slice(0, 11);
const detailRow = [...detailViews, ...[...covers].reverse()].slice(0, 10);
export const reelImages = [...coverRow, ...detailRow];
