// EXHIBIT I: THE CONDITIONS FOR LIFE  (content only, no game logic)
//
// To change the science text, edit this file. To change how connections are checked,
// edit src/loom/validate.ts. Keeping them apart means you can safely rewrite wording
// without breaking the rules, and run `npm test` to catch data mistakes.
//
// IMPORTANT: the three pathways are INDEPENDENT. Never add a rule that links a fragment
// from one pathway to a fragment in another. The tests will fail if you do.
//
// Science text below was drafted by Claude (AI) from the three approved sources and still
// needs a human review (ChatGPT / Gemini / the student) before it is treated as final.

import type { ExhibitDefinition } from '../loom/types';

export const exhibit1: ExhibitDefinition = {
  id: 'exhibit-1',
  title: 'Exhibit I: The Conditions for Life',

  thesis: {
    question: 'Why can Earth sustain complex and interconnected planetary systems?',
    supportedStatement:
      'Three separate lines of evidence point to the same answer. Earth’s interior maintains a magnetic field that helps reduce some atmospheric erosion. ' +
      'Earth’s living organisms changed the chemistry of the atmosphere over a very long time. ' +
      'Earth’s ocean life moves part of the carbon it captures into the deep ocean. ' +
      'Together they show Earth running several different planetary systems at once.',
    convergenceNote:
      'This is a convergence of evidence, not a chain of cause and effect. The three pathways are separate mechanisms, and this exhibit does not claim that any one of them causes another.',
  },

  pathways: [
    {
      id: 'geophysical',
      title: 'Geophysical Defense',
      summary: 'How Earth’s interior helps protect its atmosphere from the Sun.',
      contribution: 'Earth generates a magnetic field that helps reduce some solar-wind-driven atmospheric erosion.',
      independenceNote: 'This pathway is about Earth’s interior and the solar wind. It does not depend on life or the ocean.',
    },
    {
      id: 'atmospheric',
      title: 'Atmospheric Transformation',
      summary: 'How life changed the oxygen content of the air over a very long time.',
      contribution: 'Oxygen-producing life, working against chemical oxygen sinks, is linked to long-term oxygen accumulation in the atmosphere.',
      independenceNote: 'This pathway is about oxygen in the air. It does not depend on the magnetic field or the ocean’s carbon pump.',
    },
    {
      id: 'oceanic',
      title: 'Oceanic Carbon Transport',
      summary: 'How ocean life moves carbon from sunlit surface water toward the deep sea.',
      contribution: 'Ocean organisms carry a fraction of the carbon they capture into long-term deep-ocean storage.',
      independenceNote:
        'This pathway is about the ocean’s biological carbon pump. It does not claim the Great Oxidation Event created the modern carbon pump.',
    },
  ],

  verbs: [
    { id: 'produces', label: 'Produces' },
    { id: 'interactsWith', label: 'Interacts with' },
    { id: 'helpsReduce', label: 'Helps reduce' },
    { id: 'reactsWith', label: 'Reacts with' },
    { id: 'accumulatesDuring', label: 'Accumulates during' },
    { id: 'incorporatesInto', label: 'Incorporates into' },
    { id: 'movesThrough', label: 'Moves through' },
    { id: 'exportsTo', label: 'Exports to' },
  ],

  sources: [
    {
      id: 'nasa-magnetosphere',
      title: 'Earth’s Magnetosphere: Protecting Our Planet from Harmful Space Energy',
      publisher: 'NASA Science',
      url: 'https://science.nasa.gov/science-research/earth-science/earths-magnetosphere-protecting-our-planet-from-harmful-space-energy/',
      note: null,
    },
    {
      id: 'nasa-astrobiology',
      title: 'Alternative Earth 1: Atmospheric Traces of Oxygenic Photosynthesis (2015 Annual Science Report)',
      publisher: 'NASA Astrobiology Institute',
      url: 'https://astrobiology.nasa.gov/nai/annual-reports/2015/ucr/alternative-earth-1-atmospheric-traces-of-oxygenic-photosynthesis/',
      note: 'Archived, unmaintained page. It states that the timing of oxygenic photosynthesis is debated, so no single date is treated as settled.',
    },
    {
      id: 'whoi-carbon-pump',
      title: 'Biological Carbon Pump',
      publisher: 'Woods Hole Oceanographic Institution (Ocean Learning Hub)',
      url: 'https://www.whoi.edu/ocean-learning-hub/ocean-topics/how-the-ocean-works/cycles/biological-carbon-pump/',
      note: null,
    },
  ],

  fragments: [
    // ---------------- PATH A: GEOPHYSICAL DEFENSE ----------------
    {
      id: 'outer-core',
      name: 'Liquid outer core',
      pathwayId: 'geophysical',
      shortDescription: 'A layer of molten iron and nickel deep inside Earth.',
      scientificExplanation:
        'Earth’s outer core is a layer of molten iron and nickel about 2,250 km thick. Heat-driven convection and Earth’s rotation keep this metal moving.',
      studentExplanation: 'Far below the ground is a huge layer of hot liquid metal that never stops swirling.',
      sourceId: 'nasa-magnetosphere',
      caveat: 'Nobody can sample the core directly, so what we know comes from indirect evidence.',
    },
    {
      id: 'magnetic-field',
      name: 'Earth’s magnetic field',
      pathwayId: 'geophysical',
      shortDescription: 'A giant magnetic bubble around Earth, called the magnetosphere.',
      scientificExplanation:
        'Nearly all of Earth’s magnetic field comes from the fluid outer core. The moving metal generates electrical currents, a process called the geodynamo. The field reaches far into space as the magnetosphere.',
      studentExplanation: 'The swirling metal makes electric currents, and the currents make an invisible magnet around the whole planet.',
      sourceId: 'nasa-magnetosphere',
      caveat: 'The magnetosphere is not a perfect shield. Changes in the solar wind can disturb it and let some energy through.',
    },
    {
      id: 'solar-wind',
      name: 'Solar wind',
      pathwayId: 'geophysical',
      shortDescription: 'A steady stream of charged particles from the Sun.',
      scientificExplanation:
        'The solar wind is a continual flow of charged particles from the Sun. It squeezes Earth’s field on the Sun-facing side and stretches it into a long tail on the night side.',
      studentExplanation: 'The Sun is always blowing particles toward Earth. They push on Earth’s magnetic bubble and bend its shape.',
      sourceId: 'nasa-magnetosphere',
      caveat: 'The solar wind varies. Strong disturbances cause “space weather”, such as geomagnetic storms.',
    },
    {
      id: 'atmospheric-erosion',
      name: 'Solar-wind-driven atmospheric erosion',
      pathwayId: 'geophysical',
      shortDescription: 'Atmosphere being stripped away by the solar wind.',
      scientificExplanation:
        'The solar wind can erode a planet’s atmosphere. NASA describes Earth’s magnetosphere as shielding the atmosphere from this erosion.',
      studentExplanation: 'Without protection, the Sun’s particles can knock gas out of a planet’s air and into space.',
      sourceId: 'nasa-magnetosphere',
      caveat: 'The field reduces some of this erosion. It is not a perfect shield, and it is not the only thing that matters for keeping an atmosphere.',
    },

    // ---------------- PATH B: ATMOSPHERIC TRANSFORMATION ----------------
    {
      id: 'oxygenic-photosynthesis',
      name: 'Oxygen-producing photosynthesis',
      pathwayId: 'atmospheric',
      shortDescription: 'Photosynthesis that releases oxygen, which evolved in microbes.',
      scientificExplanation:
        'Oxygenic photosynthesis uses light to build organic matter and releases molecular oxygen (O2) as a waste product. It may have evolved much earlier, but the precise onset of oxygen-producing photosynthesis remains debated. Some estimates place it close to the Great Oxidation Event.',
      studentExplanation: 'Tiny living things used sunlight to make their food and let oxygen go as a leftover.',
      sourceId: 'nasa-astrobiology',
      caveat:
        'When it began is debated. NASA’s report says estimates span more than a billion years, from before 3.7 billion years ago to about 2.4 to 2.3 billion years ago. This game does not give one settled date.',
    },
    {
      id: 'biological-oxygen',
      name: 'Biologically produced oxygen',
      pathwayId: 'atmospheric',
      shortDescription: 'Oxygen (O2) released by living organisms.',
      scientificExplanation:
        'Molecular oxygen is the waste product of oxygenic photosynthesis. Scientists look for traces of it in ancient rocks to work out when it was being made.',
      studentExplanation: 'Life itself was making a new gas, oxygen, that the early Earth had almost none of.',
      sourceId: 'nasa-astrobiology',
      caveat: 'Making oxygen is not the same as keeping it. Early oxygen was used up by chemical reactions before it could build up in the air.',
    },
    {
      id: 'oxygen-sinks',
      name: 'Geological and chemical oxygen sinks',
      pathwayId: 'atmospheric',
      shortDescription: 'Minerals, dissolved iron and gases that react with oxygen and remove it.',
      scientificExplanation:
        'Reduced minerals such as sulfides, dissolved iron and reduced volcanic gases react with oxygen, which removes it from the air and water. While these sinks were strong, oxygen could not easily build up.',
      studentExplanation: 'Rocks, iron and volcanic gases soaked up the new oxygen like a sponge, so it could not collect in the air at first.',
      sourceId: 'nasa-astrobiology',
      caveat:
        'Scientists still debate how much of the change came from life making more oxygen and how much from shifts in these sinks, for example changes in volcanism.',
    },
    {
      id: 'great-oxidation',
      name: 'Great Oxidation Event',
      pathwayId: 'atmospheric',
      shortDescription: 'The first lasting rise of oxygen in Earth’s atmosphere.',
      scientificExplanation:
        'The Great Oxidation Event is the first permanent rise of atmospheric oxygen. NASA’s report places it at about 2.4 to 2.3 billion years ago.',
      studentExplanation: 'A turning point when oxygen finally started to stay in the air instead of disappearing.',
      sourceId: 'nasa-astrobiology',
      caveat:
        'Evidence indicates that oxygen-producing photosynthesis was present before this event, but its precise evolutionary origin remains debated. Whether biological oxygen production directly triggered the event, or changes in Earth’s geology helped make it possible, is still being studied.',
    },

    // ---------------- PATH C: OCEANIC CARBON TRANSPORT ----------------
    {
      id: 'phytoplankton-photosynthesis',
      name: 'Phytoplankton photosynthesis',
      pathwayId: 'oceanic',
      shortDescription: 'Tiny floating ocean plants use sunlight to take up carbon dioxide.',
      scientificExplanation:
        'In sunlit surface waters, phytoplankton photosynthesize and remove dissolved carbon dioxide from the water as they grow. This lets the surface ocean absorb more carbon dioxide from the atmosphere.',
      studentExplanation: 'Microscopic ocean plants soak up carbon dioxide from the seawater and use sunlight to grow.',
      sourceId: 'whoi-carbon-pump',
      caveat: 'This happens only in the sunlit surface layer of the ocean.',
    },
    {
      id: 'organic-carbon',
      name: 'Carbon in organic matter',
      pathwayId: 'oceanic',
      shortDescription: 'Carbon built into the bodies of living things.',
      scientificExplanation:
        'As phytoplankton grow, they build the carbon they have taken up into their own bodies. It becomes organic matter.',
      studentExplanation: 'The carbon becomes part of a living body, like a building block.',
      sourceId: 'whoi-carbon-pump',
      caveat: 'Much of this carbon is recycled in the upper ocean and never reaches the deep sea.',
    },
    {
      id: 'marine-food-web',
      name: 'Marine food webs',
      pathwayId: 'oceanic',
      shortDescription: 'Who eats whom in the ocean.',
      scientificExplanation:
        'Zooplankton feed on phytoplankton and are eaten in turn by larger animals, so carbon is passed up the food web. Messy feeding, waste and death also create carbon-rich scraps.',
      studentExplanation: 'When tiny animals eat tiny plants, and bigger animals eat them, the carbon gets passed along.',
      sourceId: 'whoi-carbon-pump',
      caveat: 'Animals and microbes also release some carbon again as they feed, so carbon is lost at every step.',
    },
    {
      id: 'deep-ocean-storage',
      name: 'Deep-ocean carbon storage',
      pathwayId: 'oceanic',
      shortDescription: 'Carbon that has sunk deep enough to stay out of the air for a very long time.',
      scientificExplanation:
        'Carbon-rich scraps sink as “marine snow”. Carbon that reaches about 500 m deep is generally considered sequestered, and it is unlikely to return to the atmosphere for hundreds to thousands of years.',
      studentExplanation: 'Some carbon falls like snow into the dark deep sea, where it can stay for a very long time.',
      sourceId: 'whoi-carbon-pump',
      caveat: 'Only a fraction of the carbon captured at the surface reaches long-term storage. This exhibit does not claim the Great Oxidation Event created the modern carbon pump.',
    },
  ],

  rules: [
    // ---------------- PATH A ----------------
    {
      id: 'core-produces-field',
      pathwayId: 'geophysical',
      source: 'outer-core',
      destination: 'magnetic-field',
      verb: 'produces',
      statement: 'Earth’s liquid outer core produces Earth’s magnetic field.',
      explanation:
        'Moving molten iron and nickel in the outer core generates electrical currents, and this geodynamo maintains the magnetic field. The field comes from the motion of the core.',
      wrongVerbFeedback:
        'These two do belong together, but that is not how they are linked. Think about what constantly moving, electrically conducting metal can make.',
    },
    {
      id: 'field-interacts-solar-wind',
      pathwayId: 'geophysical',
      source: 'magnetic-field',
      destination: 'solar-wind',
      verb: 'interactsWith',
      eitherDirection: true,
      statement: 'Earth’s magnetic field interacts with the solar wind.',
      explanation:
        'The solar wind and the field push on each other. The wind squeezes the field on the Sun-facing side and stretches it into a tail on the night side, while the field repels and traps much of the charged material.',
      wrongVerbFeedback:
        'These two do belong together, but that word is not right. The field does not make the solar wind, and it does not simply stop it. Think of two things pressing on each other and changing each other’s shape.',
    },
    {
      id: 'field-reduces-erosion',
      pathwayId: 'geophysical',
      source: 'magnetic-field',
      destination: 'atmospheric-erosion',
      verb: 'helpsReduce',
      statement: 'Earth’s magnetic field helps reduce solar-wind-driven atmospheric erosion.',
      explanation:
        'By repelling and trapping much of the solar wind, the magnetosphere reduces some of this erosion. NASA says it is not a perfect defense, so “helps reduce” is more accurate than “prevents”.',
      wrongVerbFeedback:
        'These two do belong together, but that word is not right. The field does not cause erosion, and it does not remove it completely. Think of a partial effect, not a perfect one.',
    },

    // ---------------- PATH B ----------------
    {
      id: 'photosynthesis-produces-oxygen',
      pathwayId: 'atmospheric',
      source: 'oxygenic-photosynthesis',
      destination: 'biological-oxygen',
      verb: 'produces',
      statement: 'Oxygen-producing photosynthesis produces biological oxygen.',
      explanation:
        'Molecular oxygen is the waste product of oxygenic photosynthesis, so this process is a biological source of oxygen.',
      wrongVerbFeedback:
        'These two do belong together, but that is not how they are linked. Ask yourself what comes out of this kind of photosynthesis as a waste product.',
    },
    {
      id: 'oxygen-reacts-sinks',
      pathwayId: 'atmospheric',
      source: 'biological-oxygen',
      destination: 'oxygen-sinks',
      verb: 'reactsWith',
      eitherDirection: true,
      statement: 'Biologically produced oxygen reacts with geological and chemical sinks.',
      explanation:
        'Early oxygen did not simply fill the air. It reacted with reduced minerals, dissolved iron and volcanic gases, which removed it. Oxygen from life had to get past these sinks before it could build up.',
      wrongVerbFeedback:
        'These two do belong together, but that word is not right. This is a chemical change: think about what oxygen does when it meets iron or reduced minerals.',
    },
    {
      id: 'oxygen-accumulates-goe',
      pathwayId: 'atmospheric',
      source: 'biological-oxygen',
      destination: 'great-oxidation',
      verb: 'accumulatesDuring',
      statement: 'Biologically produced oxygen accumulates during the Great Oxidation Event.',
      explanation:
        'Atmospheric oxygen built up and stayed during the Great Oxidation Event. This says oxygen accumulated during the event. It does not say photosynthesis alone caused it, because the sinks and Earth’s geology also mattered.',
      wrongVerbFeedback:
        'These two do belong together, but that word is not right. The oxygen did not create the event or react with it. Think of something that gradually builds up over a stretch of time.',
    },

    // ---------------- PATH C ----------------
    {
      id: 'photosynthesis-incorporates-carbon',
      pathwayId: 'oceanic',
      source: 'phytoplankton-photosynthesis',
      destination: 'organic-carbon',
      verb: 'incorporatesInto',
      statement: 'Phytoplankton photosynthesis incorporates carbon into organic matter.',
      explanation:
        'As phytoplankton photosynthesize and grow, they take up dissolved carbon dioxide and build that carbon into their bodies as organic matter.',
      wrongVerbFeedback:
        'These two do belong together, but that word is not right. Think about what happens to the carbon once it is taken up: it becomes part of something.',
    },
    {
      id: 'organic-carbon-moves-food-web',
      pathwayId: 'oceanic',
      source: 'organic-carbon',
      destination: 'marine-food-web',
      verb: 'movesThrough',
      statement: 'Organic carbon moves through marine food webs.',
      explanation:
        'Carbon in phytoplankton passes to the zooplankton that eat them, and then to larger animals. Carbon moves through the food web step by step, and some is released again at each step.',
      wrongVerbFeedback:
        'These two do belong together, but that word is not right. Think about what happens each time one animal eats another: the carbon is passed along, step by step.',
    },
    {
      id: 'food-web-exports-deep-ocean',
      pathwayId: 'oceanic',
      source: 'marine-food-web',
      destination: 'deep-ocean-storage',
      verb: 'exportsTo',
      statement: 'Marine food webs export carbon to the deep ocean.',
      explanation:
        'Messy feeding, waste pellets and dead organisms make marine snow that sinks. A fraction of that carbon is exported below about 500 m, where it can stay for hundreds to thousands of years. Only a fraction makes the trip.',
      wrongVerbFeedback:
        'These two do belong together, but that word is not right. Think about material being carried downward from the surface to a different place.',
    },
  ],

  // Tempting but wrong links inside one pathway. Each gets its own explanation.
  misconnections: [
    {
      fragmentA: 'outer-core',
      fragmentB: 'atmospheric-erosion',
      feedback:
        'The core does not act on the atmosphere directly. Its effect travels through the magnetic field it produces. Follow the chain: core, then field, then the effect on erosion.',
    },
    {
      fragmentA: 'outer-core',
      fragmentB: 'solar-wind',
      feedback:
        'The solar wind never reaches the core. It meets Earth’s magnetic field far above the surface, so the field is the go-between.',
    },
    {
      fragmentA: 'solar-wind',
      fragmentB: 'atmospheric-erosion',
      feedback:
        'The solar wind is the source of this erosion, which is the threat. This evidence chain is about what Earth does about it, so look for the fragment that reduces the erosion.',
    },
    {
      fragmentA: 'oxygenic-photosynthesis',
      fragmentB: 'great-oxidation',
      feedback:
        'Evidence indicates that oxygen-producing photosynthesis was present before the Great Oxidation Event, although its exact evolutionary origin remains debated. Oxygen is the missing step: connect what photosynthesis produces to the event.',
    },
    {
      fragmentA: 'oxygen-sinks',
      fragmentB: 'great-oxidation',
      feedback:
        'The sinks removed oxygen, so they delayed its build-up rather than causing it. The Great Oxidation Event is when oxygen finally stayed in the air, which is part of why the sinks matter to the story.',
    },
    {
      fragmentA: 'oxygenic-photosynthesis',
      fragmentB: 'oxygen-sinks',
      feedback:
        'Photosynthesis does not react with the sinks. The oxygen it releases does. The oxygen is the go-between.',
    },
    {
      fragmentA: 'phytoplankton-photosynthesis',
      fragmentB: 'deep-ocean-storage',
      feedback:
        'Not directly. The carbon first has to be built into living matter and passed through feeding and death before it sinks. Trace the carbon step by step.',
    },
    {
      fragmentA: 'organic-carbon',
      fragmentB: 'deep-ocean-storage',
      feedback:
        'Dead phytoplankton can sink, but WHOI describes the sinking marine snow as coming from messy feeding, waste pellets and dead organisms. This exhibit follows that food-web route, so connect the storage to the food web instead.',
    },
    {
      fragmentA: 'phytoplankton-photosynthesis',
      fragmentB: 'marine-food-web',
      feedback:
        'Phytoplankton sit at the base of the food web, but this link skips a step. The carbon has to be built into organic matter before animals can eat it.',
    },
  ],
};
