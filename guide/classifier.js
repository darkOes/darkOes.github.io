// The trainer and both browser entry points share exactly the same tokenizer.
globalThis.PortfolioGuide = (() => {
  const functionWords = new Set('a ale bo co cos czy czym do dla i jak jaki jakie jest kto ma mi na o od po sie to w z za the who what is are was you your did how my me it can does about tell have has'.split(' '));
  function normalize(text) {
    return text.toLowerCase().replaceAll('ł', 'l').replace(/te(?:ǝ|3|e)n/g, 'teen')
      .normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, ' ').trim();
  }

  function tokens(text) {
    const words = normalize(text).split(' ').filter(Boolean).map(word => word.slice(0, 6));
    const features = new Set(words);
    for (let i = 1; i < words.length; i++) features.add(words[i - 1] + '_' + words[i]);
    return [...features];
  }

  function secret(text, lang = 'en') {
    switch (normalize(text)) {
      case 'ping lucy': return lang === 'pl' ? 'Odpowiedź z Księżyca. Opóźnienie: 2,6 s. 🌙' : 'Reply from the Moon. Round trip: 2.6 s. 🌙';
      case 'activate sandevistan': return 'Done. I read the whole portfolio while you were still on the first project.';
      case 'sandevistan': return secret(lang === 'pl' ? 'odpal sandevistan' : 'activate sandevistan', lang);
      case 'odpal sandevistan': return 'Gotowe. Zdążyłem już przeczytać całe portfolio. Ty nadal jesteś przy pierwszym projekcie.';
      default: return null;
    }
  }

  function classify(text, model) {
    const features = tokens(text);
    const words = features.filter(f => !f.includes('_'));
    const known = words.filter(f => Object.hasOwn(model.weights, f));
    if (!known.length || known.length / words.length < 0.6) return null;
    if (known.length < words.length && known.every(f => functionWords.has(f))) return null;
    const scores = model.labels.map(() => 0);
    for (const f of features) {
      if (!Object.hasOwn(model.weights, f)) continue;
      model.weights[f].forEach((w, i) => { scores[i] += w / 1000; });
    }
    const ranked = scores.map((score, i) => ({score, id: model.labels[i]})).sort((a, b) => b.score - a.score);
    if (ranked[0].score < 1.15 || ranked[0].score - ranked[1].score < 0.9) return null;
    return ranked[0].id;
  }

  function route(text, previousLang = 'en') {
    const model = globalThis.PortfolioGuideModel;
    let balance = 0;
    for (const token of tokens(text)) {
      if (model.language[token] === 'en') balance++;
      if (model.language[token] === 'pl') balance--;
    }
    const lang = balance === 0 ? previousLang : balance > 0 ? 'en' : 'pl';
    const egg = secret(text, lang);
    if (egg) return {lang, reply: egg};
    let id = classify(text, model);
    if (!id && /\b(darkoes|patryk\w*|portfolio)\b/.test(normalize(text))) id = 'unknown';
    return {lang, reply: model.answers[id]?.[lang] ?? null};
  }
  return {tokens, classify, route, secret};
})();
