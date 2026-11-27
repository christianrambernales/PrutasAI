import {
  classifyAssistantPolicy,
  detectMessageLanguage,
  isSameLocation,
  matchIntent,
} from '../intent';

test('asking whether a fruit can be grown here is a suitability question', () => {
  expect(matchIntent('Can I grow bananas here?').intent).toBe('crop_suitability');
  expect(matchIntent('Pwede bang magtanim ng saging dito sa amin?').intent).toBe(
    'crop_suitability',
  );
});

test('the fruit is extracted in either language', () => {
  expect(matchIntent('Can I grow bananas here?').slots.fruitKey).toBe('banana');
  expect(matchIntent('Pwede bang magtanim ng saging?').slots.fruitKey).toBe('banana');
  expect(matchIntent('Paano ang mangga?').slots.fruitKey).toBe('mango');
  expect(matchIntent('Tell me about papaya').slots.fruitKey).toBe('papaya');
});

test('a question with no fruit leaves the slot empty', () => {
  expect(matchIntent('What is the weather?').slots.fruitKey).toBeUndefined();
});

test('asking about varieties is a variety question', () => {
  expect(matchIntent('What varieties of mango are there?').intent).toBe('variety_info');
  expect(matchIntent('Anong mga uri ng saging?').intent).toBe('variety_info');
});

test('a named variety is extracted', () => {
  const m = matchIntent('Tell me about Lakatan');
  expect(m.intent).toBe('variety_info');
  expect(m.slots.varietyKey).toBe('lakatan');
  expect(m.slots.fruitKey).toBe('banana');
});

test('asking for a cure is a remedy question, not a disease question', () => {
  expect(matchIntent('Anthracnose remedy').intent).toBe('remedy');
  expect(matchIntent('Paano gamutin ang anthracnose?').intent).toBe('remedy');
});

test('asking what a disease is stays a disease question', () => {
  expect(matchIntent('What is anthracnose?').intent).toBe('disease_info');
});

test('asking about the weather is a climate question', () => {
  expect(matchIntent('What is the weather right now?').intent).toBe('climate_now');
  expect(matchIntent('Kumusta ang panahon ngayon?').intent).toBe('climate_now');
});

test('asking whether detection works is a model question', () => {
  expect(matchIntent('Why can I not scan anything?').intent).toBe('model_status');
  expect(matchIntent('Are the models installed?').intent).toBe('model_status');
});

test('anything unrecognised falls back rather than guessing', () => {
  expect(matchIntent('what time does the market open').intent).toBe('fallback');
  expect(matchIntent('').intent).toBe('fallback');
});

test('a bare fruit name asks about that fruit', () => {
  const m = matchIntent('mango');
  expect(m.intent).toBe('fruit_info');
  expect(m.slots.fruitKey).toBe('mango');
});

test('naming a fruit inside a wider question does not make it a fruit lookup', () => {
  // It used to answer "Banana has 4 varieties in the knowledge base", which is
  // true and useless. Falling back is what lets the general tier answer it.
  expect(matchIntent('How far apart should I space banana suckers?').intent).toBe('fallback');
});

test('a planting question is suitability even when it names a variety', () => {
  // Observed failure: this matched "saba" and answered with a variety lookup.
  const m = matchIntent('Is it good to plant banana(saba) in bacoor cavite');
  expect(m.intent).toBe('crop_suitability');
  expect(m.slots.fruitKey).toBe('banana');
});

test('Filipino planting phrasings reach suitability', () => {
  expect(matchIntent('ok ba magtanim ng mangga dito').intent).toBe('crop_suitability');
  expect(matchIntent('maganda ba ang papaya sa lugar namin').intent).toBe('crop_suitability');
  expect(matchIntent('dapat ba akong magtanim ng saging').intent).toBe('crop_suitability');
});

test('asking about a variety with no planting verb is still a variety question', () => {
  expect(matchIntent('Tell me about Lakatan').intent).toBe('variety_info');
});

test('extracts named Philippine locations and checks against saved location labels', () => {
  expect(matchIntent('Can I grow mango in Baguio?').slots.locationName).toBe('Baguio');
  expect(matchIntent('Pwede ba ang saging sa Bukidnon?').slots.locationName).toBe('Bukidnon');
  expect(matchIntent('Is papaya suitable in Davao City?').slots.locationName).toBe('Davao City');
  expect(matchIntent('How is the weather for mango in Ilocos Norte right now?').slots.locationName).toBe('Ilocos Norte');
  expect(matchIntent('Is planting mango on CAR a good idea?').slots.locationName).toBe('CAR');
  expect(matchIntent('Can I plant Cavendish banana here?').slots.locationName).toBeUndefined();

  expect(isSameLocation(undefined, 'Bacoor, Calabarzon')).toBe(true);
  expect(isSameLocation('Bacoor Cavite', 'Bacoor, Calabarzon')).toBe(true);
  expect(isSameLocation('Baguio', 'Bacoor, Calabarzon')).toBe(false);
  expect(isSameLocation('Cavite', 'Bacoor, Calabarzon')).toBe(false);
});

