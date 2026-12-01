import assert from 'node:assert/strict';
import './model.js';
import './classifier.js';
import {readFileSync} from 'node:fs';

const groups = {
  bio: ['Jak się nazywa autor tego portfolio?', 'Kim jest Patryk?', 'Cześć kim jesteś?', 'Co robi Patryk?'],
  projects: ['Pokaż mi swoje projekty', 'Jakie projekty stworzyłeś?'],
  ghost: ['Jak działa GHOST?', 'Na czym trenowany był GHOST?', 'Ile parametrów ma twój model?'],
  teen: ['Opowiesz mi o TEƎN?', 'Czym jest platforma TE3N?'],
  contact: ['Gdzie można do Patryka napisać?', 'Jak się z tobą skontaktować?'],
  creators: ['Kto napisał scenariusz do Edgerunners?', 'Powiedz mi ciekawostkę o Edgerunners'],
  age: ['Ile Patryk ma lat?', 'Ile lat ma Lucy?'],
  unknown: ['Ile lat Patryk pracował zawodowo w AI?', 'Jakiego koloru oczy ma Patryk?',
    'Czy Patryk ma psa?', 'Jakiego laptopa kupił Patryk?', 'Czy Patryk zna Javę?',
    'Jaka jest data premiery GHOST?', 'Gdzie mieszka darkOes?']
};
const data = JSON.parse(readFileSync(new URL('questions.json', import.meta.url), 'utf8'));
for (const {id, examples, answer} of data) {
  for (const lang of ['en', 'pl']) {
    const questions = [...examples[lang], ...(lang === 'pl' ? groups[id] || [] : [])];
    for (const q of questions) {
      const actual = PortfolioGuide.route(q, lang);
      assert.equal(actual.reply, answer?.[lang] ?? null, q);
    }
  }
}
for (const [q, id, lang] of [
  ['Who is Patryk?', 'bio', 'en'], ['what projects did you build', 'projects', 'en'],
  ['Who trained GHOST?', 'ghost', 'en'], ['How can I reach you?', 'contact', 'en'],
  ['do you know python', 'skills', 'en'], ['hire you?', 'collaboration', 'en'], ['how old are you', 'age', 'en'],
  ['Can I hire you for a project?', 'collaboration', 'en'], ['Do you work with Python?', 'skills', 'en'],
  ['Ile masz lat?', 'age', 'pl'], ['Czy umiesz Pythona?', 'skills', 'pl'], ['Chcę cię zatrudnić', 'collaboration', 'pl'],
  ['Kim jest darkOes?', 'bio', 'pl'], ['Na czym trenowano GHOST?', 'ghost', 'pl'],
  ['Tell me a story about a robot', 'free', 'en'], ['Tell me about Mars', 'free', 'en'],
  ['Co to jest fotosynteza?', 'free', 'pl'], ['Where does Patryk live?', 'unknown', 'en']
]) {
  const actual = PortfolioGuide.route(q, lang === 'pl' ? 'en' : 'pl');
  assert.equal(actual.reply, PortfolioGuideModel.answers[id]?.[lang] ?? null, q);
  assert.equal(actual.lang, lang, q);
}
assert.match(PortfolioGuide.route('Ping LUCY!').reply, /2\.6 s/);
assert.match(PortfolioGuide.route('Ping LUCY!', 'pl').reply, /2,6 s/);
assert.match(PortfolioGuide.route('Odpal Sandevistan').reply, /Zdążyłem/);
assert.match(PortfolioGuide.route('activate Sandevistan').reply, /whole portfolio/);
console.log('Bilingual routing, generated-text fallback and hidden commands passed.');
