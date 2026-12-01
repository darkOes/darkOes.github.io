// Rebuild the static intent classifier with: node guide/train.mjs
import {readFileSync, writeFileSync} from 'node:fs';
import './classifier.js';

const data = JSON.parse(readFileSync(new URL('questions.json', import.meta.url), 'utf8'));
const labels = data.map(topic => topic.id);
const vocabulary = {pl: new Set(), en: new Set()};
const samples = data.flatMap(({examples}, target) => Object.entries(examples).flatMap(([lang, questions]) =>
  questions.map(question => {
    const features = PortfolioGuide.tokens(question);
    features.forEach(f => vocabulary[lang].add(f));
    return {features, target};
  })));
const weights = Object.create(null);
for (const {features} of samples) {
  for (const feature of features) weights[feature] ??= new Float64Array(labels.length);
}

// Multinomial logistic regression, deterministic online gradient descent.
for (let epoch = 0; epoch < 150; epoch++) {
  const rate = 0.15 / Math.sqrt(1 + epoch / 10);
  for (const {features, target} of samples) {
    const scores = labels.map((_, i) => features.reduce((sum, f) => sum + weights[f][i], 0));
    const peak = Math.max(...scores);
    const exps = scores.map(score => Math.exp(score - peak));
    const total = exps.reduce((a, b) => a + b, 0);
    for (const f of features) {
      weights[f].forEach((w, i) => {
        weights[f][i] += rate * (Number(i === target) - exps[i] / total - 0.001 * w);
      });
    }
  }
}
const model = {
  labels,
  answers: Object.fromEntries(data.filter(topic => topic.answer).map(({id, answer}) => [id, answer])),
  language: Object.fromEntries([...vocabulary.pl, ...vocabulary.en]
    .filter(f => !f.includes('_') && vocabulary.pl.has(f) !== vocabulary.en.has(f))
    .map(f => [f, vocabulary.pl.has(f) ? 'pl' : 'en'])),
  weights: Object.fromEntries(Object.entries(weights).map(([f, w]) => [f, Array.from(w, v => Math.round(v * 1000))]))
};
writeFileSync(new URL('model.js', import.meta.url), 'globalThis.PortfolioGuideModel = ' + JSON.stringify(model) + ';\n');
console.log(`Trained on ${samples.length} questions across ${labels.length} classes.`);