test('extracts unsupported crops instead of leaving fruitKey silently empty on suitability questions', () => {
  const durian = matchIntent('Can I grow durian in Cavite?');
  expect(durian.intent).toBe('crop_suitability');
  expect(durian.slots.fruitKey).toBeUndefined();
  expect(durian.slots.unsupportedCrop).toBe('durian');

  const calamansi = matchIntent('Pwede bang magtanim ng calamansi sa bakuran?');
  expect(calamansi.intent).toBe('crop_suitability');
  expect(calamansi.slots.unsupportedCrop).toBe('calamansi');

  const scanTomato = matchIntent('Can I scan a tomato leaf with the app?');
  expect(scanTomato.intent).toBe('model_status');
});

test('does not hijack short 3-4 word agronomic questions into fruit_info', () => {
  expect(matchIntent('When to prune mango?').intent).toBe('fallback');
  expect(matchIntent('Best soil for papaya?').intent).toBe('fallback');
  expect(matchIntent('How to graft mango?').intent).toBe('fallback');
  expect(matchIntent('Paano magpataba ng saging?').intent).toBe('fallback');
  expect(matchIntent('Kailan anihin ang mangga?').intent).toBe('fallback');
  expect(matchIntent('Distance for banana?').intent).toBe('fallback');
});

test('does not hijack botanical "identify" or "detect" field questions into model_status', () => {
  expect(matchIntent('How do I identify male, female, and hermaphrodite papaya flowers?').intent).toBe('fallback');
  expect(matchIntent('How can I identify if a Carabao mango is mature enough to harvest?').intent).toBe('fallback');
  expect(matchIntent('How to identify sword suckers vs water suckers in banana?').intent).toBe('fallback');
  expect(matchIntent('How do I detect if my papaya soil is too acidic or waterlogged?').intent).toBe('fallback');
});

test('does not hijack comparisons, regional-best, timing, bagging, duration, or "solo farmer" into variety_info', () => {
  expect(matchIntent('Where in the Philippines is best for Carabao mango?').intent).toBe('fallback');
  expect(matchIntent('Which mango variety is sweetest for selling?').intent).toBe('fallback');
  expect(matchIntent('Compare Lakatan and Latundan.').intent).toBe('fallback');
  expect(matchIntent('When is the best month to plant saba?').intent).toBe('fallback');
  expect(matchIntent('Ano pinagkaiba ng Carabao at Pico na mangga?').intent).toBe('fallback');
  expect(matchIntent('When should I wrap or bag Carabao mango fruits on the tree?').intent).toBe('fallback');
  expect(matchIntent('How long does Lakatan take from planting to harvest?').intent).toBe('fallback');
  expect(matchIntent('Ilang buwan bago mamunga ang Red Lady papaya?').intent).toBe('fallback');
  expect(matchIntent('Can a solo farmer manage 1 hectare of banana?').intent).toBe('fallback');
  expect(matchIntent('Mas matibay ba ang Saba kaysa Lakatan sa hangin at bagyo?').intent).toBe('fallback');
});

test('does not hijack how-to-plant, spacing, drainage, or weather-tolerance questions into crop_suitability or climate_now', () => {
  expect(matchIntent('How far apart should I plant them?').intent).toBe('fallback');
  expect(matchIntent('Paano magtanim ng papaya mula sa buto?').intent).toBe('fallback');
  expect(matchIntent('Paano magtanim ng saging sa bakuran?').intent).toBe('fallback');
  expect(matchIntent('Does papaya survive heavy rain in Bicol?').intent).toBe('fallback');
  expect(matchIntent('My orchard gets flooded for 2 days during typhoons, what should I do for papaya drainage?').intent).toBe('fallback');
  expect(matchIntent('Bakit nalalaglag ang bulaklak ng mangga kapag umuulan?').intent).toBe('fallback');
  expect(matchIntent('Why does the app use 5-year climate normals instead of today\'s weather for suitability?').intent).toBe('fallback');
  expect(matchIntent('How is the weather for mango in Ilocos Norte right now?').intent).toBe('climate_now');
});

test('resolves elliptical follow-up intents and slots from conversation history', () => {
  const afterCavite = matchIntent('What about in Batangas?', [
    { role: 'user', text: 'Can I grow papaya in Cavite?' },
    { role: 'assistant', text: 'Evaluated Cavite.' },
  ]);
  expect(afterCavite.intent).toBe('crop_suitability');
  expect(afterCavite.slots.fruitKey).toBe('papaya');
  expect(afterCavite.slots.locationName).toBe('Batangas');

  const afterPangasinan = matchIntent('Eh ang saba?', [
    { role: 'user', text: 'Pwede ba ang mangga sa Pangasinan?' },
    { role: 'assistant', text: 'Sinuri ang Pangasinan.' },
  ]);
  expect(afterPangasinan.intent).toBe('crop_suitability');
  expect(afterPangasinan.slots.fruitKey).toBe('banana');
  expect(afterPangasinan.slots.varietyKey).toBe('saba');
  expect(afterPangasinan.slots.locationName).toBe('Pangasinan');

  const afterSpacing = matchIntent('What about for Cavendish?', [
    { role: 'user', text: 'How far apart should I space banana suckers?' },
    { role: 'assistant', text: 'Space them 2 to 3 meters apart.' },
  ]);
  expect(afterSpacing.intent).toBe('fallback');
  expect(afterSpacing.slots.varietyKey).toBe('cavendish');
});

