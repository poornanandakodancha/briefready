/**
 * Field definitions, keyword patterns, vague-word detectors, and polite
 * question templates for BriefReady's 9-field project brief structure.
 */

export const BRIEF_FIELDS = [
  {
    id: 'goal',
    label: 'Goal & Purpose',
    shortLabel: 'Goal',
    hint: 'What the client wants to achieve or build.',
    keywords:
      /\b(goal|objective|aim|purpose|vision|want|wants|wanting|need|needs|looking\s+for|build|create|launch|sell|grow|increase|improve|automate|solve|website|app|portal|platform|store|shop)\b/i,
    unclearTemplate: (word) =>
      `You said '${word}'. What is the single main outcome this project needs to achieve?`,
    missingTemplate:
      'What is the main goal of this project, and what problem should it solve for your business?',
  },
  {
    id: 'audience',
    label: 'Target Audience',
    shortLabel: 'Audience',
    hint: 'Who will use, visit, or buy from the product.',
    keywords:
      /\b(audience|users?|customers?|clients?|buyers?|visitors?|shoppers?|patients?|students?|members?|teams?|families|parents|b2b|b2c|enterprise|consumers?|demographic|target\s+market|people\s+who|for\s+(?:small|local|young|busy|new))\b/i,
    unclearTemplate: (word) =>
      `You said '${word}'. Who are your primary target customers, and what do they need most?`,
    missingTemplate:
      'Who is the primary target audience or customer group for this project?',
  },
  {
    id: 'scope',
    label: 'Scope & Must-Have Features',
    shortLabel: 'Scope',
    hint: 'Core deliverables, pages, and required capabilities.',
    keywords:
      /\b(scope|features?|must[- ]have|deliverables?|include|including|includes|functionality|pages?|cart|checkout|payments?|login|auth|authentication|dashboard|bookings?|catalog|menu|offers?|specials?|search|filters?|admin|cms|notifications?|reports?|analytics|integrations?|api)\b/i,
    unclearTemplate: (word) =>
      `You said '${word}'. Which exact features are must-haves for launch versus nice-to-haves for later?`,
    missingTemplate:
      'What are the 3 to 5 must-have features or deliverables needed for the first release?',
  },
  {
    id: 'platform',
    label: 'Platform & Technology',
    shortLabel: 'Platform',
    hint: 'Web, mobile, CMS, hosting, or stack requirements.',
    keywords:
      /\b(platform|tech(?:nology)?|stack|web(?:site)?|web\s+app|mobile|ios|android|desktop|tablet|responsive|browser|shopify|wordpress|webflow|woocommerce|react|next\.?js|node\.?js|python|django|flutter|saas|cloud|hosting|aws|vercel|github\s+pages|cms|e-?commerce)\b/i,
    unclearTemplate: (word) =>
      `You said '${word}'. Which platforms or tools do you expect (for example mobile web, iOS/Android, Shopify, or custom code)?`,
    missingTemplate:
      'Which platforms or technologies should this run on, and are there any existing systems it must connect with?',
  },
  {
    id: 'design',
    label: 'Design & Branding',
    shortLabel: 'Design',
    hint: 'Visual style, brand guidelines, colors, logo, or examples.',
    keywords:
      /\b(design|brand(?:ing)?|look|feel|style|theme|aesthetic|visual|ui|ux|layout|colors?|colours?|palette|logo|fonts?|typography|guidelines|wireframe|mockup|minimal|sleek|modern)\b/i,
    unclearTemplate: (word) =>
      `You said '${word}'. Could you share 2 to 3 reference websites you like, along with any logo or brand guidelines?`,
    missingTemplate:
      'Do you have existing brand guidelines, a logo, or 2 to 3 reference sites whose style you want to follow?',
  },
  {
    id: 'timeline',
    label: 'Timeline',
    shortLabel: 'Timeline',
    hint: 'Target launch date, phases, or hard deadlines.',
    requiresConcrete: 'dateOrNumber',
    keywords:
      /\b(timeline|deadline|due\s+date|schedule|launch|ready|deliver(?:y)?|go\s+live|go-live|kickoff|milestone|soon|asap|urgent|weeks|months|days|\d+\s+(?:week|month|day)|(?:next|this)\s+(?:week|month)|quarter|q[1-4]|season|january|february|march|april|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec|202\d)\b|\b\d{1,2}\s+may\b|\bmay\s+\d{1,2}\b/i,
    unclearTemplate: (word) =>
      `You said '${word}'. What exact target date should we plan for?`,
    missingConcreteTemplate:
      'You mentioned a general timeframe without a specific date. What exact launch date or number of weeks should we plan around?',
    missingTemplate:
      'What is your target launch date, and are there any fixed event or seasonal deadlines?',
  },
  {
    id: 'budget',
    label: 'Budget',
    shortLabel: 'Budget',
    hint: 'Approved budget range, ceiling, or pricing expectation.',
    requiresConcrete: 'number',
    keywords:
      /(?:\b(?:budget|cost|price|pricing|spend|spending|invest(?:ment)?|fees?|quote|estimate|affordable|cheap|funding|retainer|usd|inr|eur|gbp|rs\.?|rupees?|dollars?|lakh|lakhs|crore)\b|[$₹€£])/i,
    unclearTemplate: (word) =>
      `You said '${word}'. What exact budget range or maximum cap has been set aside for this project?`,
    missingConcreteTemplate:
      'You mentioned budget without a specific figure. What approximate budget range or cap should we work within?',
    missingTemplate:
      'What budget range or maximum cap has been allocated for this project?',
  },
  {
    id: 'success',
    label: 'Success Measures',
    shortLabel: 'Success',
    hint: 'Measurable targets or KPIs after launch.',
    keywords:
      /\b(success|measures?|metrics?|kpis?|conversions?|convert|revenue|sales|traffic|visitors\s+per|orders\s+per|bookings\s+per|sign[- ]?ups|retention|churn|roi|analytics|benchmark|within\s+\d+\s+(?:days|weeks|months))\b/i,
    unclearTemplate: (word) =>
      `You said '${word}'. Which concrete numbers (such as monthly orders, leads, or conversion rate) will define success?`,
    missingTemplate:
      'How will we measure success after launch (for example monthly orders, sign-ups, or conversion rate)?',
  },
  {
    id: 'contact',
    label: 'Decision Makers & Contact',
    shortLabel: 'Contact',
    hint: 'Who has sign-off authority and how to reach them.',
    keywords:
      /\b(contact|decision[- ]?makers?|decision|approv(?:e|al|als)|stakeholders?|owner|founder|ceo|director|manager|lead|poc|point\s+of\s+contact|sign[- ]?off|email|phone|whatsapp|slack|reach\s+(?:me|us|out)|[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})\b/i,
    unclearTemplate: (word) =>
      `You said '${word}'. Who has final approval authority, and what is their direct email or phone number?`,
    missingTemplate:
      'Who is the primary decision-maker for approvals, and what is their preferred email or contact method?',
  },
];

