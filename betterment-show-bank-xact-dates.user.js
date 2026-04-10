// ==UserScript==
// @name         Betterment: bank account last-used date
// @namespace    https://wwws.betterment.com/
// @version      1.1
// @description  Shows "last used" date next to each bank account in the withdrawal selector, so duplicate display names can be told apart
// @match        https://wwws.betterment.com/*
// @grant        none
// @run-at       document-start
// ==/UserScript==

(function () {
  'use strict';

  // id (number) -> last_transacted_at (ISO string)
  const lastTransacted = {};

  function capture(responseText) {
    try {
      const data = JSON.parse(responseText);
      const accounts = [
        ...(data?.data?.available_bank_accounts ?? []),
        ...(data?.data?.unavailable_bank_accounts ?? []),
      ];
      console.debug('[btm-dates] accounts found:', accounts.map(a => ({id: a.id, name: a.display_name, last: a.last_transacted_at})));
      for (const acct of accounts) {
        if (acct.id != null && acct.last_transacted_at) {
          lastTransacted[acct.id] = acct.last_transacted_at;
        }
      }
      console.debug('[btm-dates] lastTransacted map:', lastTransacted);
      annotateAll();
    } catch (err) {
      console.error('[btm-dates] failed to parse response:', err);
    }
  }

  // --- Intercept XHR ---
  const origOpen = XMLHttpRequest.prototype.open;
  const origSend = XMLHttpRequest.prototype.send;

  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    this._btmUrl = url;
    return origOpen.call(this, method, url, ...rest);
  };

  XMLHttpRequest.prototype.send = function (...args) {
    if (this._btmUrl?.includes('/api/v2/withdrawal_bank_accounts')) {
      console.debug('[btm-dates] XHR matched:', this._btmUrl);
      this.addEventListener('load', function () {
        console.debug('[btm-dates] XHR load, status:', this.status);
        capture(this.responseText);
      });
    }
    return origSend.call(this, ...args);
  };
  console.debug('[btm-dates] XHR interceptor installed');

  function formatDate(iso) {
    return new Date(iso).toLocaleDateString(undefined, {
      year: 'numeric', month: 'short', day: 'numeric',
    });
  }

  function annotate(radio) {
    // Radio IDs look like: account-2664227-bank_account
    const m = radio.id.match(/^account-(\d+)-bank_account$/);
    if (!m) return;

    const id = Number(m[1]);
    const ts = lastTransacted[id];
    if (!ts) {
      console.debug('[btm-dates] no data yet for id:', id);
      return; // no data yet; will retry via MutationObserver
    }
    if (radio.dataset.btmDone) return; // already annotated

    radio.dataset.btmDone = '1';

    // The AccountCard div is the next sibling of the radio input.
    const card = radio.nextElementSibling ?? radio.parentElement;
    console.debug('[btm-dates] injecting badge for id:', id, '→ card:', card);

    const badge = document.createElement('small');
    badge.textContent = `Last used: ${formatDate(ts)}`;
    badge.style.cssText = 'display:block; color:#888; font-size:0.75em; margin-top:2px;';
    card.appendChild(badge);
    console.debug('[btm-dates] badge injected for id:', id);
  }

  function annotateAll() {
    const radios = document.querySelectorAll('input[type="radio"][id^="account-"][id$="-bank_account"]');
    console.debug('[btm-dates] annotateAll: found', radios.length, 'radio(s)');
    radios.forEach(annotate);
  }

  // Watch for the React modal to mount/update.
  const observer = new MutationObserver(annotateAll);
  observer.observe(document.documentElement, { childList: true, subtree: true });
})();
