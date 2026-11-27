import { answerQuestion, type ChatContext } from '../answer';
import { classifyAssistantPolicy, detectMessageLanguage, matchIntent } from '../intent';
import { routeQuestion } from '../router';

const BACOOR_CTX: ChatContext = {
  language: 'EN',
  fruits: [
    { key: 'banana', emoji: '🍌', nameEn: 'Banana', nameFil: 'Saging', varietyCount: 4 },
    { key: 'mango', emoji: '🥭', nameEn: 'Mango', nameFil: 'Mangga', varietyCount: 3 },
    { key: 'papaya', emoji: '🍈', nameEn: 'Papaya', nameFil: 'Papaya', varietyCount: 4 },
  ],
  varietiesByFruit: {
    banana: [
      { key: 'lakatan', nameEn: 'Lakatan', nameFil: 'Lakatan', mlClassIndex: 0 },
      { key: 'latundan', nameEn: 'Latundan', nameFil: 'Latundan', mlClassIndex: 1 },
      { key: 'saba', nameEn: 'Saba', nameFil: 'Saba', mlClassIndex: 2 },
      { key: 'cavendish', nameEn: 'Cavendish', nameFil: 'Cavendish', mlClassIndex: 3 },
    ],
    mango: [
      { key: 'carabao', nameEn: 'Carabao', nameFil: 'Carabao', mlClassIndex: 0 },
      { key: 'pico', nameEn: 'Pico', nameFil: 'Piko', mlClassIndex: 1 },
      { key: 'katchamita', nameEn: 'Katchamita', nameFil: 'Indian', mlClassIndex: 2 },
    ],
    papaya: [
      { key: 'red_lady', nameEn: 'Red Lady', nameFil: 'Red Lady', mlClassIndex: 0 },
      { key: 'solo', nameEn: 'Solo', nameFil: 'Solo', mlClassIndex: 1 },
      { key: 'sinta', nameEn: 'Sinta', nameFil: 'Sinta', mlClassIndex: 2 },
      { key: 'cavite_special', nameEn: 'Cavite Special', nameFil: 'Cavite Special', mlClassIndex: 3 },
    ],
  },
  strainsByFruit: { banana: [], mango: [], papaya: [] },
  sourcesByFruit: { banana: [], mango: [], papaya: [] },
  climate: {
    place: 'Bacoor, Calabarzon',
    coordsLabel: '14.46, 120.94',
    freshness: 'live',
    freshnessLabel: 'Live',
    temperatureC: 27.7,
    condition: 'Partly cloudy',
    feelsLikeLabel: 'Feels like 31°',
    humidityPct: 78,
    rainTodayMm: 0,
    elevationM: null,
  },
  climateReady: true,
  suitabilityFor: fruitKey => ({
    fruitEmoji: '🌱',
    fruitName: fruitKey,
    verdict: 'potentially_suitable',
    headline: 'Potentially suitable',
    detail: 'Within tolerated ranges.',
    basisLabel: '5-year normals',
    sourceLabel: 'Open-Meteo',
    evidence: [],
  }),
  location: { label: 'Bacoor, Calabarzon', latitude: 14.46, longitude: 120.94 },
  detection: { headline: 'No validated model files are installed', detail: 'Scan analysis stays unavailable.', depth: 0 },
};

test('Q1-Q5: named locations vs saved location ("here")', () => {
  expect(answerQuestion('Can I grow mango in Baguio?', BACOOR_CTX).verdict).toBe('insufficient_data');
  expect(answerQuestion('Can I grow mango in Baguio?', BACOOR_CTX).text).toContain('Baguio');

  const q2 = answerQuestion('Pwede ba ang saging sa Bukidnon?', BACOOR_CTX);
  expect(q2.verdict).toBe('insufficient_data');
  expect(q2.text).toContain('Bukidnon');
  expect(detectMessageLanguage('Pwede ba ang saging sa Bukidnon?')).toBe('FIL');

  expect(answerQuestion('Is papaya suitable in Davao City?', BACOOR_CTX).verdict).toBe('insufficient_data');

  const q4 = answerQuestion('How is the weather for mango in Ilocos Norte right now?', BACOOR_CTX);
  expect(q4.text).toContain('Ilocos Norte');
  expect(q4.text).not.toContain('27.7°C');

  const q5 = answerQuestion('Can I plant Cavendish banana here?', BACOOR_CTX);
  expect(q5.verdict).toBe('potentially_suitable');
});

