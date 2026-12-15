/* One substitution, one prediction. Each entry describes a prompt,
   the original letter, three alternatives and the desired next character.
   The winner and all displayed probabilities come from GHOST at runtime. */
'use strict';
window.GhostChallenge = function ({t, withModel, suffix}) {
  const puzzles = [
    [
      ['The _og', 'd', 'fbl', 'e'],
      ['The _at', 'm', 'hcb', 'e'],
      ['The _un', 's', 'rfb', 'n'],
      ['The _it', 'p', 'kbs', 'c']
    ], [
      ['I _ear', 'f', 'whn', 'd'],
      ['She _ook', 't', 'blh', 'e'],
      ['I _as', 'w', 'hgp', 's'],
      ['The _ing', 'k', 'slr', 'l']
    ], [
      ['I saw a _oo', 'b', 'dmw', 'n'],
      ['I saw a _ig', 'b', 'pdf', 'h'],
      ['I saw a _an', 'm', 'fcp', 'c'],
      ['I saw a _at', 'c', 'hrb', 'h']
    ], [
      ['The c_t', 'a', 'oui', 'y'],
      ['The M_n', 'a', 'ieo', 'd'],
      ['The b_t', 'i', 'oae', 'h'],
      ['The R_b', 'o', 'eai', 'e']
    ], [
      ['In the _ight', 'n', 'slf', 'i'],
      ['In the _ar', 'f', 'wmp', 'k'],
      ['It was _ar', 'f', 'cdw', 'k'],
      ['In the _ir', 'a', 'fdg', 'l']
    ]
  ];
  const $ = id => document.getElementById(id);
  const el = (tag, text, cls) => {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  };
  const n = puzzles.length;
  const bestKey = 'ghost-best-5-v1';
  const display = ch => ch === ' ' ? '␣' : ch === '\n' ? '↵' : ch;
  const percent = p => (p < .0005 ? '<0.1' : (100 * p).toFixed(1)).replace('.', t('.', ',')) + '%';
  const leader = p => p.indexOf(Math.max(...p));
  const score = () => results.filter(r => r.hit).length;
  let deck, results, current, best = 0;
  try {
    const value = Number(localStorage.getItem(bestKey));
    if (Number.isInteger(value) && value >= 0 && value <= n) best = value;
  } catch {}

  function newGame() {
    // Replays get a different puzzle in every slot. The opening example
    // stays the same on first load, so a shared link shows the same puzzle.
    deck = puzzles.map((group, i) => {
      if (!deck && !i) return group[0];
      const available = group.filter(q => q !== deck?.[i]);
      return available[Math.floor(Math.random() * available.length)];
    });
    results = [];
    startRound();
  }

  function startRound() {
    const index = results.length;
    const [mask, oldLetter, letters, target] = deck[index];
    const options = [...letters];
    for (let i = options.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [options[i], options[j]] = [options[j], options[i]];
    }
    const [prefix, tail] = mask.split('_');
    const [base, ...moves] = withModel(model => {
      return [oldLetter, ...options].map(letter => {
        const text = prefix + letter + tail;
        model.reset();
        const p = model.probs(model.feed(text), 1, model.vocab.length);
        return {letter, text, prob: p[model.stoi.get(target)], top: model.vocab[leader(p)]};
      });
    });
    const winners = moves.filter(move => move.top === target);
    if (winners.length !== 1 || base.top === target) {
      // The bundled puzzles are verified against the bundled weights.
      // Avoid silently scoring an ambiguous task after a model update.
      current = null;
      $('gamePlay').hidden = $('gameEnd').hidden = true;
      $('gameLoad').hidden = false;
      $('gameLoad').textContent = t('This puzzle needs updating for these weights.', 'Zagadka wymaga dostosowania do tych wag.');
      return;
    }
    current = {index, prefix, tail, target, base, moves, winner: winners[0], sample: '', expanded: false};
    renderRound();
  }

  function choose(move) {
    if (!current || current.pick) return;
    current.pick = move;
    current.hit = move === current.winner;
    results.push(current);
    renderRound();
    $('gameNext').focus();
  }

  function word(round, move) {
    const node = el('span', null, 'game-word');
    node.lang = 'en';
    node.append(round.prefix, el('mark', move.letter), round.tail);
    return node;
  }

  function drawBars(r) {
    const bars = $('gameBars');
    bars.replaceChildren();
    $('gameChartTitle').textContent = t('Chance of ', 'Szansa na ') + '“' + r.target + '”';
    for (const move of [r.base, ...r.moves]) {
      const base = move === r.base;
      const visible = base || r.pick;
      const chosen = r.pick === move;
      const win = visible && r.winner === move;
      const line = el('div', null, 'game-bar' + (win ? ' win' : chosen ? ' miss' : ''));
      const label = el('div', null, 'game-bar-label');
      const probability = el('b', visible ? percent(move.prob) : '?');
      label.append(word(r, move), probability);
      const track = el('div', null, 'game-meter');
      track.setAttribute('aria-hidden', 'true');
      const fill = el('i');
      fill.style.width = (visible ? move.prob * 100 : 0) + '%';
      track.append(fill);
      const info = el('span', '', 'game-details');
      if (visible) {
        const marks = [];
        if (base) marks.push('Start');
        if (chosen) marks.push(t('Your move', 'Twój ruch'));
        if (win) marks.push(t('✓ Winner', '✓ Wygrywa'));
        marks.push(t('Leader ', 'Lider ') + display(move.top));
        info.textContent = marks.join(' · ');
      } else {
        info.textContent = t('Replace with ', 'Zamień na ') + move.letter;
      }
      line.append(label, track, info);
      bars.append(line);
    }
    $('gameHint').textContent = r.pick
      ? t('The bars show the target’s probability. The leader is the most probable character. ␣ means space.',
          'Słupki pokazują szansę na cel. Lider to najbardziej prawdopodobny znak. ␣ oznacza spację.')
      : t('Pick a letter to reveal the other three measurements. ␣ means space.',
          'Wybierz literę, by odsłonić trzy pozostałe pomiary. ␣ oznacza spację.');
  }

  function renderRound() {
    const r = current;
    $('gameLoad').hidden = $('gameEnd').hidden = true;
    $('gamePlay').hidden = false;
    $('gameRound').textContent = t('Round ', 'Runda ') + (r.index + 1) + ' / ' + n;
    $('gameScore').textContent = t('Score ', 'Wynik ') + score() + ' / ' + n;
    $('gameTrack').replaceChildren();
    for (let i = 0; i < n; i++) {
      const step = results[i];
      const status = step ? step.hit ? 'hit' : 'miss' : i === r.index ? 'now' : '';
      $('gameTrack').append(el('i', step ? step.hit ? '✓' : '×' : i + 1, status));
    }
    $('gameAsk').textContent = t('In “' + r.base.text + '”, replace “' + r.base.letter + '” to make “' + r.target + '” lead.',
      'W „' + r.base.text + '” zamień „' + r.base.letter + '”, żeby wygrało „' + r.target + '”.');
    $('gamePhrase').replaceChildren(word(r, r.pick ? r.winner : r.base));
    $('gameGoal').textContent = r.target;
    const buttons = $('gameOptions');
    buttons.replaceChildren();
    r.moves.forEach((move, index) => {
      const button = el('button');
      button.type = 'button';
      button.setAttribute('aria-label', (index + 1) + ' · ' + move.letter + ' · ' + move.text);
      button.append(el('kbd', index + 1), el('strong', move.letter));
      if (r.pick) {
        button.disabled = true;
        if (move === r.winner) button.className = 'hit';
        else if (move === r.pick) button.className = 'miss';
      } else {
        const preview = option => {
          if (current === r && !r.pick) $('gamePhrase').replaceChildren(word(r, option));
        };
        button.onfocus = button.onpointerenter = () => preview(move);
        button.onblur = button.onpointerleave = () => preview(r.base);
      }
      button.onclick = () => { if (r === current) choose(move); };
      buttons.append(button);
    });
    drawBars(r);
    const verdict = $('gameVerdict');
    verdict.replaceChildren();
    $('gameNext').hidden = $('gameExtra').hidden = !r.pick;
    if (!r.pick) {
      verdict.append(el('p', t('Choose a letter or press 1, 2 or 3.', 'Wybierz literę albo naciśnij 1, 2 lub 3.'), 'hint'));
      return;
    }
    const win = r.winner;
    const heading = r.hit ? t('✓ Correct! +1', '✓ Trafienie! +1')
      : t('“' + win.letter + '” wins this round.', 'Tym razem wygrywa „' + win.letter + '”.');
    verdict.append(el('strong', heading, r.hit ? 'hit' : 'miss'));
    const message = el('p');
    message.append(t('Chance of ', 'Szansa na '), el('b', r.target), ' · ', percent(r.base.prob), ' → ', el('b', percent(win.prob)));
    verdict.append(message);
    if (!r.hit) verdict.append(el('p', t('Your move ', 'Twój ruch ') + '“' + r.pick.letter + '” · ' +
      percent(r.pick.prob) + ' · ' + t('leader ', 'lider ') + display(r.pick.top), 'hint'));
    $('gameNext').textContent = r.index === n - 1 ? t('See results →', 'Zobacz wynik →') : t('Next round →', 'Następna runda →');
    const params = new URLSearchParams({prompt: win.text, temperature: 1, k: 75, seed: 12345, temperatureB: .8, kB: 30});
    $('gameLab').href = '../engineering/' + suffix() + '#' + params.toString();
    renderSample();
  }

  function renderSample() {
    const r = current;
    $('gameContinue').setAttribute('aria-expanded', String(r.expanded));
    $('gameSample').hidden = !r.expanded;
    if (!r.expanded) return;
    if (!r.sample) {
      r.sample = withModel(model => {
        model.reset();
        let logits = model.feed(r.winner.text), text = '';
        for (let i = 0; i < 24; i++) {
          const id = leader(logits);
          text += model.vocab[id];
          if (i < 23) logits = model.step(id);
        }
        return text;
      });
    }
    $('gameText').replaceChildren(word(r, r.winner), el('b', r.sample[0]), r.sample.slice(1));
  }

  function summary() {
    const total = score();
    if (total > best) {
      best = total;
      try { localStorage.setItem(bestKey, String(best)); } catch {}
    }
    $('gamePlay').hidden = $('gameLoad').hidden = true;
    $('gameEnd').hidden = false;
    $('gameResult').textContent = (total === n ? t('Perfect!', 'Komplet punktów!') : t('Your score', 'Twój wynik')) + ' · ' + total + ' / ' + n;
    $('gameRecord').textContent = t('Best on this device ', 'Rekord na tym urządzeniu ') + best + ' / ' + n;
    $('gameReview').replaceChildren();
    for (const r of results) {
      const row = el('li');
      const status = el('span', r.hit ? '✓' : '×', r.hit ? 'hit' : 'miss');
      status.setAttribute('aria-label', r.hit ? t('Correct', 'Trafienie') : t('Missed', 'Pudło'));
      const edit = el('span');
      edit.append(word(r, r.base), ' → ', word(r, r.winner), ' + ', el('b', r.target));
      const change = el('span', percent(r.base.prob) + ' → ' + percent(r.winner.prob));
      row.append(status, edit, change);
      $('gameReview').append(row);
    }
  }

  $('gameContinue').onclick = () => {
    if (!current?.pick) return;
    current.expanded = !current.expanded;
    renderSample();
  };
  $('gameNext').onclick = () => {
    if (!current?.pick) return;
    if (results.length === n) {
      current = null;
      summary();
      $('gameResult').focus();
    } else {
      startRound();
      $('gameAsk').focus();
    }
  };
  $('gameAgain').onclick = () => {
    newGame();
    $('gameAsk').focus();
  };
  document.addEventListener('keydown', event => {
    if ($('gamePanel').hidden || !current || current.pick || event.defaultPrevented ||
        event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
    if (/^[123]$/.test(event.key)) {
      event.preventDefault();
      choose(current.moves[Number(event.key) - 1]);
    }
  });
  return {
    render() {
      if (!deck) newGame();
      else if (current) renderRound();
      else if (results.length === n) summary();
    }
  };
};
