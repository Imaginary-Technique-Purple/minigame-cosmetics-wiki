(function (global) {
  const normalize = value => String(value || '').normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const stem = word => word.length > 3 && word.endsWith('s') ? word.slice(0, -1) : word;
  const words = value => normalize(value).split(/\s+/).filter(Boolean).map(stem);
  const contains = (list, query) => list.some(word => word.startsWith(query));

  function score(item, queryWords, queryPhrase) {
    const title = normalize(item.title);
    const titleWords = words(item.title);
    const routeWords = words(item.route.replaceAll('/', ' '));
    const sectionWords = words(item.section);
    const bodyWords = words(item.text);
    const all = [...titleWords, ...routeWords, ...sectionWords, ...bodyWords];
    if (!queryWords.every(word => contains(all, word))) return 0;

    let points = 0;
    if (title === queryPhrase) points += 280;
    if (titleWords.join(' ') === queryWords.join(' ')) points += 240;
    if (title.startsWith(queryPhrase)) points += 100;
    if (queryWords.every(word => contains(titleWords, word))) points += 95;
    if (item.route.startsWith('cosmetics/') && queryWords.some(word => contains(titleWords, word))) points += 25;
    points += queryWords.filter(word => contains(titleWords, word)).length * 35;
    points += queryWords.filter(word => contains(routeWords, word)).length * 18;
    points += queryWords.filter(word => contains(sectionWords, word)).length * 8;
    if (normalize(item.text).includes(queryPhrase)) {
      const phraseCount = normalize(item.text).split(queryPhrase).length - 1;
      points += 18 + Math.min(phraseCount, 5) * 6;
    }
    points += queryWords.filter(word => contains(bodyWords, word)).length * 5;
    return points;
  }

  function excerpt(item, queryWords) {
    const content = item.text.split(/\s+/).filter(Boolean);
    const first = content.findIndex(word => queryWords.some(query => contains(words(word), query)));
    const start = first < 0 ? 0 : Math.max(0, first - 8);
    const excerptWords = content.slice(start, start + 29);
    return `${start ? '…' : ''}${excerptWords.join(' ')}${start + excerptWords.length < content.length ? '…' : ''}`;
  }

  function highlightParts(value, query) {
    const text = String(value || '');
    const queryWords = words(query);
    if (!queryWords.length) return [{ text, match: false }];
    const parts = [];
    let last = 0;
    for (const word of text.matchAll(/[\p{L}\p{N}\p{M}]+/gu)) {
      if (word.index > last) parts.push({ text: text.slice(last, word.index), match: false });
      parts.push({
        text: word[0],
        match: queryWords.some(queryWord => contains(words(word[0]), queryWord))
      });
      last = word.index + word[0].length;
    }
    if (last < text.length) parts.push({ text: text.slice(last), match: false });
    return parts;
  }

  function search(index, query, limit = 8) {
    const queryPhrase = normalize(query);
    const queryWords = words(query);
    if (queryPhrase.length < 2 || !queryWords.length) return [];
    return index.map(item => ({ item, score: score(item, queryWords, queryPhrase) }))
      .filter(result => result.score > 0)
      .sort((a, b) => b.score - a.score || a.item.title.length - b.item.title.length || a.item.title.localeCompare(b.item.title))
      .slice(0, limit)
      .map(({ item }) => ({ ...item, excerpt: excerpt(item, queryWords) }));
  }

  const api = { search, normalize, highlightParts };
  global.WikiSearch = api;
  if (typeof module !== 'undefined') module.exports = api;
})(globalThis);