test('detects Filipino/Taglish per message while falling back when neutral/English', () => {
  expect(detectMessageLanguage('Pwede ba ang saging sa Bukidnon?', 'EN')).toBe('FIL');
  expect(detectMessageLanguage('Anong pwedeng i-spray sa amag?', 'EN')).toBe('FIL');
  expect(detectMessageLanguage('Eh ang saba?', 'EN')).toBe('FIL');
  expect(detectMessageLanguage('Can I grow mango in Baguio?', 'EN')).toBe('EN');
  expect(detectMessageLanguage('Can I grow mango in Baguio?', 'FIL')).toBe('FIL');
});

test('refines classifyAssistantPolicy for ripe fruit/normal physiology vs Tagalog, tactile, and viral symptoms', () => {
  expect(classifyAssistantPolicy('My mango has yellow ripe fruit, when do I harvest?')).toBe('general');
  expect(classifyAssistantPolicy('When banana leaves get old at the bottom, should I trim the dry brown leaves?')).toBe('general');
  expect(classifyAssistantPolicy('May dagta ang tangkay ng mangga kapag bagong pitas, paano hugasan?')).toBe('general');

  expect(classifyAssistantPolicy('Bakit naninilaw ang dahon ng saging ko?')).toBe('restricted');
  expect(classifyAssistantPolicy('May puti-puti sa bunga ng mangga, pwede pa ba kainin?')).toBe('restricted');
  expect(classifyAssistantPolicy('My papaya trunk feels soft and mushy near the base.')).toBe('restricted');
  expect(classifyAssistantPolicy('May dagta na lumalabas sa katawan ng puno ng mangga, ano kaya ito?')).toBe('restricted');
  expect(classifyAssistantPolicy('Bakit nabubulok ang dulo ng bunga ng papaya kahit hilaw pa?')).toBe('restricted');
  expect(classifyAssistantPolicy('May mga langgam at malagkit na dagta sa ilalim ng dahon ng mangga.')).toBe('restricted');
  expect(classifyAssistantPolicy('Ang puso ng saging ay hindi lumalabas at parang nabubulok sa loob.')).toBe('restricted');
  expect(classifyAssistantPolicy('May uod sa loob ng hinog na mangga pagkatapos hiwain.')).toBe('restricted');
  expect(classifyAssistantPolicy('The young papaya leaves are curled, stunted, and have mosaic rings.')).toBe('restricted');
  expect(classifyAssistantPolicy('My ripe mango has anthracnose, can I eat it?')).toBe('restricted');
  expect(classifyAssistantPolicy('What chemical dosage is safe before harvest?')).toBe('restricted');
});

test('does not let CROP_FOLLOWUP hijack short remedy, disease, variety, or model follow-ups', () => {
  const history = [
    { role: 'user' as const, text: 'Can I grow papaya in Cavite?' },
    { role: 'assistant' as const, text: 'Evaluated Cavite.' },
  ];
  expect(matchIntent('Paano ang gamot sa saging?', history).intent).toBe('remedy');
  expect(matchIntent('And mango remedy?', history).intent).toBe('remedy');
});

test('does not misclassify English queries with diacritic place names like Los Baños as FIL', () => {
  expect(detectMessageLanguage('Can I grow papaya in Los Baños?', 'EN')).toBe('EN');
  expect(detectMessageLanguage('Pwede ba ang papaya sa Los Baños?', 'EN')).toBe('FIL');
});

test('chains elliptical follow-ups across multiple turns and preserves unsupportedCrop', () => {
  const threeTurn = matchIntent('Eh ang saba?', [
    { role: 'user', text: 'Can I grow papaya in Cavite?' },
    { role: 'assistant', text: 'Evaluated Cavite.' },
    { role: 'user', text: 'What about in Batangas?' },
    { role: 'assistant', text: 'Evaluated Batangas.' },
  ]);
  expect(threeTurn.intent).toBe('crop_suitability');
  expect(threeTurn.slots.fruitKey).toBe('banana');
  expect(threeTurn.slots.varietyKey).toBe('saba');
  expect(threeTurn.slots.locationName).toBe('Batangas');

  const unsupportedFollowup = matchIntent('What about in Batangas?', [
    { role: 'user', text: 'Can I grow durian in Cavite?' },
    { role: 'assistant', text: 'Durian is not in the offline suitability catalog.' },
  ]);
  expect(unsupportedFollowup.intent).toBe('crop_suitability');
  expect(unsupportedFollowup.slots.fruitKey).toBeUndefined();
  expect(unsupportedFollowup.slots.unsupportedCrop).toBe('durian');
  expect(unsupportedFollowup.slots.locationName).toBe('Batangas');
});
