/**
 * Cookie notice: Accept / Decline.
 *
 * Stores the choice in the `eu-cookie` cookie, a ' | ' separated list that may also hold other values:
 *   eu-cookieinfo           accepted (the value sites already read as consent)
 *   eu-cookieinfo-declined  declined
 * Both buttons keep the class `eu-cookieinfo-close`, so listeners that watch clicks on it still work; they run
 * after this handler has written the cookie. Sites can also use window.euCookieConsent() or listen for the
 * `eucookieconsent` event on window.
 */
(function () {
    'use strict';

    var KEY = 'eu-cookie';
    var SEPARATOR = ' | ';
    var ACCEPTED = 'eu-cookieinfo';
    var DECLINED = 'eu-cookieinfo-declined';
    var DAYS = 365;

    function read() {
        var pairs = document.cookie ? document.cookie.split('; ') : [];
        for (var i = 0; i < pairs.length; i++) {
            var at = pairs[i].indexOf('=');
            if (at > 0 && pairs[i].slice(0, at) === KEY) {
                try {
                    var raw = decodeURIComponent(pairs[i].slice(at + 1));
                    return raw ? raw.split(SEPARATOR) : [];
                } catch (e) {
                    return []; // malformed cookie: treat as no choice
                }
            }
        }
        return [];
    }

    function write(list) {
        var expires = new Date(Date.now() + DAYS * 864e5).toUTCString();
        var secure = location.protocol === 'https:' ? '; Secure' : '';
        document.cookie = KEY + '=' + encodeURIComponent(list.join(SEPARATOR)) +
            '; expires=' + expires + '; path=/; SameSite=Lax' + secure;
    }

    /** For sites: 'accepted', 'declined' or null (no choice yet). Accepted wins if both are somehow present. */
    window.euCookieConsent = function () {
        var list = read();
        if (list.indexOf(ACCEPTED) !== -1) return 'accepted';
        if (list.indexOf(DECLINED) !== -1) return 'declined';
        return null;
    };

    function init() {
        var notice = document.getElementById('eu-cookieinfo');
        if (!notice) return;

        // Show the notice until the visitor has chosen
        if (window.euCookieConsent() === null) notice.hidden = false;

        notice.addEventListener('click', function (event) {
            var button = event.target.closest ? event.target.closest('.eu-cookieinfo-close') : null;
            if (!button || !notice.contains(button)) return;

            var accepted = button.getAttribute('data-consent') !== 'decline';
            var list = read().filter(function (item) { return item !== ACCEPTED && item !== DECLINED; });
            list.push(accepted ? ACCEPTED : DECLINED);
            write(list);
            notice.hidden = true;

            try {
                window.dispatchEvent(new CustomEvent('eucookieconsent', { detail: { accepted: accepted } }));
            } catch (e) { /* very old browsers: sites still see the cookie */ }
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
