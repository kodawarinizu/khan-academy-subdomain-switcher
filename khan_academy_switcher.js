// ==UserScript==
// @name         Khan Academy — Auto Language Switcher
// @namespace    http://tampermonkey.net/
// @version      3.0
// @description  /v/ en la URL → inglés (en.). Cualquier otra ruta (/a/ /e/ /t/) → español (es.). Intercepta clicks y navegación SPA.
// @author       tomy
// @match        https://es.khanacademy.org/*
// @match        https://en.khanacademy.org/*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    function pathHasVideo(path) {
        return /\/v\/[^/]+/.test(path);
    }

    // Dado un path, devuelve la URL correcta (mismo path, hostname correcto)
    function correctUrl(path) {
        const shouldBeEnglish = pathHasVideo(path);
        const targetHost = shouldBeEnglish ? 'en.khanacademy.org' : 'es.khanacademy.org';

        if (location.hostname !== targetHost) {
            return `https://${targetHost}${path}${location.search}${location.hash}`;
        }
        return null; // ya está en el host correcto, no hace falta redirigir
    }

    // Interceptar todos los clicks en <a> antes de que naveguen
    document.addEventListener('click', (e) => {
        const anchor = e.target.closest('a[href]');
        if (!anchor) return;

        const href = anchor.getAttribute('href');

        // Solo nos interesan rutas internas de KA (relativas o mismo dominio)
        let path = null;
        if (href.startsWith('/')) {
            path = href.split('?')[0].split('#')[0];
        } else {
            try {
                const url = new URL(href);
                if (url.hostname.endsWith('khanacademy.org')) {
                    path = url.pathname;
                }
            } catch (_) {}
        }

        if (!path) return;

        const target = correctUrl(path);
        if (target) {
            e.preventDefault();
            e.stopPropagation();
            location.href = target;
        }
        // Si target es null, el link navega normalmente (mismo host correcto)
    }, true); // capture: true para interceptar antes que los handlers de React

    // Interceptar pushState / replaceState (navegación programática de la SPA)
    function wrapHistory(method) {
        const original = history[method];
        history[method] = function (state, title, url) {
            if (url) {
                const path = (typeof url === 'string' && url.startsWith('http'))
                    ? new URL(url).pathname
                    : url.split('?')[0].split('#')[0];

                const target = correctUrl(path);
                if (target) {
                    location.href = target;
                    return;
                }
            }
            return original.apply(this, arguments);
        };
    }

    wrapHistory('pushState');
    wrapHistory('replaceState');

    // Verificar el path actual al cargar por si se llegó directo con URL incorrecta
    const initial = correctUrl(location.pathname);
    if (initial) location.replace(initial);

})();
