// content.js
// Hides anything on Facebook carrying Meta's AI label ("AI content", "AI info", "Made with AI").
// Uses FBCore from core.js (loaded first, see manifest.json).
(function () {
  // Exact label texts (lowercase). Add translations here if your Facebook isn't in English.
  const AI_LABELS = new Set([
    'ai content',
    'ai info',
    'made with ai',
  ]);

  const labels = FBCore.tracker(20);

  // Find label elements by walking text nodes: far cheaper than reading the text of
  // every element on the page. The label must sit in a button or link, so a post whose
  // text merely says "AI info" is not mistaken for the label.
  function findLabels() {
    const out = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: t => (t.data.length <= 20 && AI_LABELS.has(t.data.replace(/\s+/g, ' ').trim().toLowerCase()))
        ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP,
    });
    for (let t; (t = walker.nextNode());) {
      const el = t.parentElement && t.parentElement.closest('[role="button"], [role="link"], a');
      if (el && FBCore.normText(el).length <= 20) out.push(el);
    }
    return out;
  }

  // Not in the main feed (e.g. a card in a side panel): hide the nearest rounded card,
  // as long as it holds no post at all.
  function nearestCard(el) {
    let node = el.parentElement;
    for (let depth = 0; node && node !== document.body && depth < 15; depth++) {
      const role = node.getAttribute('role');
      if (role === 'main' || role === 'dialog' || role === 'banner' || role === 'navigation') return null;
      if (/border-radius/i.test(node.getAttribute('style') || '')) {
        return FBCore.postMenuCount(node) === 0 ? node : null;
      }
      node = node.parentElement;
    }
    return null;
  }

  // Returns true when finished with this label.
  function handle(label) {
    if (label.closest('[role="dialog"]')) return true;       // leave open viewers alone
    const comment = FBCore.commentOf(label);
    if (comment) { FBCore.hide(comment); return true; }      // just that comment
    if (label.closest('[role="main"]')) {
      const r = FBCore.findFeedUnit(label);                   // the whole post
      if (!r.done) return false;
      if (r.node) FBCore.hide(r.node);
      return true;
    }
    const card = nearestCard(label);
    if (card) FBCore.hide(card);
    return true;
  }

  FBCore.watch(() => {
    findLabels().forEach(el => {
      if (labels.isDone(el)) return;
      if (handle(el)) labels.markDone(el); else labels.fail(el);
    });
  });
})();
