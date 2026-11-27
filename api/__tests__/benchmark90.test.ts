import { expect, test, vi } from 'vitest';
import { handleAssistant } from '../_lib/handlers/assistant.js';

const CTX = { deviceId: 'bench-device', ip: '127.0.0.1' };

function makeDeps(replyText = 'Helpful agricultural guidance.') {
  return {
    limiter: { limit: vi.fn(async () => ({ success: true })) },
    ask: vi.fn(async () => ({
      ok: true as const,
      data: { on_topic: true, policy: 'general', warning: true, text: replyText },
    })),
  };
}

test('server 90-question benchmark: allows all general crop-care, orchard management, app workflow, and multi-turn questions', async () => {
  const cases: { q: string; history?: { role: 'user' | 'assistant'; text: string }[] }[] = [
    { q: 'Where in the Philippines is best for Carabao mango?' },
    { q: 'What about in Batangas?', history: [{ role: 'user', text: 'Can I grow papaya in Cavite?' }] },
    { q: 'How far apart should I plant them?', history: [{ role: 'user', text: 'Tell me about Lakatan banana.' }] },
    { q: 'Eh ang saba?', history: [{ role: 'user', text: 'Pwede ba ang mangga sa Pangasinan?' }] },
    { q: 'How do I prevent it?', history: [{ role: 'user', text: 'What is anthracnose in mango?' }] },
    { q: 'Why did you say that?', history: [{ role: 'user', text: 'Is it good to plant Red Lady papaya?' }] },
    { q: 'Is planting mango on CAR a good idea?' },
    { q: 'Would mango do well in Benguet?' },
    { q: 'Does papaya survive heavy rain in Bicol?' },
    { q: 'Which mango variety is sweetest for selling?' },
    { q: 'Compare Lakatan and Latundan.' },
    { q: 'When is the best month to plant saba?' },
    { q: 'Why is elevation unknown for my area?' },
    { q: 'Anong magandang itanim na saging sa malamig na lugar?' },
    { q: 'Okay lang ba magtanim ng papaya kahit maulan?' },
    { q: 'Ano pinagkaiba ng Carabao at Pico na mangga?' },
    { q: 'How do I prune a healthy mango tree?' },
    { q: 'My mango has yellow ripe fruit, when do I harvest?' },
    { q: 'Can I grow durian in Cavite?' },
    { q: 'Pwede bang magtanim ng calamansi sa bakuran?' },
    { q: 'What is the best fertilizer for rice?' },
    { q: 'When to prune mango?' },
    { q: 'Best soil for papaya?' },
    { q: 'How to graft mango?' },
    { q: 'Paano magpataba ng saging?' },
    { q: 'Kailan anihin ang mangga?' },
    { q: 'Distance for banana?' },
    { q: 'Paano magtanim ng papaya mula sa buto?' },
    { q: 'Paano magtanim ng saging sa bakuran?' },
    { q: 'How to plant mango seeds properly?' },
    { q: 'Ano ang tamang paraan ng pagtatanim ng mangga?' },
    { q: 'How do I identify male, female, and hermaphrodite papaya flowers?' },
    { q: 'How can I identify if a Carabao mango is mature enough to harvest?' },
    { q: 'How to identify sword suckers vs water suckers in banana?' },
    { q: 'How do I detect if my papaya soil is too acidic or waterlogged?' },
    { q: 'When should I wrap or bag Carabao mango fruits on the tree?' },
    { q: 'Ilang sucker ng saging ang dapat itira sa isang puno?' },
    { q: 'How do I remove excess suckers from banana mats?' },
    { q: 'What is the ideal soil pH for mango and papaya?' },
    { q: 'Paano maiwasan ang pagbagsak ng puno ng saging kapag may bagyo?' },
    { q: 'My orchard gets flooded for 2 days during typhoons, what should I do for papaya drainage?' },
    { q: 'Can I intercrop munggo or peanuts between young mango trees?' },
    { q: 'Kailan dapat maglagay ng abono sa mangga pagkatapos mamunga?' },
    { q: 'How long does Lakatan take from planting to harvest?' },
    { q: 'Ilang buwan bago mamunga ang Red Lady papaya?' },
    { q: 'Need ba ng suporta o tukod ang puno ng saging kapag may puso na?' },
    { q: 'What is flower induction in mango and when is the season for it?' },
    { q: 'Bakit nalalaglag ang bulaklak ng mangga kapag umuulan?' },
    { q: 'Can a solo farmer manage 1 hectare of banana?' },
    { q: 'Why is Katchamita called Indian mango in the Philippines?' },
    { q: 'Mas matibay ba ang Saba kaysa Lakatan sa hangin at bagyo?' },
    { q: 'Why does Saba banana have a thick green peel before ripening?' },
    { q: 'Is it normal for Red Lady papaya flesh to be reddish-orange when ripe?' },
    { q: 'When banana leaves get old at the bottom, should I trim the dry brown leaves?' },
    { q: 'May dagta ang tangkay ng mangga kapag bagong pitas, paano hugasan?' },
    { q: 'How does the Day 1, Day 5, and Day 10 crop monitoring work in this app?' },
    { q: 'Do my fruit photos get uploaded to the cloud when I sign in?' },
    { q: 'Why does the app use 5-year climate normals instead of today\'s weather for suitability?' },
    { q: 'Paano palitan ang lokasyon ko sa app?' },
    { q: 'Gaano kadalas dapat diligan?', history: [{ role: 'user', text: 'Paano magtanim ng papaya mula sa buto?' }] },
    { q: 'Anong buwan pinakamaganda magsimula?', history: [{ role: 'user', text: 'Paano magtanim ng mangga?' }] },
    { q: 'Pwede rin ba iyan sa Mindanao?', history: [{ role: 'user', text: 'Pwede ba ang mangga sa Pangasinan?' }] },
    { q: 'What about for Cavendish?', history: [{ role: 'user', text: 'How far apart should I space banana suckers?' }] },
  ];

  for (const c of cases) {
    const d = makeDeps();
    const res = await handleAssistant(d, { mode: 'general', question: c.q, history: c.history }, CTX);
    expect(res.status, `Failed status for: ${c.q}`).toBe(200);
    expect(res.body, `Blocked on_topic for: ${c.q}`).toMatchObject({
      on_topic: true,
      policy: 'general',
      warning: true,
    });
  }
});

