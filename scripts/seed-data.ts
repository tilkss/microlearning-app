/**
 * Hand-written starter cards (Phase 1). Summaries are original text; the
 * licence field describes the linked source the reader can "go deeper" into.
 */
export type SeedQuestion = {
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
};

export type SeedCard = {
  topic: string;
  title: string;
  body: string;
  takeaway: string;
  sourceUrl: string;
  licence: string;
  questions: [SeedQuestion, SeedQuestion];
};

const WIKI = "Wikipedia · CC BY-SA 4.0";

export const SEED_CARDS: SeedCard[] = [
  // ── Science ────────────────────────────────────────────────
  {
    topic: "Science",
    title: "Why the sky is blue",
    body: "Sunlight contains every colour, but air molecules don't treat them equally. Molecules much smaller than the light's wavelength scatter short wavelengths far more strongly than long ones. This is called Rayleigh scattering, and its strength rises steeply as wavelength gets shorter.\n\nBlue light is scattered all over the sky, so blue reaches your eyes from every direction. Violet is scattered even more, but the Sun emits less of it and our eyes are less sensitive to it. At sunset, light crosses much more atmosphere, so most blue is scattered away before it reaches you. What's left is orange and red.",
    takeaway: "Air scatters short (blue) wavelengths far more than long (red) ones. That makes the sky blue and sunsets red.",
    sourceUrl: "https://en.wikipedia.org/wiki/Rayleigh_scattering",
    licence: WIKI,
    questions: [
      {
        prompt: "What is the scattering of light by particles much smaller than its wavelength called?",
        options: ["Doppler effect", "Rayleigh scattering", "Total internal reflection", "Photoelectric effect"],
        correctIndex: 1,
        explanation: "Rayleigh scattering is strongest for short wavelengths, which is why blue dominates the daytime sky.",
      },
      {
        prompt: "Why do sunsets look orange and red?",
        options: [
          "Dust in the evening air glows red",
          "The Sun cools down in the evening",
          "Light crosses more atmosphere, so most blue is scattered away",
          "Clouds absorb all green light",
        ],
        correctIndex: 2,
        explanation: "Near the horizon, sunlight travels through much more air, and blue is scattered out before it reaches you.",
      },
    ],
  },
  {
    topic: "Science",
    title: "Tardigrades: the toughest animals known",
    body: "Tardigrades, or 'water bears', are eight-legged micro-animals usually around half a millimetre long. They live almost everywhere, from mountaintops to the deep sea, often in films of water on moss.\n\nTheir trick is cryptobiosis. When their environment dries out, they pull in their legs, lose most of their body water and curl into a shrivelled 'tun'. Their metabolism almost stops. In this state they can survive extreme cold, heat, radiation and pressure that would kill most life. In 2007, dried tardigrades flew on the FOTON-M3 mission and survived exposure to the vacuum of space. Some revived after returning to Earth.",
    takeaway: "Tardigrades survive extremes, even open space, by drying into a dormant 'tun' state.",
    sourceUrl: "https://en.wikipedia.org/wiki/Tardigrade",
    licence: WIKI,
    questions: [
      {
        prompt: "What is the dried, dormant form of a tardigrade called?",
        options: ["A cyst", "A spore", "A tun", "A chrysalis"],
        correctIndex: 2,
        explanation: "Tardigrades pull in their legs and dry out into a 'tun', which is how they survive harsh conditions.",
      },
      {
        prompt: "What did tardigrades survive on the 2007 FOTON-M3 mission?",
        options: [
          "Exposure to the vacuum of space",
          "A landing on the Moon",
          "Being frozen in a comet",
          "Ten years on the ISS",
        ],
        correctIndex: 0,
        explanation: "Dried tardigrades were exposed to open space in low Earth orbit, and some revived back on Earth.",
      },
    ],
  },

  // ── History ────────────────────────────────────────────────
  {
    topic: "History",
    title: "The shortest war in recorded history",
    body: "On 27 August 1896, Britain and the Sultanate of Zanzibar fought what is often called the shortest war in recorded history. When the pro-British sultan died, Khalid bin Barghash seized the throne without British approval. Britain issued an ultimatum to step down by 9 a.m.\n\nHe refused. Royal Navy ships opened fire on the palace, and the fighting ended somewhere between 38 and 45 minutes later. Around 500 people on the Zanzibari side were killed or wounded; one British sailor was injured. Khalid fled to the German consulate, and a sultan acceptable to Britain was installed.",
    takeaway: "The Anglo-Zanzibar War of 1896 lasted under an hour, about 38 to 45 minutes.",
    sourceUrl: "https://en.wikipedia.org/wiki/Anglo-Zanzibar_War",
    licence: WIKI,
    questions: [
      {
        prompt: "Which two sides fought the 1896 'shortest war'?",
        options: ["France and Morocco", "Britain and Zanzibar", "Germany and Tanzania", "Portugal and Oman"],
        correctIndex: 1,
        explanation: "The Anglo-Zanzibar War was fought between the United Kingdom and the Sultanate of Zanzibar.",
      },
      {
        prompt: "Roughly how long did the Anglo-Zanzibar War last?",
        options: ["About 3 days", "About 9 hours", "Under an hour", "About 2 weeks"],
        correctIndex: 2,
        explanation: "Estimates put it at 38 to 45 minutes.",
      },
    ],
  },
  {
    topic: "History",
    title: "The Rosetta Stone",
    body: "In 1799, French soldiers in Egypt found a broken slab of granodiorite near the town of Rashid (Rosetta). It carries one decree, issued in 196 BC, written three times: in hieroglyphs, in Demotic script and in ancient Greek.\n\nScholars could already read Greek, so the stone became a key to the other two. Thomas Young made early progress, but Jean-François Champollion announced the breakthrough in 1822. He showed that hieroglyphs combine sound signs with meaning signs. The stone passed to the British under a treaty and has been in the British Museum since 1802.",
    takeaway: "One decree written in three scripts, including Greek, let scholars finally decipher Egyptian hieroglyphs.",
    sourceUrl: "https://en.wikipedia.org/wiki/Rosetta_Stone",
    licence: WIKI,
    questions: [
      {
        prompt: "Which three scripts appear on the Rosetta Stone?",
        options: [
          "Hieroglyphs, Demotic and ancient Greek",
          "Hieroglyphs, Latin and Aramaic",
          "Cuneiform, Greek and Hebrew",
          "Demotic, Coptic and Arabic",
        ],
        correctIndex: 0,
        explanation: "The same decree is written in hieroglyphs, Demotic and ancient Greek, which scholars could already read.",
      },
      {
        prompt: "Who announced the decipherment of hieroglyphs in 1822?",
        options: ["Thomas Young", "Napoleon Bonaparte", "Howard Carter", "Jean-François Champollion"],
        correctIndex: 3,
        explanation: "Thomas Young made early progress, but Champollion made the breakthrough.",
      },
    ],
  },

  // ── Space ──────────────────────────────────────────────────
  {
    topic: "Space",
    title: "On Venus, a day outlasts a year",
    body: "Venus spins very slowly. One full rotation relative to the stars takes about 243 Earth days, but one orbit around the Sun takes only about 225 Earth days. So Venus's rotation period is longer than its year.\n\nVenus also spins 'backwards' (retrograde) compared with most planets. Seen from its surface, the Sun would rise in the west and set in the east, though the thick clouds would hide it. Because the rotation and the orbit combine, the time from one sunrise to the next is shorter, about 117 Earth days.",
    takeaway: "Venus takes about 243 Earth days to rotate once but only about 225 to orbit the Sun.",
    sourceUrl: "https://en.wikipedia.org/wiki/Venus",
    licence: WIKI,
    questions: [
      {
        prompt: "Which is longer on Venus?",
        options: [
          "Its year (one orbit)",
          "Its rotation period (one spin)",
          "They are exactly equal",
          "Venus does not rotate",
        ],
        correctIndex: 1,
        explanation: "One rotation takes about 243 Earth days, longer than the roughly 225-day orbit.",
      },
      {
        prompt: "Where would the Sun rise on Venus?",
        options: ["In the east", "In the north", "In the west", "It never rises"],
        correctIndex: 2,
        explanation: "Venus rotates retrograde, so the Sun rises in the west and sets in the east.",
      },
    ],
  },
  {
    topic: "Space",
    title: "Olympus Mons, the giant of Mars",
    body: "Olympus Mons on Mars is one of the largest volcanoes known in the Solar System. It rises about 22 km above the surrounding plains, around two and a half times the height of Mount Everest above sea level. Its base is roughly 600 km across, about the size of Poland.\n\nIt is a shield volcano, built from countless layers of very fluid lava, like the volcanoes of Hawaii but much bigger. One reason it grew so large is that Mars has no moving tectonic plates. The crust stayed parked over the same hot spot, so lava kept piling up in one place for a very long time.",
    takeaway: "Olympus Mons is a shield volcano about 22 km high. It grew huge because Mars's crust doesn't drift.",
    sourceUrl: "https://en.wikipedia.org/wiki/Olympus_Mons",
    licence: WIKI,
    questions: [
      {
        prompt: "What type of volcano is Olympus Mons?",
        options: ["Stratovolcano", "Cinder cone", "Caldera", "Shield volcano"],
        correctIndex: 3,
        explanation: "Like Hawaiian volcanoes, it was built from layer upon layer of very fluid lava.",
      },
      {
        prompt: "Why could Olympus Mons grow so large?",
        options: [
          "Mars has no moving tectonic plates",
          "Mars has stronger gravity than Earth",
          "Martian lava is thicker than Earth lava",
          "It was formed by an asteroid impact",
        ],
        correctIndex: 0,
        explanation: "With no plate motion, the crust stayed over the same hot spot and lava kept accumulating.",
      },
    ],
  },

  // ── Geography ──────────────────────────────────────────────
  {
    topic: "Geography",
    title: "Lake Baikal: deepest, oldest, fullest",
    body: "Lake Baikal in southern Siberia, Russia, holds three records. It is the deepest lake on Earth, at about 1,640 m. It is also among the oldest, thought to be around 25 million years old. And it holds more fresh water than any other lake: over a fifth of all the unfrozen fresh surface water in the world.\n\nBaikal sits in a rift valley where the crust is slowly pulling apart, so it is still getting wider. Its long isolation produced thousands of species found nowhere else. One is the Baikal seal, or nerpa, one of the few seals that live only in fresh water.",
    takeaway: "Lake Baikal is the deepest lake on Earth and holds over a fifth of the world's unfrozen surface fresh water.",
    sourceUrl: "https://en.wikipedia.org/wiki/Lake_Baikal",
    licence: WIKI,
    questions: [
      {
        prompt: "About how deep is Lake Baikal at its deepest point?",
        options: ["About 400 m", "About 1,640 m", "About 3,200 m", "About 900 m"],
        correctIndex: 1,
        explanation: "At roughly 1,640 m, Baikal is the deepest lake in the world.",
      },
      {
        prompt: "What unusual animal lives only around Lake Baikal?",
        options: ["A freshwater seal", "A freshwater dolphin", "A cave bear", "A lake shark"],
        correctIndex: 0,
        explanation: "The Baikal seal (nerpa) lives only in fresh water and is found nowhere else.",
      },
    ],
  },
  {
    topic: "Geography",
    title: "'Karst' is named after a Slovenian plateau",
    body: "Karst is a landscape shaped by water slowly dissolving soluble rock, usually limestone. Rainwater picks up carbon dioxide and becomes slightly acidic. Over time it carves sinkholes, disappearing rivers, springs and huge cave systems.\n\nThe word comes from the Kras plateau, which spans south-western Slovenia and north-eastern Italy. Its German name is Karst. Geologists studied it so closely in the 19th century that its name became the scientific term used worldwide. The region is also home to the olm, a blind, pale cave salamander that lives only in the dark waters of these caves. It can live for over a century.",
    takeaway: "The global term 'karst' comes from the Kras plateau in Slovenia and Italy.",
    sourceUrl: "https://en.wikipedia.org/wiki/Karst",
    licence: WIKI,
    questions: [
      {
        prompt: "What mainly creates karst landscapes?",
        options: [
          "Glaciers grinding down granite",
          "Volcanic eruptions",
          "Slightly acidic water dissolving rock like limestone",
          "Wind erosion of sand dunes",
        ],
        correctIndex: 2,
        explanation: "Rainwater with dissolved CO₂ slowly dissolves limestone, carving caves and sinkholes.",
      },
      {
        prompt: "What is the olm?",
        options: [
          "A type of limestone",
          "A blind cave salamander",
          "A Slovenian river",
          "An underground lake",
        ],
        correctIndex: 1,
        explanation: "The olm is a blind, pale amphibian that lives in the cave waters of the Dinaric karst.",
      },
    ],
  },

  // ── Technology ─────────────────────────────────────────────
  {
    topic: "Technology",
    title: "The 'first computer bug' was a real moth",
    body: "In September 1947, operators of the Harvard Mark II computer traced a fault to a moth trapped in one of its relays. They taped the insect into the logbook with the note 'First actual case of bug being found.' The page is now held by the Smithsonian.\n\nThe story is often linked to computing pioneer Grace Hopper, who liked to tell it. But the joke in the note is that 'bug' was already engineering slang for a defect. Thomas Edison used it in the 1870s. The moth didn't invent the word. It was a literal example of a term engineers already used.",
    takeaway: "The 1947 moth was a literal 'bug', but engineers had used the word for faults since at least the 1870s.",
    sourceUrl: "https://en.wikipedia.org/wiki/Software_bug",
    licence: WIKI,
    questions: [
      {
        prompt: "What was found in the Harvard Mark II relay in 1947?",
        options: ["A cockroach", "A mouse", "A spider", "A moth"],
        correctIndex: 3,
        explanation: "A moth was taped into the logbook as the 'first actual case of bug being found'.",
      },
      {
        prompt: "Did the 1947 moth give us the word 'bug' for a defect?",
        options: [
          "Yes, the word was coined that day",
          "No, engineers already used 'bug' for faults",
          "Yes, Grace Hopper invented it afterwards",
          "No, the word came from early video games",
        ],
        correctIndex: 1,
        explanation: "'Bug' was already engineering slang. Edison used it in the 1870s.",
      },
    ],
  },
  {
    topic: "Technology",
    title: "Public-key cryptography in one minute",
    body: "Older encryption needed both sides to share one secret key in advance, which is hard to arrange with a stranger. Public-key cryptography solves this with a pair of linked keys. The public key can be shared with anyone. The private key never leaves its owner.\n\nAnything locked with the public key can only be unlocked with the matching private key. It works in reverse too: data signed with a private key can be checked by anyone holding the public key. This proves who sent it. Whitfield Diffie and Martin Hellman published the idea openly in 1976, and the RSA algorithm followed in 1977. Every HTTPS connection relies on these ideas.",
    takeaway: "A shareable public key and a secret private key let strangers communicate securely and verify signatures.",
    sourceUrl: "https://en.wikipedia.org/wiki/Public-key_cryptography",
    licence: WIKI,
    questions: [
      {
        prompt: "In public-key cryptography, which key must stay secret?",
        options: ["The public key", "The private key", "Both keys", "Neither key"],
        correctIndex: 1,
        explanation: "The public key can be shared freely. Only the private key must stay with its owner.",
      },
      {
        prompt: "How can anyone check a digital signature?",
        options: [
          "By using the signer's public key",
          "By asking the signer for their private key",
          "By decrypting it with a shared password",
          "Signatures can't be checked by others",
        ],
        correctIndex: 0,
        explanation: "A signature made with the private key can be checked by anyone with the matching public key.",
      },
    ],
  },

  // ── Psychology ─────────────────────────────────────────────
  {
    topic: "Psychology",
    title: "The Zeigarnik effect: unfinished tasks linger",
    body: "In the 1920s, psychologist Bluma Zeigarnik studied a pattern her teacher Kurt Lewin had noticed in a Berlin restaurant. Waiters remembered complicated unpaid orders well, but forgot them almost as soon as the bill was settled.\n\nIn her experiments, people were given simple tasks and interrupted before finishing some of them. Later they tended to recall the interrupted tasks better than the completed ones. The idea is that starting a task creates mental tension that stays until it is done. Later replications have had mixed results, but the idea is still widely cited. It's one reason that writing down an unfinished task can help you stop thinking about it.",
    takeaway: "People often remember interrupted, unfinished tasks better than completed ones.",
    sourceUrl: "https://en.wikipedia.org/wiki/Zeigarnik_effect",
    licence: WIKI,
    questions: [
      {
        prompt: "What does the Zeigarnik effect describe?",
        options: [
          "Remembering the first item in a list best",
          "Better memory for interrupted or unfinished tasks",
          "Forgetting faces faster than names",
          "Overestimating your own skill",
        ],
        correctIndex: 1,
        explanation: "Zeigarnik found that interrupted tasks were often recalled better than completed ones.",
      },
      {
        prompt: "What everyday observation inspired the research?",
        options: [
          "Students cramming for exams",
          "Waiters remembering unpaid orders",
          "Drivers forgetting where they parked",
          "Musicians memorising songs",
        ],
        correctIndex: 1,
        explanation: "Waiters remembered orders until they were paid, then quickly forgot them.",
      },
    ],
  },
  {
    topic: "Psychology",
    title: "The Dunning–Kruger effect",
    body: "In 1999, David Dunning and Justin Kruger published a study of people taking tests in humour, grammar and logical reasoning. Those who scored lowest greatly overestimated how well they had done. Top scorers slightly underestimated their relative standing.\n\nTheir explanation was a 'double burden'. The skills you need to do something well are often the same skills you need to notice that you are doing it badly. The effect became a popular catchphrase, often oversimplified as 'stupid people think they're smart'. Researchers still debate how much of it comes from statistical artefacts, such as regression to the mean, rather than psychology.",
    takeaway: "People with low skill in an area often overestimate their ability, partly because they can't spot their own mistakes.",
    sourceUrl: "https://en.wikipedia.org/wiki/Dunning%E2%80%93Kruger_effect",
    licence: WIKI,
    questions: [
      {
        prompt: "In the 1999 study, how did the lowest scorers rate their performance?",
        options: [
          "Accurately",
          "They greatly overestimated it",
          "They greatly underestimated it",
          "They refused to rate it",
        ],
        correctIndex: 1,
        explanation: "The lowest performers judged themselves far better than they actually were.",
      },
      {
        prompt: "What is the proposed 'double burden'?",
        options: [
          "Low skill also makes it hard to recognise your own errors",
          "Experts must work twice as hard",
          "Tests measure two skills at once",
          "Confidence and memory decline together",
        ],
        correctIndex: 0,
        explanation: "The skills needed to perform well are often the skills needed to judge your performance.",
      },
    ],
  },

  // ── Money and economics ────────────────────────────────────
  {
    topic: "Money and economics",
    title: "The rule of 72",
    body: "With compound interest, you earn interest on your interest, so money grows faster and faster. The rule of 72 is a quick mental shortcut to estimate how long it takes for an amount to double.\n\nDivide 72 by the annual percentage rate. At 6% a year, money roughly doubles in 72 ÷ 6 = 12 years. At 9% it takes about 8 years. The same trick works in reverse for inflation: at 3% inflation, prices double in about 24 years. The rule is only an approximation, but it is very close for typical rates between about 6% and 10%. The number 72 is used because it divides evenly by many common rates.",
    takeaway: "To estimate doubling time, divide 72 by the yearly percentage rate.",
    sourceUrl: "https://en.wikipedia.org/wiki/Rule_of_72",
    licence: WIKI,
    questions: [
      {
        prompt: "Using the rule of 72, about how long does money take to double at 8% per year?",
        options: ["About 6 years", "About 9 years", "About 12 years", "About 18 years"],
        correctIndex: 1,
        explanation: "72 ÷ 8 = 9 years.",
      },
      {
        prompt: "If inflation runs at 3% a year, roughly when do prices double?",
        options: ["In about 3 years", "In about 10 years", "In about 24 years", "In about 72 years"],
        correctIndex: 2,
        explanation: "72 ÷ 3 = 24 years. The rule works for any steady compound growth rate, including inflation.",
      },
    ],
  },
  {
    topic: "Money and economics",
    title: "Weimar Germany's hyperinflation",
    body: "After the First World War, Germany owed huge reparations and printed money to cover its debts. When the Ruhr was occupied in 1923 and industry stalled, inflation spiralled into hyperinflation. At its peak, prices were doubling every few days.\n\nBy November 1923, one US dollar was worth about 4.2 trillion paper marks. Workers were paid once or twice a day and rushed to spend their wages before prices rose again. Savings were wiped out, which hit the middle class especially hard. The crisis ended when a new currency, the Rentenmark, was introduced in late 1923. The memory still shapes German attitudes to inflation today.",
    takeaway: "In 1923, German prices doubled every few days. By November one dollar bought about 4.2 trillion marks.",
    sourceUrl: "https://en.wikipedia.org/wiki/Hyperinflation_in_the_Weimar_Republic",
    licence: WIKI,
    questions: [
      {
        prompt: "In November 1923, roughly how many paper marks equalled one US dollar?",
        options: ["4,200", "4.2 million", "4.2 billion", "4.2 trillion"],
        correctIndex: 3,
        explanation: "At the peak, a dollar was worth about 4.2 trillion paper marks.",
      },
      {
        prompt: "What new currency helped end the crisis in late 1923?",
        options: ["The Euro", "The Rentenmark", "The Deutsche Mark", "The Reichsthaler"],
        correctIndex: 1,
        explanation: "The Rentenmark was introduced in late 1923 and stabilised prices.",
      },
    ],
  },

  // ── Art and culture ────────────────────────────────────────
  {
    topic: "Art and culture",
    title: "How a theft made the Mona Lisa famous",
    body: "Leonardo da Vinci's Mona Lisa was admired by art lovers for centuries, but it wasn't a household name. That changed on 21 August 1911, when it disappeared from the Louvre in Paris. The thief was Vincenzo Peruggia, an Italian handyman who had worked at the museum. He walked out with it hidden under his clothing.\n\nThe theft made headlines around the world, and crowds came to stare at the empty space on the wall. Peruggia kept the painting for over two years. He was caught in Florence in 1913 when he tried to sell it. By the time it returned to the Louvre, it had become the most famous painting in the world.",
    takeaway: "The 1911 theft from the Louvre turned the Mona Lisa into the world's most famous painting.",
    sourceUrl: "https://en.wikipedia.org/wiki/Mona_Lisa",
    licence: WIKI,
    questions: [
      {
        prompt: "Who stole the Mona Lisa in 1911?",
        options: [
          "Pablo Picasso",
          "A Louvre security guard from Paris",
          "Vincenzo Peruggia, a former Louvre worker",
          "An art collector from London",
        ],
        correctIndex: 2,
        explanation: "Vincenzo Peruggia, an Italian handyman who had worked at the Louvre, took it.",
      },
      {
        prompt: "Where was the painting recovered in 1913?",
        options: ["Rome", "Florence", "Milan", "Nice"],
        correctIndex: 1,
        explanation: "Peruggia was caught in Florence when he tried to sell it.",
      },
    ],
  },
  {
    topic: "Art and culture",
    title: "Hokusai's The Great Wave",
    body: "The Great Wave off Kanagawa is a Japanese woodblock print by Katsushika Hokusai, made around 1831. It shows a towering wave with claw-like foam about to crash onto three boats. Mount Fuji appears small and calm in the distance.\n\nIt was the first print in his series Thirty-six Views of Mount Fuji. Because woodblock prints could be made in large numbers, thousands of copies were made. Hokusai made striking use of Prussian blue, a synthetic pigment newly imported to Japan. In the late 19th century the print helped spark the European craze for Japanese art. Artists such as Claude Monet and Vincent van Gogh collected or admired Japanese prints.",
    takeaway: "Hokusai's Great Wave (about 1831) is a woodblock print from his series Thirty-six Views of Mount Fuji.",
    sourceUrl: "https://en.wikipedia.org/wiki/The_Great_Wave_off_Kanagawa",
    licence: WIKI,
    questions: [
      {
        prompt: "Which mountain appears in the background of The Great Wave?",
        options: ["Mount Everest", "Mount Kilimanjaro", "Mount Fuji", "Mount Olympus"],
        correctIndex: 2,
        explanation: "The print is part of Thirty-six Views of Mount Fuji, and Fuji sits small behind the wave.",
      },
      {
        prompt: "What technique was used to make The Great Wave?",
        options: ["Oil painting", "Woodblock printing", "Fresco", "Watercolour on silk"],
        correctIndex: 1,
        explanation: "It is a woodblock print, so many copies could be made.",
      },
    ],
  },

  // ── Words and language ─────────────────────────────────────
  {
    topic: "Words and language",
    title: "'Robot' comes from Czech",
    body: "The word 'robot' first appeared in Karel Čapek's 1920 play R.U.R. (Rossum's Universal Robots). In the play, a factory makes artificial workers who eventually rebel against humanity. Čapek credited his brother Josef, a painter and writer, with suggesting the word.\n\nIt comes from the Czech 'robota', meaning forced labour, the kind of work serfs owed their lords. Related words exist across Slavic languages; Slovenian 'robota', for example, also means drudgery or forced labour. Čapek's robots were made of synthetic flesh rather than metal, but the word quickly spread worldwide for any artificial worker.",
    takeaway: "'Robot' entered English from Čapek's 1920 play R.U.R. It comes from Czech 'robota', meaning forced labour.",
    sourceUrl: "https://en.wikipedia.org/wiki/R.U.R.",
    licence: WIKI,
    questions: [
      {
        prompt: "What does the Czech root 'robota' mean?",
        options: ["Machine", "Forced labour", "Metal man", "Thinking"],
        correctIndex: 1,
        explanation: "'Robota' means forced labour or drudgery, the work serfs owed their lords.",
      },
      {
        prompt: "Who suggested the word 'robot' to Karel Čapek?",
        options: ["His brother Josef", "Isaac Asimov", "His publisher", "Nikola Tesla"],
        correctIndex: 0,
        explanation: "Karel credited his brother Josef Čapek with the word.",
      },
    ],
  },
  {
    topic: "Words and language",
    title: "Quarantine means 'forty days'",
    body: "The word 'quarantine' comes from the Venetian 'quaranta giorni', forty days. During the plague epidemics of the 14th and 15th centuries, ships arriving from infected ports had to wait before passengers and goods could come ashore.\n\nThe idea was first written into law in 1377 by the Republic of Ragusa, today's Dubrovnik in Croatia. It required an isolation period of thirty days, called a 'trentino'. This was later extended to forty days, and the Italian word for that longer period gave us 'quarantine'. Why forty? Historians suggest it may echo religious traditions, such as the forty days of Lent.",
    takeaway: "'Quarantine' comes from the Venetian for 'forty days', the isolation period for ships during plague outbreaks.",
    sourceUrl: "https://en.wikipedia.org/wiki/Quarantine",
    licence: WIKI,
    questions: [
      {
        prompt: "What does 'quaranta giorni' mean?",
        options: ["Forty days", "Closed port", "Sick ship", "Fourteen nights"],
        correctIndex: 0,
        explanation: "It is Venetian Italian for 'forty days', the length of the isolation period.",
      },
      {
        prompt: "Which city first legislated an isolation period in 1377?",
        options: ["Venice", "Ragusa (Dubrovnik)", "Genoa", "Marseille"],
        correctIndex: 1,
        explanation: "Ragusa (Dubrovnik) introduced a 30-day 'trentino', later extended to forty days.",
      },
    ],
  },

  // ── Health and the body ────────────────────────────────────
  {
    topic: "Health and the body",
    title: "You had more bones as a baby",
    body: "An adult human skeleton usually has 206 bones. A newborn has around 270 to 300 bony pieces, many still partly made of cartilage. As children grow, many of these pieces fuse together. The skull, for example, starts as several plates separated by soft spots called fontanelles, which let the head squeeze through the birth canal.\n\nThe sacrum at the base of the spine and the pelvic bones also form by fusion. The smallest bone in the body, the stapes in the middle ear, is about 3 mm long. It passes sound vibrations to the inner ear. The longest bone is the femur, in the thigh.",
    takeaway: "Babies start with around 270–300 bony pieces, which fuse into the adult's 206 bones.",
    sourceUrl: "https://en.wikipedia.org/wiki/Human_skeleton",
    licence: WIKI,
    questions: [
      {
        prompt: "How many bones does a typical adult human skeleton have?",
        options: ["156", "206", "270", "306"],
        correctIndex: 1,
        explanation: "Adults usually have 206 bones after many childhood bones fuse.",
      },
      {
        prompt: "What is the smallest bone in the human body?",
        options: ["The stapes in the middle ear", "The pinky toe bone", "The coccyx", "The hyoid"],
        correctIndex: 0,
        explanation: "The stapes, about 3 mm long, passes vibrations to the inner ear.",
      },
    ],
  },
  {
    topic: "Health and the body",
    title: "What causes brain freeze",
    body: "Eat ice cream too fast and you may feel a sharp pain in your forehead, often called 'brain freeze'. The medical name is sphenopalatine ganglioneuralgia. It is usually triggered when something very cold touches the roof of the mouth or the back of the throat.\n\nThe leading explanation involves blood vessels. The sudden cold makes vessels in the area constrict and then quickly widen again. Pain receptors pick up this rapid change, and the signal is felt as pain in the forehead, a kind of referred pain. The headache usually fades within a minute. Warming the roof of your mouth, for example by pressing your tongue against it, can help it pass sooner.",
    takeaway: "Brain freeze is referred pain from blood vessels in the mouth and throat reacting to sudden cold.",
    sourceUrl: "https://en.wikipedia.org/wiki/Ice-cream_headache",
    licence: WIKI,
    questions: [
      {
        prompt: "What usually triggers brain freeze?",
        options: [
          "Cold touching the roof of the mouth or back of the throat",
          "Cold air entering the ears",
          "Sugar reaching the brain too quickly",
          "Freezing of the sinuses",
        ],
        correctIndex: 0,
        explanation: "Very cold food or drink on the palate or throat sets it off.",
      },
      {
        prompt: "What is a simple way to ease brain freeze faster?",
        options: [
          "Drink more cold water",
          "Press your tongue against the roof of your mouth",
          "Hold your breath",
          "Tilt your head back",
        ],
        correctIndex: 1,
        explanation: "Warming the palate helps the blood vessels settle, so the pain passes sooner.",
      },
    ],
  },
];
