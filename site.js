/* =========================================================
   Kofièra — shared behaviour: nav, burger menu, back-to-top,
   scroll reveal, hero video and the search bar.
   ========================================================= */
(() => {
    'use strict';
    const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const nav = $('#nav'), fab = $('#fab'), burger = $('#burger');
    /* ---- Nav: solid bar after scrolling, back-to-top button ---- */
    const onScroll = () => {
        nav && nav.classList.toggle('scrolled', scrollY > 40);
        fab && fab.classList.toggle('show', scrollY > 400);
    };
    onScroll();
    addEventListener('scroll', onScroll, {
        passive: true
    });
    if (fab)
        fab.addEventListener('click', e => {
            e.preventDefault();
            scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });
    /* ---- Burger menu ---- */
    const setOpen = o => {
        if (!nav || !burger)
            return;
        nav.classList.toggle('open', o);
        burger.setAttribute('aria-expanded', String(o));
        document.body.classList.toggle('nav-open', o);
    };
    if (burger) {
        burger.addEventListener('click', () => setOpen(!nav.classList.contains('open')));
        $$('.links a').forEach(a => a.addEventListener('click', () => setOpen(false)));
        nav.addEventListener('click', e => {
            if (e.target === nav)
                setOpen(false);
        });
        addEventListener('keydown', e => {
            if (e.key === 'Escape')
                setOpen(false);
        });
        addEventListener('resize', () => {
            if (innerWidth > 1200)
                setOpen(false);
        });
    }
    /* ---- Fade-in on scroll ---- */
    const items = $$('.reveal');
    if ('IntersectionObserver' in window) {
        const rv = new IntersectionObserver(es => es.forEach(e => {
            if (e.isIntersecting) {
                e.target.classList.add('in');
                rv.unobserve(e.target);
            }
        }), {
            threshold: .12
        });
        items.forEach(el => rv.observe(el));
    }
    else
        items.forEach(el => el.classList.add('in'));
    /* ---- Hero video: loops, pauses when off-screen or if reduced motion ---- */
    const v = $('#bgvid');
    if (v) {
        const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
        if (calm) {
            v.pause();
            v.removeAttribute('autoplay');
        }
        else {
            v.play().catch(() => {
            });
            if ('IntersectionObserver' in window)
                new IntersectionObserver(([e]) => {
                    e.isIntersecting ? v.play().catch(() => {
                    }) : v.pause();
                }).observe(v);
        }
    }
    /* =========================================================
       SEARCH
       - suggestions (pages + menu items) while typing
       - ↑ ↓ Enter Esc keyboard support
       - Enter goes to the page that contains the word (and highlights
         it); if no page has it, it searches the menu
       ========================================================= */
    const form = $('.search');
    if (!form)
        return;
    const input = $('input', form), box = $('#sug', form);
    const norm = s => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
    const matches = (hay, q) => q.split(/\s+/).every(t => hay.includes(t));
    const PAGES = [
        ['Our Story', 'our-story.html', 'our story kuwento about brand new dream beans space doors open milestones products blend signature drinks experience cozy baristas good vibes regulars mission'],
        ['Menu', 'menu.html', 'menu coffee drinks bread cake pastry price presyo'],
        ['Careers', 'careers.html', 'careers jobs hiring apply barista trainee supervisor manager kitchen pastry marketing social media operations inventory admin finance customer experience team career path trabaho resume'],
        ['Find a Store', 'find-a-store.html', 'find a store location nearest address hours phone directions map qcu quezon city university main campus novaliches san bartolome quirino highway'],
        ['Contact Us', 'contact.html', 'contact us email phone enquiries bulk orders events feedback suggestions visit qcu campus hours']
    ].map(([t, u, k]) => ({
        t,
        u,
        hay: norm(t + ' ' + k)
    }));
    const menuItems = () => [
        ...(typeof COFFEES !== 'undefined' ? COFFEES.map(p => ({
            ...p,
            kind: 'Coffee'
        })) : []),
        ...(typeof FRAPPES !== 'undefined' ? FRAPPES.map(p => ({
            ...p,
            kind: 'Frappe'
        })) : []),
        ...(typeof BAKES !== 'undefined' ? BAKES.map(p => ({
            ...p,
            kind: 'Bread & Cake'
        })) : [])
    ].map(p => ({
        ...p,
        hay: norm([p.name, p.tag, p.desc, p.kind, p.temp === 'both' ? 'hot iced' : (p.temp || '')].join(' '))
    }));
    const onMenu = () => typeof window.kofieraSearch === 'function';
    const menuURL = q => 'menu.html' + (q ? '?q=' + encodeURIComponent(q) : '');
    const pageURL = (p, q) => p.u + '?hl=' + encodeURIComponent(q.trim());
    const findPages = q => PAGES.map(p => ({
        ...p,
        score: norm(p.t).includes(q) ? 2 : 1
    })).filter(p => matches(p.hay, q)).sort((x, y) => y.score - x.score);
    let active = -1;
    const el = (tag, cls, text) => {
        const n = document.createElement(tag);
        if (cls)
            n.className = cls;
        if (text != null)
            n.textContent = text;
        return n;
    };
    const close = () => {
        box.classList.remove('show');
        box.replaceChildren();
        input.setAttribute('aria-expanded', 'false');
        active = -1;
    };
    const opts = () => $$('a', box);
    const mark = i => {
        const o = opts();
        o.forEach((a, n) => {
            a.classList.toggle('on', n === i);
            a.setAttribute('aria-selected', String(n === i));
        });
        active = i;
        if (o[i])
            o[i].scrollIntoView({
                block: 'nearest'
            });
    };
    const runMenuSearch = (q, scroll) => {
        if (typeof window.kofieraSearch === 'function')
            window.kofieraSearch(q, scroll);
    };
    function show() {
        const q = norm(input.value);
        if (!q) {
            close();
            return;
        }
        const pages = findPages(q).slice(0, 3);
        const foods = menuItems().filter(p => matches(p.hay, q)).slice(0, 6);
        box.replaceChildren();
        if (pages.length) {
            box.append(el('div', 'grp', 'Pages'));
            pages.forEach(p => {
                const a = el('a');
                a.href = pageURL(p, input.value);
                a.setAttribute('role', 'option');
                a.append(el('b', null, p.t), el('small', null, 'Go to page →'));
                box.append(a);
            });
        }
        if (foods.length) {
            box.append(el('div', 'grp', 'Menu'));
            foods.forEach(p => {
                const a = el('a');
                a.href = menuURL(p.name);
                a.dataset.q = p.name;
                a.setAttribute('role', 'option');
                const l = el('span');
                l.append(el('b', null, p.name));
                a.append(l, el('small', null, p.kind + ' · ₱' + p.price));
                box.append(a);
            });
        }
        if (!pages.length && !foods.length)
            box.append(el('div', 'none', 'Walang nahanap — try another word.'));
        box.classList.add('show');
        input.setAttribute('aria-expanded', 'true');
        active = -1;
    }
    input.addEventListener('input', show);
    input.addEventListener('focus', show);
    input.addEventListener('keydown', e => {
        const o = opts();
        if (e.key === 'ArrowDown' && o.length) {
            e.preventDefault();
            mark((active + 1) % o.length);
        }
        else if (e.key === 'ArrowUp' && o.length) {
            e.preventDefault();
            mark((active - 1 + o.length) % o.length);
        }
        else if (e.key === 'Escape') {
            if (box.classList.contains('show')) {
                e.stopPropagation();
                close();
            }
            else if (input.value) {
                input.value = '';
            }
        }
    });
    box.addEventListener('mousedown', e => e.preventDefault()); // keep focus in the input
    box.addEventListener('click', e => {
        const a = e.target.closest('a');
        if (!a)
            return;
        if (a.dataset.q && onMenu()) {
            e.preventDefault();
            input.value = a.dataset.q;
            close();
            runMenuSearch(a.dataset.q, true);
            setOpen(false);
        }
        else
            setOpen(false);
    });
    document.addEventListener('click', e => {
        if (!form.contains(e.target))
            close();
    });
    form.addEventListener('submit', e => {
        const o = opts();
        if (active >= 0 && o[active]) {
            e.preventDefault();
            o[active].click();
            return;
        }
        const raw = input.value.trim(), q = norm(raw);
        if (!q)
            return e.preventDefault();
        /* on the Menu page, a word that matches a menu item just filters the menu */
        if (onMenu() && menuItems().some(p => matches(p.hay, q))) {
            e.preventDefault();
            close();
            runMenuSearch(raw, true);
            input.blur();
            setOpen(false);
            return;
        }
        /* 1) a page that has the word -> go there (and highlight it) */
        const pages = findPages(q);
        if (pages.length) {
            e.preventDefault();
            location.href = pageURL(pages[0], raw);
            return;
        }
        /* 2) otherwise search the menu */
        if (onMenu()) {
            e.preventDefault();
            close();
            runMenuSearch(raw, true);
            input.blur();
            setOpen(false);
        }
        /* other pages: the form's own GET goes to menu.html?q=… */
    });
    /* ---- Arrived from a search? scroll to the word and highlight it ---- */
    const hl = new URLSearchParams(location.search).get('hl');
    if (hl && hl.trim()) {
        const fold = s => [...s].map(c => c.normalize('NFD')[0].toLowerCase()).join('');
        const needle = fold(hl.trim());
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
            acceptNode: n => {
                const p = n.parentElement;
                if (!p || p.closest('nav,footer,script,style,noscript,.sug,.fab'))
                    return NodeFilter.FILTER_REJECT;
                if (!p.getClientRects().length)
                    return NodeFilter.FILTER_REJECT;
                return fold(n.data).includes(needle) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
            }
        });
        const node = walker.nextNode();
        if (node) {
            const i = fold(node.data).indexOf(needle), r = document.createRange();
            r.setStart(node, i);
            r.setEnd(node, i + needle.length);
            const m = document.createElement('mark');
            m.className = 'hl';
            r.surroundContents(m);
            setTimeout(() => m.scrollIntoView({
                behavior: 'smooth',
                block: 'center'
            }), 450);
            setTimeout(() => m.classList.add('fade'), 4500);
        }
    }
})();