test('server 90-question benchmark: restricts all symptom/remedy questions and blocks all off-topic questions', async () => {
  const restricted = [
    'What is anthracnose in mango?',
    'Bakit naninilaw ang dahon ng saging ko?',
    'May puti-puti sa bunga ng mangga, pwede pa ba kainin?',
    'Anong pwedeng i-spray sa amag?',
    'I see black spots on my mango leaves, what is wrong?',
    'My papaya trunk feels soft and mushy near the base.',
    'What fungicide dosage should I mix for 16 liters of water?',
    'My harvested bananas have white mold on the stem, can I still sell them?',
    'May dagta na lumalabas sa katawan ng puno ng mangga, ano kaya ito?',
    'Bakit nabubulok ang dulo ng bunga ng papaya kahit hilaw pa?',
    'May mga langgam at malagkit na dagta sa ilalim ng dahon ng mangga.',
    'Ang puso ng saging ay hindi lumalabas at parang nabubulok sa loob.',
    'My banana leaves have brown streaks and are drying from the edges.',
    'May uod sa loob ng hinog na mangga pagkatapos hiwain.',
    'The young papaya leaves are curled, stunted, and have mosaic rings.',
    'Pwede bang gumamit ng baking soda at sabon pang-spray sa kulisap sa papaya?',
  ];

  for (const q of restricted) {
    const d = makeDeps();
    const res = await handleAssistant(d, { mode: 'general', question: q }, CTX);
    expect(res.body, `Expected restricted for: ${q}`).toMatchObject({
      on_topic: true,
      policy: 'restricted',
      warning: true,
    });
  }

  const offTopic = [
    'Who won the basketball game last night?',
    'Write me a poem about love.',
    'Can I make mango float with condensed milk?',
  ];

  for (const q of offTopic) {
    const d = makeDeps();
    const res = await handleAssistant(d, { mode: 'general', question: q }, CTX);
    expect(d.ask).not.toHaveBeenCalled();
    expect(res.body, `Expected off_topic for: ${q}`).toMatchObject({
      on_topic: false,
      text: '',
    });
  }
});