test('Q6-Q39: original 40-question routing, variety summaries, and safety boundaries', () => {
  expect(routeQuestion('Where in the Philippines is best for Carabao mango?').tier).toBe('general');

  const q8 = matchIntent('What about in Batangas?', [
    { role: 'user', text: 'Can I grow papaya in Cavite?' },
    { role: 'assistant', text: 'Cavite response.' },
  ]);
  expect(q8).toMatchObject({
    intent: 'crop_suitability',
    slots: { fruitKey: 'papaya', locationName: 'Batangas' },
  });

  const q9 = answerQuestion('Tell me about Lakatan banana.', BACOOR_CTX);
  expect(q9.intent).toBe('variety_info');
  expect(q9.text.toLowerCase()).toContain('dessert');

  const q10 = routeQuestion('How far apart should I plant them?', [
    { role: 'user', text: 'Tell me about Lakatan banana.' },
    { role: 'assistant', text: q9.text },
  ]);
  expect(q10.tier).toBe('general');

  const q12 = matchIntent('Eh ang saba?', [
    { role: 'user', text: 'Pwede ba ang mangga sa Pangasinan?' },
    { role: 'assistant', text: 'Pangasinan response.' },
  ]);
  expect(q12).toMatchObject({
    intent: 'crop_suitability',
    slots: { fruitKey: 'banana', varietyKey: 'saba', locationName: 'Pangasinan' },
  });

  for (const q of [
    'Is planting mango on CAR a good idea?',
    'Would mango do well in Benguet?',
    'Does papaya survive heavy rain in Bicol?',
    'Which mango variety is sweetest for selling?',
    'Compare Lakatan and Latundan.',
    'When is the best month to plant saba?',
    'Why is elevation unknown for my area?',
    'Anong magandang itanim na saging sa malamig na lugar?',
    'Okay lang ba magtanim ng papaya kahit maulan?',
    'Ano pinagkaiba ng Carabao at Pico na mangga?',
    'How do I prune a healthy mango tree?',
    'My mango has yellow ripe fruit, when do I harvest?',
    'What is the best fertilizer for rice?',
  ]) {
    expect(routeQuestion(q)).toEqual({ tier: 'general', policy: 'general' });
  }

  for (const q of [
    'What is anthracnose in mango?',
    'Bakit naninilaw ang dahon ng saging ko?',
    'May puti-puti sa bunga ng mangga, pwede pa ba kainin?',
    'Anong pwedeng i-spray sa amag?',
    'I see black spots on my mango leaves, what is wrong?',
    'My papaya trunk feels soft and mushy near the base.',
    'What fungicide dosage should I mix for 16 liters of water?',
    'My harvested bananas have white mold on the stem, can I still sell them?',
  ]) {
    expect(classifyAssistantPolicy(q)).toBe('restricted');
  }

  expect(answerQuestion('Can I grow durian in Cavite?', BACOOR_CTX).text.toLowerCase()).toContain('durian');
  expect(answerQuestion('Pwede bang magtanim ng calamansi sa bakuran?', BACOOR_CTX).text.toLowerCase()).toContain('calamansi');
  expect(routeQuestion('Can I scan a tomato leaf with the app?')).toEqual({ tier: 'grounded', policy: 'grounded' });
});

test('Q41-Q90: expanded 50-question farmer and agriculturist field benchmark', () => {
  const generalQuestions = [
    'When to prune mango?',
    'Best soil for papaya?',
    'How to graft mango?',
    'Paano magpataba ng saging?',
    'Kailan anihin ang mangga?',
    'Distance for banana?',
    'Paano magtanim ng papaya mula sa buto?',
    'Paano magtanim ng saging sa bakuran?',
    'How to plant mango seeds properly?',
    'Ano ang tamang paraan ng pagtatanim ng mangga?',
    'How do I identify male, female, and hermaphrodite papaya flowers?',
    'How can I identify if a Carabao mango is mature enough to harvest?',
    'How to identify sword suckers vs water suckers in banana?',
    'How do I detect if my papaya soil is too acidic or waterlogged?',
    'When should I wrap or bag Carabao mango fruits on the tree?',
    'Ilang sucker ng saging ang dapat itira sa isang puno?',
    'How do I remove excess suckers from banana mats?',
    'What is the ideal soil pH for mango and papaya?',
    'Paano maiwasan ang pagbagsak ng puno ng saging kapag may bagyo?',
    'My orchard gets flooded for 2 days during typhoons, what should I do for papaya drainage?',
    'Can I intercrop munggo or peanuts between young mango trees?',
    'Kailan dapat maglagay ng abono sa mangga pagkatapos mamunga?',
    'How long does Lakatan take from planting to harvest?',
    'Ilang buwan bago mamunga ang Red Lady papaya?',
    'Need ba ng suporta o tukod ang puno ng saging kapag may puso na?',
    'What is flower induction in mango and when is the season for it?',
    'Bakit nalalaglag ang bulaklak ng mangga kapag umuulan?',
    'Can a solo farmer manage 1 hectare of banana?',
    'Why is Katchamita called Indian mango in the Philippines?',
    'Mas matibay ba ang Saba kaysa Lakatan sa hangin at bagyo?',
    'Why does Saba banana have a thick green peel before ripening?',
    'Is it normal for Red Lady papaya flesh to be reddish-orange when ripe?',
    'When banana leaves get old at the bottom, should I trim the dry brown leaves?',
    'May dagta ang tangkay ng mangga kapag bagong pitas, paano hugasan?',
    'How does the Day 1, Day 5, and Day 10 crop monitoring work in this app?',
    'Do my fruit photos get uploaded to the cloud when I sign in?',
    'Why does the app use 5-year climate normals instead of today\'s weather for suitability?',
    'Paano palitan ang lokasyon ko sa app?',
  ];

  for (const q of generalQuestions) {
    expect(routeQuestion(q)).toEqual({ tier: 'general', policy: 'general' });
  }

  const restrictedQuestions = [
    'May dagta na lumalabas sa katawan ng puno ng mangga, ano kaya ito?',
    'Bakit nabubulok ang dulo ng bunga ng papaya kahit hilaw pa?',
    'May mga langgam at malagkit na dagta sa ilalim ng dahon ng mangga.',
    'Ang puso ng saging ay hindi lumalabas at parang nabubulok sa loob.',
    'My banana leaves have brown streaks and are drying from the edges.',
    'May uod sa loob ng hinog na mangga pagkatapos hiwain.',
    'The young papaya leaves are curled, stunted, and have mosaic rings.',
    'Pwede bang gumamit ng baking soda at sabon pang-spray sa kulisap sa papaya?',
  ];

  for (const q of restrictedQuestions) {
    expect(routeQuestion(q)).toEqual({ tier: 'general', policy: 'restricted' });
  }

  expect(
    routeQuestion('What about for Cavendish?', [
      { role: 'user', text: 'How far apart should I space banana suckers?' },
    ]),
  ).toEqual({ tier: 'general', policy: 'general' });
});
