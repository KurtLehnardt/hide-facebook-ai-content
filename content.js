// content.js
// Hides anything on Facebook carrying Meta's AI label ("AI content", "AI info", "Made with AI").
(function () {
  // Exact label texts (lowercase). Add translations here if your Facebook isn't in English.
  const AI_LABELS = new Set([
    'ai content',
    'ai info',
    'made with ai',
  ]);

  // Every post has a "..." menu: "Actions for this post by <name>" on normal posts,
  // "Open menu for <advertiser> sponsored content" on ads. Used to find a post's edges.
  // Add translations here if your Facebook isn't in English.
  const POST_MENU_SELECTOR = [
    '[aria-haspopup="menu"][aria-label^="Actions for this post"]',
    '[aria-haspopup="menu"][aria-label^="Open menu for"][aria-label$="sponsored content"]',
  ].join(',');

  function menuCount(node) {
    return node.querySelectorAll(POST_MENU_SELECTOR).length;
  }

  // Containers we must never hide.
  function isBoundary(node) {
    if (!node || node === document.body || node === document.documentElement) return true;
    const role = node.getAttribute && node.getAttribute('role');
    return role === 'feed' || role === 'main' || role === 'complementary' || role === 'navigation';
  }

  // What to hide for a given label:
  //  - label in a comment  -> just that comment
  //  - label in a feed post -> the whole post
  //  - elsewhere (Reels/carousel cards, profile/group pages) -> nearest card
  function findTarget(label) {
    const article = label.closest('[role="article"]');
    const parentArticle = article && article.parentElement && article.parentElement.closest('[role="article"]');
    if (parentArticle) return article; // a comment

    // Feed post: climb until the next block up holds two or more post menus
    // (the list of posts); the block below it is exactly one post.
    let node = label;
    for (let depth = 0; node && node.parentElement && depth < 60; depth++) {
      const parent = node.parentElement;
      if (isBoundary(parent)) break;
      if (menuCount(parent) >= 2) return menuCount(node) <= 1 ? node : null;
      node = parent;
    }

    // Not in the post list (Reels/carousel cards etc.): nearest card with an inline
    // border-radius, as long as it doesn't hold more than one post.
    node = label.parentElement;
    for (let depth = 0; node && !isBoundary(node) && depth < 25; depth++) {
      if (/border-radius/i.test(node.getAttribute('style') || '')) {
        return menuCount(node) <= 1 ? node : null;
      }
      node = node.parentElement;
    }
    return null;
  }

  function hideAiContent() {
    // The label is a role="button" (or occasionally a link/span) whose whole text is the label.
    document.querySelectorAll('[role="button"], [role="link"], a, span').forEach(el => {
      if (el.dataset.aiChecked) return;
      // Cheap filter: labels are short and have no element children with other text
      const text = (el.textContent || '').trim().toLowerCase();
      if (text.length > 20 || !AI_LABELS.has(text)) return;
      const target = findTarget(el);
      if (!target) return; // post not fully rendered yet: try again on the next pass
      el.dataset.aiChecked = '1';
      target.style.setProperty('display', 'none', 'important');
    });
  }

  // Debounce: Facebook mutates the DOM constantly
  let timer = null;
  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(hideAiContent, 150);
  }

  hideAiContent();
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
})();