/**
 * Multi-word vague phrases are checked first so longer expressions like
 * "like the big ones" are quoted in full instead of only a single word.
 */
export const VAGUE_PATTERNS = [
  /\blike the big ones\b/i,
  /\bsomething like\b/i,
  /\band so on\b/i,
  /\bstuff like that\b/i,
  /\bthings like\b/i,
  /\bmodern\b/i,
  /\bsimple\b/i,
  /\bnice\b/i,
  /\bsoon\b/i,
  /\basap\b/i,
  /\bmaybe\b/i,
  /\betc\b\.?/i,
  /\bsome\b/i,
  /\bmany\b/i,
  /\bprofessional\b/i,
  /\beasy\b/i,
  /\bfast\b/i,
  /\bsleek\b/i,
  /\bclean\b/i,
  /\bgood\b/i,
  /\bgreat\b/i,
  /\bawesome\b/i,
  /\bcool\b/i,
  /\bvarious\b/i,
  /\bseveral\b/i,
  /\beventually\b/i,
  /\bshortly\b/i,
  /\bprobably\b/i,
  /\bpossibly\b/i,
  /\bflexible\b/i,
  /\btbd\b/i,
  /\broughly\b/i,
];

export const EXAMPLE_REQUEST = `Hi team,

We are a small bakery wanting a modern website to sell cakes and custom gift boxes online. We want it ready soon, maybe before the festival season, with daily specials, combo offers etc.

Please make it look simple and work well on phones. Let us know what you need from us to get started.`;

export const EXAMPLE_PROJECT_NAME = 'Neighborhood Bakery Website';
