gsap.registerPlugin(ScrollTrigger);

const documentHeight = () => {
    const doc = document.documentElement;
    doc.style.setProperty("--doc-height", `${window.innerHeight}px`);
};

const revealPage = () => {
    // Wait for the web fonts so text doesn't change shape mid-fade, but never
    // keep the page hidden for more than a second and a half.
    const timeout = new Promise((resolve) => setTimeout(resolve, 1500));
    Promise.race([document.fonts.ready, timeout]).then(() => {
        // One frame later, so app.js has built the title before the fade starts.
        requestAnimationFrame(() => document.body.classList.add("is-loaded"));
    });
};

const anchorTags = document.querySelectorAll(".js-href");
if (anchorTags) {
    anchorTags.forEach(link => {
        link.addEventListener("click", (event) => {
            event.preventDefault();
            const href = link.getAttribute("href");
            document.querySelector(href).scrollIntoView({
                behavior: "smooth"
            });
        });
    });
};

const handleSections = () => {
    const sections = [...document.querySelectorAll(".section")];
    if (!sections.length) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // The deck has one tab per section. Tab 0 is the right-most, front-most card;
    // every tab after it sits one tab width (--tab-width) further left —
    // so a card can never cover the tab of the card behind it.
    let tabWidth = 0;
    const measure = () => {
        tabWidth = sections[0].querySelector(".section-nav-tab").offsetWidth;
    };
    const slotX = (tab) => -tab * tabWidth;

    // The active card owns tab 0; the rest keep their DOM order in the tabs behind it.
    const slotOf = (section, active) => {
        const rest = sections.filter((s) => s !== active);
        return section === active ? 0 : rest.indexOf(section) + 1;
    };

    // Lay the deck out. `animate` is false on load and on resize, true on a click.
    const layout = (active, animate) => {
        sections.forEach((section) => {
            const tab = slotOf(section, active);
            // Front-most card needs the highest z-index, so count down from the back.
            gsap.set(section, { zIndex: sections.length - tab, transformOrigin: "left center" });
            if (section === active || !animate) {
                gsap.set(section, { x: slotX(tab) });
            } else {
                gsap.to(section, { x: slotX(tab), duration: 0.6, ease: "power3.out" });
            }
        });
    };

    const activate = (section) => {
        if (section.classList.contains("current")) return;

        sections.forEach((s) => s.classList.toggle("current", s === section));
        document.dispatchEvent(new CustomEvent("sectionchange", { detail: { section } }));
        // section.scrollTop = 0;

        if (reduced) {
            layout(section, false);
            return;
        }

        // The other cards slide across to their new tabs while the clicked one
        // rises out of the deck: a short push right, then an ease back into tab 0.
        layout(section, true);
        gsap.timeline()
            .fromTo(section,
                { x: slotX(0) + 64, scale: 0.98 },
                { x: slotX(0), scale: 1, duration: 0.7, ease: "power3.out" })
            .fromTo(section.querySelectorAll(".section-header, .section-content > *"),
                { y: 24, opacity: 0 },
                { y: 0, opacity: 1, duration: 0.5, stagger: 0.08, ease: "power2.out", clearProps: "all" },
                0.15);
    };

    // Each card is its own scroll container. Once a card's header has scrolled past
    // its top edge, the card wears `.scrolled` and the CSS fades its tab back in.
    sections.forEach((section) => {
        const header = section.querySelector(".section-header");
        if (!header) return;

        let ticking = false;
        const update = () => {
            ticking = false;
            // offsetTop is measured against .section itself, which is the offset parent.
            const headerBottom = header.offsetTop + header.offsetHeight - 150;
            section.classList.toggle("scrolled", section.scrollTop >= headerBottom);
        };

        section.addEventListener("scroll", () => {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(update);
        }, { passive: true });

        update();
    });

    // A card marked data-expand (the Rehearsal Room, the last tab) is the deck's "desktop":
    // clicked, it stays at the back, where it is, and grows to fill the window while the
    // other cards glide off to the right edge, like windows when the desktop is revealed
    // on macOS. A sliver of each stays in view, stacked as the deck was; clicking one,
    // or the room's own tab, brings the cards back and opens the card that was open before.
    const SLIVER = 28; // px of the front card left in view
    const STEP = 10;   // px each card further back peeks out beyond the one in front
    const REVEAL = { duration: reduced ? 0 : 0.8, ease: "power3.inOut", overwrite: true };
    const main = document.querySelector(".main");
    let returnTo = null;

    // The x that leaves a card's sliver at the right edge (its left edge sits at
    // window width - SLIVER - its place in the stack * STEP).
    const asideX = (s, room) => {
        const stack = sections.filter((c) => c !== room)
            .sort((a, b) => slotOf(a, returnTo) - slotOf(b, returnTo));
        return s.offsetWidth - SLIVER - stack.indexOf(s) * STEP;
    };

    // `instant` opens the room with no animation: the first visit of a session lands
    // straight in it (see the intro below).
    const toggleExpanded = (room, instant = false) => {
        const tab = room.querySelector(".section-nav-tab");
        const others = sections.filter((s) => s !== room);

        if (!room.classList.contains("current")) {
            const reveal = instant ? { ...REVEAL, duration: 0 } : REVEAL;
            returnTo = sections.find((s) => s.classList.contains("current")) || sections[0];
            sections.forEach((s) => s.classList.toggle("current", s === room));
            tab.setAttribute("aria-expanded", "true");
            main.classList.add("is-revealing");
            document.dispatchEvent(new CustomEvent("sectionchange", { detail: { section: room } }));
            gsap.to(room, { width: "100%", x: 0, ...reveal });
            others.forEach((s) => gsap.to(s, { x: asideX(s, room), ...reveal }));
            return;
        }

        const back = returnTo || others[0];
        introPending = false; // However the room is left, the intro is over.
        // Measure the width the stylesheet gives the room in the deck, to shrink back to it.
        const open = room.offsetWidth;
        gsap.set(room, { clearProps: "width" });
        const closed = room.offsetWidth;
        gsap.set(room, { width: open });

        tab.setAttribute("aria-expanded", "false");
        main.classList.remove("is-revealing");
        others.forEach((s) => gsap.to(s, { x: slotX(slotOf(s, back)), ...REVEAL }));
        gsap.to(room, {
            width: closed,
            x: slotX(slotOf(room, back)),
            ...REVEAL,
            onComplete: () => {
                gsap.set(room, { clearProps: "width" });
                sections.forEach((s) => s.classList.toggle("current", s === back));
                document.dispatchEvent(new CustomEvent("sectionchange", { detail: { section: back } }));
                layout(back, false);
            },
        });
    };

    measure();
    layout(sections.find((s) => s.classList.contains("current")) || sections[0], false);

    // The very first time the home page is loaded in this browser, the visit opens in
    // the Rehearsal Room with its intro box; the box's "Start" (handleIntroBox sends
    // "introstart") closes the room onto the first section. Every later load opens on
    // the first section as usual. Kept in localStorage, like the collection itself, so
    // the two are kept and lost together (cleared site data, private window, another
    // browser), and a first visit always has an empty collection, so the box is shown.
    const INTRO_KEY = "climate-reassemblies.intro-seen";
    const introRoom = sections.find((s) => s.hasAttribute("data-expand"));
    let introPending = false;
    if (introRoom) {
        try {
            introPending = localStorage.getItem(INTRO_KEY) !== "1";
            localStorage.setItem(INTRO_KEY, "1");
        } catch {
            // Storage blocked (some private modes): skip the intro rather than show
            // it on every load.
        }
        if (introPending) toggleExpanded(introRoom, true);
    }

    document.addEventListener("introstart", () => {
        if (!introPending) return;
        introPending = false;
        if (introRoom.classList.contains("current")) toggleExpanded(introRoom);
    });

    main.addEventListener("click", (e) => {
        // While the room is open, a click on any card's sliver brings the deck back.
        const room = sections.find((s) => s.hasAttribute("data-expand") && s.classList.contains("current"));
        const clicked = e.target.closest(".section");
        if (room && clicked && clicked !== room) {
            toggleExpanded(room);
            return;
        }

        const wrapper = e.target.closest(".section-nav-wrapper");
        if (!wrapper) return;
        const section = wrapper.closest(".section");
        if (section.hasAttribute("data-expand")) toggleExpanded(section);
        else activate(section);
    });

    // Re-measure in case the tab width changed (e.g. root font size).
    window.addEventListener("resize", () => {
        measure();
        const current = document.querySelector(".section.current") || sections[0];
        if (!current.hasAttribute("data-expand")) {
            layout(current, false);
            return;
        }
        // While the Rehearsal Room is open, the deck keeps the order it had before
        // (the room at the back), with the other cards aside at the right edge.
        layout(returnTo, false);
        gsap.set(current, { x: 0 });
        sections.filter((s) => s !== current).forEach((s) => gsap.set(s, { x: asideX(s, current) }));
    });
};

const handleCollection = async () => {
    const STORAGE_KEY = "climate-reassemblies.collection";

    // A source only exists in the markup of the page that declares it, so an entry names
    // its page alongside its id: to show the whole collection on every page, a page has to
    // be able to go and fetch the markup of the ones it isn't.
    // Pages are keyed by their path ("/", "/resources"), without a trailing slash, so
    // "/resources" and "/resources/" are the same page.
    const pageKey = (url) => url.pathname.replace(/\/+$/, "") || "/";
    const PAGE = pageKey(location);

    // Nothing but ids is stored — every item is rebuilt from its source, so edits to the
    // copy show up in a collection saved before the edit.
    const readStore = () => {
        try {
            const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
            if (!Array.isArray(stored)) return [];
            // Collections saved before the site had a second page are bare ids with no
            // page to attribute them to, so they are dropped rather than guessed at. So are
            // entries from the old static site ("index.html"), whose ids no longer exist.
            return stored.filter((entry) => typeof entry?.id === "string" && typeof entry?.page === "string"
                && !entry.page.endsWith(".html"));
        } catch {
            return [];
        };
    };

    const writeStore = (entries) => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
        } catch {
            // Private browsing and full quotas both throw here. The collection still
            // works for this visit; it just won't come back after a refresh.
        };
    };

    // The site's other pages, taken off its own nav (links marked data-page-link) — a
    // page added to the nav later in the CMS is reachable here for free.
    const pages = new Set([PAGE, ...[...document.querySelectorAll("a[data-page-link]")]
        .map((link) => new URL(link.href, location.href))
        .filter((url) => url.origin === location.origin)
        .map(pageKey)]);

    // Each page's markup is parsed once and held, so restoring twenty items off another
    // page costs one request, not twenty. A page that can't be fetched — the site opened
    // straight off the filesystem, a request that fails — resolves to null, and its
    // entries are left alone rather than treated as gone.
    const documents = new Map([[PAGE, document]]);
    const fetches = new Map();

    const loadPage = (page) => {
        // Storage is the user's to edit, so only a page the site itself links to is fetched.
        if (!pages.has(page)) return Promise.resolve(null);
        if (documents.has(page)) return Promise.resolve(documents.get(page));
        if (fetches.has(page)) return fetches.get(page);

        const pending = fetch(page)
            .then((response) => (response.ok ? response.text() : Promise.reject(response.status)))
            .then((html) => {
                const parsed = new DOMParser().parseFromString(html, "text/html");
                documents.set(page, parsed);
                return parsed;
            })
            .catch(() => null);

        fetches.set(page, pending);
        return pending;
    };

    // Collected items carry their source id too, so rule them out of the lookup.
    const sourceOf = (id, doc = document) => doc.querySelector(`[data-id="${CSS.escape(id)}"]:not(.collection-item)`);

    const container = document.querySelector("#collection-container");
    const template = document.querySelector("#collection-item-template");
    if (!container || !template) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const plainText = (el) => el.textContent.replace(/\s+/g, " ").trim();

    // A collected text item carries its whole copy; it stays folded away until the
    // card is expanded.
    const fillText = (source, content) => {
        const blocks = [...source.querySelectorAll("h3, p, blockquote")]
            .filter((el) => !el.closest(".interactive-item"))
            // A quotation's attribution is a <p> nested in the blockquote. The blockquote
            // brings it along, so picking it up on its own would print it twice.
            .filter((el) => el.tagName === "BLOCKQUOTE" || !el.closest("blockquote"))
            .filter((el) => plainText(el));

        // Quotes keep their own markup so they still read as quotes in the collection;
        // everything else is flattened to a paragraph.
        content.innerHTML = blocks
            .map((el) => (el.tagName === "BLOCKQUOTE" ? el.outerHTML : `<p class="text-style-p">${plainText(el)}</p>`))
            .join("");
    };

    const fillMedia = (source, media, content, page) => {
        const video = media.tagName === "VIDEO";
        const thumbnail = document.createElement(video ? "video" : "img");
        thumbnail.className = "collection-thumbnail";
        thumbnail.src = new URL(media.getAttribute("src"), new URL(page, location.href)).href;

        if (video) {
            const poster = media.getAttribute("poster");
            if (poster) {
                thumbnail.poster = new URL(poster, new URL(page, location.href)).href;
            };
            const heading = source.querySelector(".text-style-h3")?.textContent.trim();
            const subheading = source.querySelector(".list-item-header .text-style-p")?.textContent.trim();
            if (heading || subheading) {
                const contentHeader = document.createElement("div");
                contentHeader.className = "collection-content-header";
                content.append(contentHeader);
                if (heading) {
                    const title = document.createElement("h3");
                    title.className = "text-style-h3";
                    title.textContent = heading;
                    contentHeader.append(title);
                };
                if (subheading) {
                    const subtitle = document.createElement("p");
                    subtitle.className = "text-style-p";
                    subtitle.textContent = subheading;
                    contentHeader.append(subtitle);
                };
            };
            const description = source.querySelector(".list-item-description");
            if (description) {
                const text = document.createElement("div");
                text.className = "list-item-description text-style-caption";
                text.innerHTML = description.innerHTML;
                content.append(text);
            };
        } else {
            const heading = source.querySelector(".text-style-h3")?.textContent.trim();
            const subheading = source.querySelector(".list-item-header .text-style-p")?.textContent.trim();
            if (heading || subheading) {
                const contentHeader = document.createElement("div");
                contentHeader.className = "collection-content-header";
                content.append(contentHeader);
                if (heading) {
                    const title = document.createElement("h3");
                    title.className = "text-style-h3";
                    title.textContent = heading;
                    contentHeader.append(title);
                };
                if (subheading) {
                    const subtitle = document.createElement("p");
                    subtitle.className = "text-style-p";
                    subtitle.textContent = subheading;
                    contentHeader.append(subtitle);
                };
            };
            const description = source.querySelector(".list-item-description");
            if (description) {
                const text = document.createElement("div");
                text.className = "list-item-description text-style-caption";
                text.innerHTML = description.innerHTML;
                content.append(text);
            };
            thumbnail.alt = media.getAttribute("alt") || "";
            thumbnail.loading = "lazy";
        };

        // Media drags itself by default, which would hijack the card's own drag.
        thumbnail.draggable = false;

        const controls = video ? source.querySelector(".video-controls") : null;
        if (controls) {
            const player = document.createElement("div");
            player.className = "video-player";
            player.append(thumbnail, controls.cloneNode(true));
            content.append(player);
            handleVideoPlayers(player);
        } else {
            content.append(thumbnail);
        };

        const caption = source.querySelector("figcaption, [data-caption]")?.textContent.trim();
        if (!caption) return;

        const figcaption = document.createElement("p");
        figcaption.className = "collection-caption text-style-caption";
        figcaption.textContent = caption;
        content.append(figcaption);
    };

    // A circle's texts wait in <template>s until clicked, so fillText can't see them.
    const fillCircle = (source, content) => {
        const title = source.querySelector(".circle-title h2")?.cloneNode(true);
        if (title) content.append(title);

        source.querySelectorAll(".circle-item template").forEach((template) => {
            const article = document.importNode(template.content, true).querySelector("article");
            // The ids belong to the panel; a copy here would duplicate them.
            article.removeAttribute("aria-labelledby");
            article.querySelector("h3")?.removeAttribute("id");
            content.append(article);
        });
    };

    // Timeline rows are copied in reading order: date, text, footnote.
    const fillTimeline = (source, content) => {
        const parts = source.querySelectorAll(
            ".item-header h2, .timeline-date:not(.timeline-date-end), .timeline-text, "
            + ".timeline-date-end, .timeline-note, .timeline-footer");

        parts.forEach((part) => {
            const copy = document.createElement("div");
            copy.className = part.matches("h2") ? "text-style-h3"
                : part.matches(".timeline-note") ? "text-style-mono" : "text-style-p";
            copy.innerHTML = part.innerHTML;
            content.append(copy);
        });
    };

    // A collected audio row is a copy of the row itself, player and all, put back to
    // its untouched state: the source may be playing, or not yet faded in.
    const fillAudio = (source, content, page) => {
        const row = document.importNode(source, true);
        ["data-id", "data-type", "data-format", "data-collected", "data-player-ready", "style"]
            .forEach((name) => row.removeAttribute(name));
        row.classList.remove("is-active", "is-playing", "is-muted", "has-error");
        row.querySelector(".interactive-item")?.remove();
        row.querySelector("[data-action='toggle-play']").disabled = false;
        row.querySelector(".audio-duration").textContent = "";

        const audio = row.querySelector("audio");
        audio.setAttribute("src", new URL(audio.getAttribute("src"), new URL(page, location.href)).href);

        const table = document.createElement("div");
        table.className = "audio-table";
        const list = document.createElement("ul");
        list.className = "audio-table-list";
        list.append(row);
        table.append(list);
        content.append(table);
        handleAudioTables(table);
    };

    // In the Rehearsal Room the collection is a free canvas: a card is dropped wherever
    // it's dragged and stays there. Elsewhere (snippets/collection-section.php) it is a
    // list, reordered by dragging.
    const free = Boolean(container.closest(".rehearsal-room-collection"));

    // A card's place is kept as fractions of the canvas, so it scales with the room
    // (which grows when opened); it is only clamped, never moved, to keep the card in view.
    const placeCard = (item) => {
        const width = container.clientWidth || 1;
        const height = container.clientHeight || 1;
        const left = Math.min(Number(item.dataset.x) * width, width - item.offsetWidth);
        const top = Math.min(Number(item.dataset.y) * height, height - item.offsetHeight);
        item.style.left = `${Math.max(0, left)}px`;
        item.style.top = `${Math.max(0, top)}px`;
    };

    // Where a card with no saved place goes: the nth slot of a grid laid inside the
    // canvas's padding (clear of the tab and the header). Once the grid is full the
    // slots start over, a little offset, so later cards fan out over the first ones.
    const slot = (item, n) => {
        const style = getComputedStyle(container);
        const width = container.clientWidth || 1;
        const height = container.clientHeight || 1;
        const padLeft = parseFloat(style.paddingLeft);
        const padTop = parseFloat(style.paddingTop);
        const gap = parseFloat(style.rowGap) || 16;
        const cellW = item.offsetWidth + gap;
        const cellH = item.offsetHeight + gap;
        const cols = Math.max(1, Math.floor((width - padLeft - parseFloat(style.paddingRight) + gap) / cellW));
        const rows = Math.max(1, Math.floor((height - padTop - parseFloat(style.paddingBottom) + gap) / cellH));
        const index = n % (cols * rows);
        const fan = Math.floor(n / (cols * rows)) * 24;
        return {
            x: (padLeft + (index % cols) * cellW + fan) / width,
            y: (padTop + Math.floor(index / cols) * cellH + fan) / height,
        };
    };

    const collect = (source, page, saved = null) => {
        const item = template.content.firstElementChild.cloneNode(true);
        const { type = "", format = "" } = source.dataset;

        item.dataset.id = source.dataset.id;
        item.dataset.page = page;
        item.dataset.type = type;
        item.querySelector("[data-label='format']").textContent = format;
        item.querySelector("[data-label='type']").textContent = type;

        const content = item.querySelector(".collection-content");
        const media = source.querySelector("img, video");
        if (source.matches(".audio-table-row")) {
            fillAudio(source, content, page);
        } else if (source.matches(".circle")) {
            fillCircle(source, content);
        } else if (source.matches(".timeline")) {
            fillTimeline(source, content);
        } else if (media) {
            fillMedia(source, media, content, page);
        } else {
            fillText(source, content);
        };

        container.append(item);

        if (free) {
            item.draggable = false;
            const cards = container.querySelectorAll(".collection-item").length;
            const place = Number.isFinite(saved?.x) && Number.isFinite(saved?.y) ? saved : slot(item, cards - 1);
            item.dataset.x = place.x;
            item.dataset.y = place.y;
            placeCard(item);
        };

        return item;
    };

    const revealItem = (item) => {
        if (reduced) return;

        // A placed card can't grow out of the flow, and its inline left/top must survive.
        if (free) {
            gsap.from(item, {
                opacity: 0, scale: 0.9, y: 16, duration: 0.45, ease: "power3.out",
                // The card's own CSS transition on transform would smear the tween.
                onStart: () => item.classList.add("settling"),
                onComplete: () => {
                    item.classList.remove("settling");
                    gsap.set(item, { clearProps: "opacity,transform" });
                },
            });
            return;
        }

        gsap.timeline({ onComplete: () => gsap.set(item, { clearProps: "all" }) })
            .from(item, {
                height: 0,
                paddingTop: 0,
                paddingBottom: 0,
                opacity: 0,
                overflow: "hidden",
                duration: 0.55,
                ease: "power3.out",
            })
            .from(item.querySelectorAll(".collection-header, .collection-content"),
                { opacity: 0, y: 16, duration: 0.4, stagger: 0.1, ease: "power2.out", clearProps: "all" },
                "-=0.2");
    };

    // The card shows only its header until expanded. Expanding widens it at a fixed
    // height (see .expanded in style.css and interactive.css), its content scrolling
    // inside; only one card is open at a time.
    const toggleItem = (item) => {
        const button = item.querySelector(".collection-expand");
        const content = item.querySelector(".collection-content");
        const expanded = !item.classList.contains("expanded");
        button.setAttribute("aria-expanded", String(expanded));
        button.querySelector(".collection-expand-label").textContent = expanded ? "Collapse" : "Expand";

        if (expanded) {
            container.querySelectorAll(".collection-item.expanded").forEach(toggleItem);
        }

        if (reduced) {
            item.classList.toggle("expanded", expanded);
            content.hidden = !expanded;
            if (free) placeCard(item);
            return;
        }

        gsap.killTweensOf([item, content]);
        if (expanded) {
            const from = item.offsetHeight;
            item.classList.add("expanded");
            content.hidden = false;
            content.scrollTop = 0;
            const to = item.offsetHeight;
            if (free) placeCard(item);
            gsap.fromTo(item, { height: from },
                { height: to, duration: 0.5, ease: "power3.out", clearProps: "height" });
            gsap.fromTo(content, { opacity: 0, y: 12 },
                { opacity: 1, y: 0, duration: 0.4, delay: 0.15, ease: "power2.out", clearProps: "all" });
        } else {
            gsap.to(content, {
                opacity: 0,
                duration: 0.2,
                ease: "power2.in",
                onComplete: () => {
                    const from = item.offsetHeight;
                    item.classList.remove("expanded");
                    content.hidden = true;
                    gsap.set(content, { clearProps: "all" });
                    const to = item.offsetHeight;
                    if (free) placeCard(item);
                    gsap.fromTo(item, { height: from },
                        { height: to, duration: 0.4, ease: "power3.out", clearProps: "height" });
                },
            });
        }
    };

    container.addEventListener("click", (e) => {
        const expand = e.target.closest("[data-action='expand']");
        if (expand) toggleItem(expand.closest(".collection-item"));
    });

    const copiesOf = (id, doc) => doc.querySelectorAll(`[data-id="${CSS.escape(id)}"]:not(.collection-item)`);

    const markCollected = (source) => copiesOf(source.dataset.id, source.ownerDocument).forEach(markOne);

    const markOne = (source) => {
        source.dataset.collected = "true";
        const button = source.querySelector("[data-action='add-to-collection']");
        if (button) button.textContent = "Collected";
        if (button) button.style.pointerEvents = "none";
        if (button) button.classList.add("collected");
    };

    // Hand the source back: its asterisk can collect it again.
    const releaseSource = (id) => copiesOf(id, document).forEach(releaseOne);

    const releaseOne = (source) => {
        delete source.dataset.collected;
        const button = source.querySelector("[data-action='add-to-collection']");
        if (button) button.textContent = "Collect";
        if (button) button.style.pointerEvents = "all";
        if (button) button.classList.remove("collected");
    };

    // Entries whose page could not be fetched, held at the index they occupied. They have
    // no card on this page to read an order back off, so they are carried, not rebuilt.
    const orphans = [];

    // Rebuild the whole collection, whichever pages it was gathered from: an entry's source
    // is looked up in its own page's markup, fetched if that page isn't this one. An entry
    // is only stale — and only then dropped — if its page loaded and no longer holds it.
    const restore = async () => {
        const entries = readStore();
        const docs = await Promise.all(entries.map((entry) => loadPage(entry.page)));

        const kept = entries.filter((entry, index) => {
            const doc = docs[index];
            if (!doc) {
                orphans.push({ index, entry });
                return true;
            }

            const source = sourceOf(entry.id, doc);
            if (!source || source.dataset.collected === "true") return false;

            // Marking the source of a fetched page has no visible effect — nobody is
            // looking at it — but it still guards the same id being restored twice.
            markCollected(source);
            collect(source, entry.page, entry);
            return true;
        });

        writeStore(kept);
    };

    await restore();

    // Storage holds the running order, so re-read it off the DOM whenever that changes.
    // Every collected item has a card here now, so the DOM is the order, in full.
    const saveOrder = () => {
        const entries = [...container.querySelectorAll(".collection-item")]
            .map((item) => ({
                id: item.dataset.id,
                page: item.dataset.page,
                ...(free && { x: Number(item.dataset.x), y: Number(item.dataset.y) }),
            }));

        orphans.forEach(({ index, entry }) => entries.splice(index, 0, entry));
        writeStore(entries);
    };

    // Roll the card up and take it out of the list. Because it collapses in the flow, the
    // cards below it close the gap as it goes rather than jumping once it's gone.
    const removeItem = (item) => {
        const done = () => {
            // The card is flat by now, but the list's 2rem gap still sits where it was.
            // Taking it out through slideIntoPlace lets the cards below close that too.
            slideIntoPlace(() => item.remove());
            releaseSource(item.dataset.id);
            saveOrder();
        };

        if (reduced) {
            done();
            return;
        }

        if (free) {
            item.classList.add("settling");
            gsap.to(item, { opacity: 0, scale: 0.9, duration: 0.3, ease: "power2.in", overwrite: true, onComplete: done });
            return;
        }

        gsap.to(item, {
            height: 0,
            paddingTop: 0,
            paddingBottom: 0,
            marginBottom: 0,
            opacity: 0,
            overflow: "hidden",
            duration: 0.45,
            ease: "power3.inOut",
            overwrite: true,
            onComplete: done,
        });
    };

    container.addEventListener("click", (e) => {
        const remove = e.target.closest("[data-action='remove']");
        if (remove) removeItem(remove.closest(".collection-item"));
    });

    // Reorder by dragging. The card follows the cursor as the browser's drag image; what
    // moves in the DOM is the real card, slotting in wherever the cursor currently is.
    let dragged = null;

    // The card the cursor is above the top half of — the one to drop in front of.
    // Nothing means the cursor is past the last card, so the drop goes at the end.
    const cardAfter = (y) => [...container.children]
        .filter((item) => item !== dragged)
        .find((item) => {
            const box = item.getBoundingClientRect();
            return y < box.top + box.height / 2;
        }) ?? null;

    // Run a DOM move, then walk the cards back from where they were to where they now are
    // and let gsap play that gap out — so they slide aside instead of snapping.
    const slideIntoPlace = (move) => {
        // Only real cards slide; the empty message just appears via CSS, and its
        // display: none rect before the move would read as a bogus slide from 0.
        const cards = [...container.querySelectorAll(".collection-item")];
        const before = new Map(cards.map((card) => [card, card.getBoundingClientRect().top]));

        move();
        if (reduced) return;

        cards.forEach((card) => {
            // The dragged card is already under the cursor; animating it would fight that.
            // A card the move took out of the list has nowhere to slide to.
            if (card === dragged || !card.isConnected) return;

            const delta = before.get(card) - card.getBoundingClientRect().top;
            if (!delta) return;

            gsap.fromTo(card, { y: delta }, {
                y: 0,
                duration: 0.35,
                ease: "power2.out",
                overwrite: true,
                // The card's CSS transition on transform would smear gsap's per-frame
                // writes, so it stands down until the tween is finished.
                onStart: () => card.classList.add("settling"),
                onComplete: () => {
                    card.classList.remove("settling");
                    gsap.set(card, { clearProps: "transform" });
                },
            });
        });
    };

    container.addEventListener("dragstart", (e) => {
        dragged = e.target.closest(".collection-item");
        if (!dragged) return;

        e.dataTransfer.effectAllowed = "move";
        // Firefox refuses to start a drag unless the transfer carries something.
        e.dataTransfer.setData("text/plain", dragged.dataset.id ?? "");
        // Held to the next frame so the browser snapshots the card at full strength.
        requestAnimationFrame(() => dragged?.classList.add("dragging"));
    });

    container.addEventListener("dragover", (e) => {
        if (!dragged) return;
        e.preventDefault(); // Without this the container refuses the drop.
        e.dataTransfer.dropEffect = "move";

        const next = cardAfter(e.clientY);
        if (next === dragged.nextElementSibling || next === dragged) return;
        slideIntoPlace(() => container.insertBefore(dragged, next));
    });

    // The drop itself is already done — the card moved on dragover. This just stops the
    // browser treating the drag as a navigation.
    container.addEventListener("drop", (e) => e.preventDefault());

    container.addEventListener("dragend", () => {
        if (!dragged) return;
        dragged.classList.remove("dragging");
        dragged = null;
        saveOrder();
    });

    // Free placement (Rehearsal Room only). Pointer events rather than native drag and
    // drop: the card itself moves under the cursor and stays where it is let go.
    // A press only becomes a drag past a few pixels, so clicks on the card still work.
    let moving = null;

    container.addEventListener("pointerdown", (e) => {
        if (!free || e.button !== 0) return;
        const item = e.target.closest(".collection-item");
        if (!item || e.target.closest("button, a, input, video, .video-controls, .audio-table-row")) return;
        e.preventDefault(); // No text selection while dragging.
        moving = { item, x: e.clientX, y: e.clientY, left: item.offsetLeft, top: item.offsetTop, started: false };
    });

    window.addEventListener("pointermove", (e) => {
        if (!moving) return;
        const { item } = moving;
        const dx = e.clientX - moving.x;
        const dy = e.clientY - moving.y;

        if (!moving.started) {
            if (Math.hypot(dx, dy) < 4) return;
            moving.started = true;
            item.classList.add("dragging");
            // Last in the list is drawn on top: the card picked up comes to the front,
            // and the stacking is saved along with the order.
            container.append(item);
        }

        const left = Math.min(Math.max(0, moving.left + dx), container.clientWidth - item.offsetWidth);
        const top = Math.min(Math.max(0, moving.top + dy), container.clientHeight - item.offsetHeight);
        item.style.left = `${left}px`;
        item.style.top = `${top}px`;
    });

    const drop = () => {
        if (!moving) return;
        const { item, started } = moving;
        moving = null;
        if (!started) return;

        item.classList.remove("dragging");
        item.dataset.x = item.offsetLeft / (container.clientWidth || 1);
        item.dataset.y = item.offsetTop / (container.clientHeight || 1);
        saveOrder();
    };

    window.addEventListener("pointerup", drop);
    window.addEventListener("pointercancel", drop);

    // The room grows and shrinks (and the window resizes): keep every card in view.
    if (free) {
        new ResizeObserver(() => container.querySelectorAll(".collection-item").forEach(placeCard))
            .observe(container);
    }

    // Collecting is delegated from the page, so any source added later works for free.
    // The asterisk and the "Collect" button are the same gesture — either one collects.
    document.querySelector(".main").addEventListener("click", (e) => {
        const trigger = e.target.closest(".interactive-icon, [data-action='add-to-collection']");
        if (!trigger || container.contains(trigger)) return;

        // The asterisk in the intro copy is decorative: it sits in no source, so it collects nothing.
        const source = trigger.closest("[data-id]");
        if (!source || source.dataset.collected === "true") return;

        markCollected(source);
        revealItem(collect(source, PAGE));
        saveOrder();
    });
};

// A click anywhere outside an open video card closes its description. Caught on the way
// down, so nothing that stops the click from bubbling can keep the card open.
document.addEventListener("click", (e) => {
    document.querySelectorAll(".video-card.is-active").forEach((card) => {
        if (!card.contains(e.target)) card.classList.remove("is-active");
    });
}, true);

// Playback times, as m:ss or h:mm:ss.
const clock = (seconds) => {
    // Duration is NaN until the browser has read the file's metadata.
    if (!Number.isFinite(seconds)) return "0:00";
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const rest = String(Math.floor(seconds % 60)).padStart(2, "0");
    return hours ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`;
};

// Everything that plays with a player of its own. Starting one pauses the others.
const PLAYABLE = ".video-player video, .audio-table-row audio";

const pauseOthers = (current) => {
    document.querySelectorAll(PLAYABLE).forEach((other) => {
        if (other !== current) other.pause();
    });
};

// `scope` lets a single, freshly-built player (e.g. a collected card) be wired up
// on its own, rather than only the ones present on the page at load.
const handleVideoPlayers = (scope = document) => {
    const players = scope.matches?.(".video-player")
        ? [scope]
        : [...scope.querySelectorAll(".video-player")];
    if (!players.length) return;

    players.forEach((player) => {
        // A player only ever gets its listeners once, so re-running over the whole
        // page (or the same card twice) can't double-bind.
        if (player.dataset.playerReady) return;
        player.dataset.playerReady = "1";

        const video = player.querySelector("video");
        const playButton = player.querySelector("[data-action='toggle-play']");
        const muteButton = player.querySelector("[data-action='toggle-mute']");
        const fullscreenButton = player.querySelector("[data-action='toggle-fullscreen']");
        const scrub = player.querySelector(".video-scrub");
        const time = player.querySelector(".video-time");
        if (!video) return;

        // While the thumb is being dragged it belongs to the user, so playback stops
        // writing to it until they let go.
        let scrubbing = false;

        // The video autoplays muted, and a browser may still refuse that — so the buttons
        // read their state off the video rather than assuming it.
        const syncPlay = () => {
            player.classList.toggle("is-playing", !video.paused);
            playButton.setAttribute("aria-label", video.paused ? "Play" : "Pause");
        };

        const syncMute = () => {
            player.classList.toggle("is-muted", video.muted);
            muteButton.setAttribute("aria-label", video.muted ? "Unmute" : "Mute");
        };

        const syncTime = () => {
            const played = video.duration ? (video.currentTime / video.duration) * 100 : 0;
            if (!scrubbing) scrub.value = played;
            // The track is a gradient with its stop parked at the playhead.
            player.style.setProperty("--video-progress", `${played}%`);
            time.textContent = `${clock(video.currentTime)} / ${clock(video.duration)}`;
        };

        const syncFullscreen = () => {
            const full = document.fullscreenElement === player;
            player.classList.toggle("is-fullscreen", full);
            fullscreenButton.setAttribute("aria-label", full ? "Exit full screen" : "Enter full screen");
        };

        const togglePlay = () => {
            if (video.paused) video.play(); else video.pause();
        };

        const toggleFullscreen = () => {
            if (document.fullscreenElement === player) {
                document.exitFullscreen();
            } else if (player.requestFullscreen) {
                // A refusal (no permission, already exiting) is the browser's call to make,
                // and the controls just stay as they are.
                player.requestFullscreen().catch(() => { });
            } else if (video.webkitEnterFullscreen) {
                // iPhone Safari can only fullscreen the video itself, not its wrapper —
                // so it gets the native player rather than this bar.
                video.webkitEnterFullscreen();
            }
        };

        playButton.addEventListener("click", togglePlay);
        video.addEventListener("click", togglePlay);

        muteButton.addEventListener("click", () => {
            video.muted = !video.muted;
        });

        fullscreenButton.addEventListener("click", toggleFullscreen);
        // Fires for Escape and the browser's own exit too, not just the button.
        document.addEventListener("fullscreenchange", syncFullscreen);

        scrub.addEventListener("pointerdown", () => { scrubbing = true; });
        scrub.addEventListener("input", () => {
            if (video.duration) video.currentTime = (scrub.value / 100) * video.duration;
        });
        // Dragging can end anywhere on the page, so the release is caught on the window.
        window.addEventListener("pointerup", () => { scrubbing = false; });

        video.addEventListener("play", syncPlay);
        // One at a time: starting a video pauses any other video or audio.
        video.addEventListener("play", () => pauseOthers(video));
        // The video card last started is the one showing its description: it stays
        // through a pause, and closes when any other video starts.
        video.addEventListener("play", () => {
            const card = player.closest(".video-card");
            document.querySelectorAll(".video-card.is-active").forEach((other) => {
                if (other !== card) other.classList.remove("is-active");
            });
            card?.classList.add("is-active");
        });
        video.addEventListener("pause", syncPlay);
        video.addEventListener("volumechange", syncMute);
        video.addEventListener("timeupdate", syncTime);
        video.addEventListener("loadedmetadata", syncTime);

        syncPlay();
        syncMute();
        syncTime();
        syncFullscreen();
    });
};

// The rows of the audio table (snippets/blocks/audio.php).
// Like handleVideoPlayers, `scope` wires up a freshly-built row (a collected one).
const handleAudioTables = (scope = document) => {
    scope.querySelectorAll(".audio-table-row").forEach((row) => {
        if (row.dataset.playerReady) return;
        row.dataset.playerReady = "1";

        const audio = row.querySelector("audio");
        const playButton = row.querySelector("[data-action='toggle-play']");
        const muteButton = row.querySelector("[data-action='toggle-mute']");
        const scrub = row.querySelector(".audio-scrub");
        const time = row.querySelector(".audio-time");
        const duration = row.querySelector(".audio-duration");
        const title = row.querySelector(".audio-title").textContent.trim();

        const syncPlay = () => {
            row.classList.toggle("is-playing", !audio.paused);
            playButton.setAttribute("aria-label", `${audio.paused ? "Play" : "Pause"} ${title}`);
        };

        const syncTime = () => {
            const length = Number.isFinite(audio.duration) ? audio.duration : 0;
            const text = `${clock(audio.currentTime)} / ${clock(length)}`;
            scrub.disabled = !length;
            scrub.max = length;
            scrub.value = audio.currentTime;
            scrub.style.setProperty("--audio-progress", `${length ? (audio.currentTime / length) * 100 : 0}%`);
            scrub.setAttribute("aria-valuetext", text);
            time.textContent = text;
            if (length) duration.textContent = clock(length);
        };

        const syncMute = () => {
            row.classList.toggle("is-muted", audio.muted);
            muteButton.setAttribute("aria-label", audio.muted ? "Unmute" : "Mute");
        };

        // Back to the start, with the transport closed.
        const stop = () => {
            audio.pause();
            audio.currentTime = 0;
            row.classList.remove("is-active");
        };

        // A finished track hands over to the next playable row of its table, which keeps
        // the listener's mute. After the last one, playback just ends.
        const playNext = () => {
            let next = row.nextElementSibling;
            while (next?.querySelector("[data-action='toggle-play']").disabled) next = next.nextElementSibling;

            const hadFocus = row.contains(document.activeElement);
            stop();
            if (!next) {
                if (hadFocus) playButton.focus({ preventScroll: true });
                return;
            }

            const nextAudio = next.querySelector("audio");
            nextAudio.muted = audio.muted;
            nextAudio.currentTime = 0;
            nextAudio.play().catch(() => { });
            if (hadFocus) next.querySelector("[data-action='toggle-play']").focus({ preventScroll: true });
        };

        const togglePlay = () => {
            // A refusal (missing or unreadable file) is reported by the "error" event.
            if (audio.paused) audio.play().catch(() => { }); else audio.pause();
        };

        // The whole top line plays and pauses; the button is there for keyboards.
        row.querySelector(".audio-main").addEventListener("click", (e) => {
            if (e.target.closest(".interactive-item")) return;
            // Selecting a title to copy it shouldn't start the audio.
            if (!window.getSelection().toString()) togglePlay();
        });

        row.querySelector("[data-action='stop']").addEventListener("click", () => {
            stop();
            // The button is about to be hidden, so hand focus back to the row.
            playButton.focus({ preventScroll: true });
        });

        muteButton.addEventListener("click", () => {
            audio.muted = !audio.muted;
        });

        scrub.addEventListener("input", () => {
            audio.currentTime = Number(scrub.value);
            syncTime();
        });

        audio.addEventListener("play", () => {
            pauseOthers(audio);
            // The row last played keeps its transport, through a pause, until another starts.
            document.querySelectorAll(".audio-table-row.is-active").forEach((other) => {
                if (other !== row) other.classList.remove("is-active");
            });
            row.classList.add("is-active");
            syncPlay();
        });
        audio.addEventListener("pause", syncPlay);
        audio.addEventListener("ended", playNext);
        audio.addEventListener("timeupdate", syncTime);
        audio.addEventListener("loadedmetadata", syncTime);
        audio.addEventListener("durationchange", syncTime);
        audio.addEventListener("volumechange", syncMute);
        audio.addEventListener("error", () => {
            row.classList.remove("is-active");
            playButton.disabled = true;
            duration.textContent = "Unavailable";
        });

        syncPlay();
        syncMute();
        syncTime();
        // The file may have failed before this ran.
        if (audio.error) audio.dispatchEvent(new Event("error"));
    });
};

// Lines that draw themselves in, and the blocks that fade in with them: GSAP animates
// them and ScrollTrigger says when. The rules around quotes, the card borders and the
// circle rings draw in whole once their block comes into view. The timeline's own line
// is the exception: it is scrubbed by the scroll.
const handleFlow = () => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const narrow = window.matchMedia("(max-width: 900px)");

    const DRAW = 1;      // seconds a line takes to draw itself in
    const FADE = 0.9;    // seconds a block takes to fade up
    const RISE = 24;     // pixels a block rises as it fades in
    const STAGGER = 0.1; // seconds between elements that come into view together

    // With reduced motion everything is shown at once.
    const motion = (seconds) => (reduced.matches ? 0 : seconds);

    // What fades in as it comes into view. Cards keep their box, whose border
    // is drawn, and fade in what is inside.
    const REVEAL = ".flex-column-item, .grid-item > *, .gallery-item, "
        + ".timeline > .text-style-h2, .timeline-row, .timeline-footer, "
        + ".audio-table > .text-style-h2, .audio-table-row, "
        + ".media-gallery > .text-style-h2, .media-gallery-item, .circle > .item-header";

    const svgElement = (name, attributes = {}) => {
        const element = document.createElementNS("http://www.w3.org/2000/svg", name);
        Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
        return element;
    };

    // Hides elements until they fade up. Their own CSS transitions (some have
    // `transition: all`) are switched off meanwhile, so they don't drag behind GSAP.
    const hide = (elements) => {
        elements.forEach((element) => (element.style.transition = "none"));
        gsap.set(elements, { opacity: 0 });
    };

    // Fades hidden elements up, one after another. The inline styles are cleared at
    // the end, so the elements' own CSS (hover transforms and the like) takes over again.
    const fadeUp = (elements, delay, stagger) => gsap.fromTo(elements,
        { opacity: 0, y: RISE },
        {
            opacity: 1,
            y: 0,
            duration: motion(FADE),
            delay: motion(delay),
            stagger,
            ease: "power4.out",
            clearProps: "opacity,transform,transition",
        });

    // The stagger for things that come into view together, capped so a fast scroll
    // doesn't leave a long queue of blank blocks.
    const queue = (i) => motion(Math.min(i, 4) * STAGGER);

    document.querySelectorAll("[data-flow]").forEach((content) => {
        const section = content.closest(".section");
        if (!section) return;

        const svg = svgElement("svg", { class: "flow", "aria-hidden": "true" });
        content.prepend(svg);
        content.classList.add("has-flow");

        // Where a trigger fires: when the element's `edge` passes `fraction` of the way
        // down the card. Blocks the scroll can't bring that high fire just before the
        // end of it instead. Unlike clamp(), this doesn't hold back blocks that are
        // already in view at the top: their start stays before 0, so they fire on load.
        const when = (edge, fraction) => (self) => {
            const scroller = section.getBoundingClientRect();
            const y = self.trigger.getBoundingClientRect()[edge] - scroller.top + section.scrollTop;
            return Math.min(y - section.clientHeight * fraction, ScrollTrigger.maxScroll(section) - 1);
        };

        // Things come into view when their top passes 70% down the card.
        const START = when("top", 0.7);

        // Runs `enter` (with the elements that arrived together) as elements come
        // into view, once. With reduced motion, straight away.
        const whenInView = (elements, enter, start = START) => {
            if (!elements.length) return;
            if (reduced.matches) return enter(elements);
            ScrollTrigger.batch(elements, { scroller: section, start, once: true, onEnter: enter });
        };

        const lines = new Map();     // each block's undrawn lines, remade on every build
        const started = new WeakMap(); // when each block's lines started drawing in (ms)
        let scrubs = [];             // the timeline's scroll-driven lines

        // Rebuilds the lines when the layout changes, at most once a frame, and has
        // ScrollTrigger measure the blocks again.
        let ticking = false;
        const request = () => {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(() => {
                ticking = false;
                build();
                ScrollTrigger.refresh();
            });
        };

        // Where an element sits inside the content. offsetTop ignores transforms, so
        // blocks that are still animating in are measured where they will end up.
        const place = (element) => {
            let x = 0, y = 0;
            for (let node = element; node && node !== content; node = node.offsetParent) {
                x += node.offsetLeft;
                y += node.offsetTop;
            }
            return { x, y, width: element.offsetWidth, height: element.offsetHeight };
        };

        // Adds one undrawn path of the given length.
        const path = (d, length) => {
            if (length < 1) return null;

            const element = svgElement("path", { d });
            gsap.set(element, { strokeDasharray: `${length} ${length}`, strokeDashoffset: length });
            svg.append(element);
            return element;
        };

        // Adds one undrawn straight-edged line through the points.
        const stroke = (points) => {
            const length = points.slice(1).reduce((sum, [x, y], i) =>
                sum + Math.abs(x - points[i][0]) + Math.abs(y - points[i][1]), 0);
            return path("M" + points.map((p) => p.join(" ")).join(" L"), length);
        };

        // Draws a block's lines in, `delay` seconds from now. A negative delay picks up
        // a drawing that is already under way, partway through.
        const drawIn = (element, delay) => {
            const first = !started.has(element);
            if (first) started.set(element, performance.now() + delay * 1000);

            // A circle's items fade in one after another, clockwise from the top, as its
            // ring starts drawing, without waiting for the ring to finish.
            if (first && element.matches(".circle-orbit")) {
                fadeUp([...element.querySelectorAll(".circle-item")], Math.max(delay, 0), motion(STAGGER));
            }

            // Not measured yet: the next build draws it in.
            const parts = lines.get(element);
            if (!parts) return;

            // A finished card gets its real border back, so its rounded hover still works,
            // and the rebuild leaves out its drawn lines.
            const done = element.matches(".grid-item")
                ? () => {
                    element.classList.add("is-drawn");
                    request();
                }
                : null;

            if (!parts.length) return done?.();

            gsap.to(parts, {
                strokeDashoffset: 0,
                duration: motion(DRAW),
                delay,
                ease: "power2.inOut",
                onComplete: done,
            });
        };

        // Makes the lines to fit the blocks as they are laid out now.
        const build = () => {
            if (!content.clientWidth || !content.clientHeight) return;

            gsap.killTweensOf([...svg.children]);
            scrubs.forEach((tween) => tween.scrollTrigger?.kill());
            scrubs = [];
            svg.replaceChildren();
            lines.clear();

            // A horizontal rule growing from the middle of a block towards both ends.
            // On narrow screens it grows from the left.
            const rule = (box, y) => {
                const start = narrow.matches ? box.x : box.x + box.width / 2;
                return [box.x, box.x + box.width].map((to) => stroke([[start, y], [to, y]]));
            };

            content.querySelectorAll(".flex-column-item").forEach((element) => {
                if (!element.querySelector(":scope > .text-style-quote")) return;
                const box = place(element);
                lines.set(element, [
                    ...rule(box, box.y + 0.5),
                    ...rule(box, box.y + box.height - 0.5),
                ]);
            });

            // Circle rings: two halves from the top, round both sides, meeting at the bottom.
            content.querySelectorAll(".circle-orbit").forEach((element) => {
                const box = place(element);
                const r = box.width / 2 - 0.5;
                const cx = box.x + box.width / 2;
                const top = box.y + 0.5;
                const bottom = top + 2 * r;

                lines.set(element, [0, 1].map((sweep) => path(
                    `M${cx} ${top} A${r} ${r} 0 0 ${sweep} ${cx} ${bottom}`, Math.PI * r)));
            });

            // Card borders: from the middle of the top edge, round both ways, meeting at the bottom.
            content.querySelectorAll(".grid-item").forEach((element) => {
                if (element.classList.contains("is-drawn")) return;
                const box = place(element);
                const left = box.x + 0.5;
                const right = box.x + box.width - 0.5;
                const top = box.y + 0.5;
                const bottom = box.y + box.height - 0.5;
                const start = (left + right) / 2;

                lines.set(element, [
                    stroke([[start, top], [left, top], [left, bottom], [start, bottom]]),
                    stroke([[start, top], [right, top], [right, bottom], [start, bottom]]),
                ]);
            });

            lines.forEach((parts, element) => lines.set(element, parts.filter(Boolean)));

            // The timeline's line follows the scroll, its tip 70% down the card, and
            // reaches the bottom by the end of the scroll at the latest.
            content.querySelectorAll(".timeline-track").forEach((element) => {
                const box = place(element);
                const line = parseFloat(getComputedStyle(element.querySelector(".timeline-line")).left);
                const x = Math.round(box.x + line) + 0.5;
                const top = box.y + 0.5;

                const item = stroke([[x, top], [x, top + box.height - 1]]);
                if (!item) return;
                if (reduced.matches) return gsap.set(item, { strokeDashoffset: 0 });

                scrubs.push(gsap.to(item, {
                    strokeDashoffset: 0,
                    ease: "none",
                    scrollTrigger: {
                        trigger: element,
                        scroller: section,
                        start: START,
                        end: "clamp(bottom 70%)",
                        scrub: 0.3,
                    },
                }));
            });

            // Blocks that had already started carry on where they were.
            const now = performance.now();
            lines.forEach((parts, element) => {
                if (started.has(element)) drawIn(element, (started.get(element) - now) / 1000);
            });
        };

        // Blocks fade up as they come into view.
        const faders = [...content.querySelectorAll(REVEAL)];
        hide(faders);
        whenInView(faders, (batch) => fadeUp(batch, 0, queue));

        // A timeline date's dot pops in as the timeline reaches it, and back out above it.
        content.querySelectorAll(".timeline-date").forEach((date) => {
            if (reduced.matches) return;
            gsap.set(date, { "--dot": 0 });
            const dot = (value, ease) => gsap.to(date, {
                "--dot": value,
                duration: motion(0.4),
                ease,
                overwrite: "auto",
            });
            ScrollTrigger.create({
                trigger: date,
                scroller: section,
                start: START,
                onEnter: () => dot(1, "back.out(1.7)"),
                onLeaveBack: () => dot(0, "power2.out"),
            });
        });

        // Circle items stay hidden until their ring starts drawing (see drawIn).
        const dots = [...content.querySelectorAll(".circle-item")];
        if (dots.length) hide(dots);

        build();

        // The quotes, rings and cards draw their lines in as they come into view.
        const drawn = [...content.querySelectorAll(".flex-column-item, .circle-orbit, .grid-item")]
            .filter((element) => !element.matches(".flex-column-item")
                || element.querySelector(":scope > .text-style-quote"));
        whenInView(drawn, (batch) => batch.forEach((element, i) => drawIn(element, queue(i))));

        window.addEventListener("resize", request);
        document.fonts.ready.then(request);
        // Covers images loading and anything else that moves the blocks.
        new ResizeObserver(request).observe(content);
    });
};

const handleInfo = () => {
    const button = document.getElementById("info-button");
    const main = document.querySelector(".main");
    const info = document.getElementById("info");
    const header = document.querySelector(".header");
    if (!button || !main || !info) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let open = false;


    button.addEventListener("click", (e) => {
        e.preventDefault();
        open = !open;
        button.setAttribute("aria-expanded", open);
        if (open) button.setAttribute("aria-label", "Close");
        else button.removeAttribute("aria-label");
        // header.classList.toggle("info-open", open);
        if (open) {
            info.style.opacity = "1";
            header.classList.add("info-open");
            document.body.classList.add("info-open");
        }

        gsap.to(main, {
            yPercent: open ? -100 : 0,
            duration: reduced ? 0 : 0.8,
            ease: "power3.inOut",
            overwrite: true,
            onComplete: () => {
                if (open) return;
                info.style.opacity = "0";
                header.classList.remove("info-open");
                document.body.classList.remove("info-open");
            }
        });
    });
};

// The Rehearsal Room's intro box: "Start" fades it out, uncovering the room. Once it's
// closed, any [data-action='reopen-info'] button brings it back: the "?" in the bottom nav
// (snippets/header.php), which only shows while the room is open and the box is closed,
// and the empty-collection message (snippets/rehearsal-room.php), which is always there.
const handleIntroBox = () => {
    const room = document.querySelector(".rehearsal-room");
    const box = room?.querySelector(".box-item");
    const start = box?.querySelector("[data-action='start']");
    if (!start) return;

    const reopenButtons = [...document.querySelectorAll("button[data-action='reopen-info']")];
    // The nav "?" lives outside the room and is shown/hidden; buttons inside the room aren't.
    const navReopen = reopenButtons.find((button) => !room.contains(button));

    const duration = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 0.4;

    const updateReopen = () => {
        if (!navReopen) return;
        // Not while the room is closing (it keeps .current until its animation ends).
        const show = box.hidden && room.classList.contains("current")
            && document.querySelector(".main")?.classList.contains("is-revealing");
        if (show === !navReopen.hidden) return;
        navReopen.hidden = !show;
        if (show) gsap.fromTo(navReopen, { opacity: 0 }, { opacity: 1, duration: duration(), ease: "power2.out" });
    };

    start.addEventListener("click", () => {
        // On the session's first visit this also closes the room (see handleSections).
        document.dispatchEvent(new CustomEvent("introstart"));
        gsap.to(box, {
            opacity: 0,
            duration: duration(),
            ease: "power2.out",
            overwrite: true,
            onComplete: () => {
                box.hidden = true;
                updateReopen();
            },
        });
    });

    const reopen = () => {
        if (!box.hidden) return;
        box.hidden = false;
        if (navReopen) navReopen.hidden = true;
        gsap.fromTo(box, { opacity: 0 }, { opacity: 1, duration: duration(), ease: "power2.out", overwrite: true });
        start.focus({ preventScroll: true });
    };

    reopenButtons.forEach((button) => button.addEventListener("click", reopen));

    // Once anything is collected the instructions have done their job: the box steps
    // aside and only the "?" is left to bring it back. Watching the list catches both
    // cards restored on load and ones collected later.
    const container = room.querySelector("#collection-container");
    const hideBox = () => {
        if (box.hidden) return;
        gsap.killTweensOf(box);
        box.hidden = true;
        gsap.set(box, { clearProps: "opacity" });
        updateReopen();
    };
    if (container) {
        // Count rather than look at added nodes: reordering a card by dragging
        // re-inserts it, which isn't a new card.
        const count = () => container.querySelectorAll(".collection-item").length;
        let cards = count();
        if (cards) hideBox();
        new MutationObserver(() => {
            const now = count();
            if (now > cards) hideBox();
            cards = now;
        }).observe(container, { childList: true });
    }

    document.addEventListener("sectionchange", updateReopen);
};

const backgroundParallax = () => {
    // Respect users who prefer reduced motion — skip the effect entirely.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const root = document.documentElement;
    const range = 50; // max shift in px, in each direction
    let tx = 0, ty = 0; // target offset (-0.5..0.5 from center)
    let cx = 0, cy = 0; // current, eased offset
    let rafId = null;

    const tick = () => {
        // Ease the current offset toward the cursor for a gentle, gooey follow.
        cx += (tx - cx) * 0.05;
        cy += (ty - cy) * 0.05;
        root.style.setProperty("--bg-px", `${(cx * range).toFixed(2)}px`);
        root.style.setProperty("--bg-py", `${(cy * range).toFixed(2)}px`);

        // Keep ticking until we've essentially caught up, then idle.
        if (Math.abs(tx - cx) > 0.0005 || Math.abs(ty - cy) > 0.0005) {
            rafId = requestAnimationFrame(tick);
        } else {
            rafId = null;
        }
    };

    window.addEventListener("mousemove", (e) => {
        tx = e.clientX / window.innerWidth - 0.5;
        ty = e.clientY / window.innerHeight - 0.5;
        if (rafId === null) rafId = requestAnimationFrame(tick);
    });
};

// Media galleries (site/snippets/blocks/media-gallery.php): the hover box is kept inside
// the content column, and a click opens every item in a horizontally scrolling lightbox.
const handleMediaGalleries = () => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    document.querySelectorAll("[data-media-gallery]").forEach((gallery) => {
        const dialog = gallery.querySelector(".media-lightbox");
        const track = dialog.querySelector(".media-lightbox-track");
        const slides = [...track.children];
        const count = dialog.querySelector(".media-lightbox-count");
        let current = 0;
        // While go() is scrolling, it already knows where it's heading.
        let steering = false;
        let steerTimer = 0;

        // The box is centred under its thumbnail; near the edges of the column it is
        // nudged inwards so it never pokes out of the card. Measured from the item,
        // not the box, so the box's own transition can't skew the numbers.
        gallery.querySelectorAll(".media-gallery-item").forEach((item) => {
            const box = item.querySelector(".media-gallery-box");
            if (!box) return;

            item.addEventListener("pointerenter", () => {
                const bounds = (gallery.closest(".section-content") || gallery).getBoundingClientRect();
                const rect = item.getBoundingClientRect();
                const left = rect.left + rect.width / 2 - box.offsetWidth / 2;
                const right = left + box.offsetWidth;
                const shift = Math.max(bounds.left - left, 0) + Math.min(bounds.right - right, 0);
                item.style.setProperty("--box-shift", `${shift}px`);
            });
        });

        // Which slide sits nearest the middle of the track.
        const nearest = () => {
            const middle = track.scrollLeft + track.clientWidth / 2;
            let best = 0;
            slides.forEach((slide, i) => {
                const centre = slide.offsetLeft + slide.offsetWidth / 2;
                const bestCentre = slides[best].offsetLeft + slides[best].offsetWidth / 2;
                if (Math.abs(centre - middle) < Math.abs(bestCentre - middle)) best = i;
            });
            return best;
        };

        // Only the slide in view may keep playing.
        const pauseOthers = () => {
            slides.forEach((slide, i) => {
                if (i !== current) slide.querySelector("video")?.pause();
            });
        };

        const sync = () => {
            if (steering) return;
            current = nearest();
            if (count) count.textContent = `${current + 1} / ${slides.length}`;
            pauseOthers();
        };

        const go = (index, smooth = true) => {
            current = Math.min(Math.max(index, 0), slides.length - 1);
            const slide = slides[current];
            steering = true;
            clearTimeout(steerTimer);
            // scrollend isn't everywhere yet, so a timer lets go as well.
            steerTimer = setTimeout(() => { steering = false; }, 700);
            track.scrollTo({
                left: slide.offsetLeft - (track.clientWidth - slide.offsetWidth) / 2,
                behavior: smooth && !reduced.matches ? "smooth" : "instant",
            });
            if (count) count.textContent = `${current + 1} / ${slides.length}`;
            pauseOthers();
        };

        gallery.querySelectorAll("[data-index]").forEach((thumb) => {
            thumb.addEventListener("click", () => {
                dialog.showModal();
                go(Number(thumb.dataset.index), false);
            });
        });

        dialog.querySelector("[data-action='prev']").addEventListener("click", () => go(current - 1));
        dialog.querySelector("[data-action='next']").addEventListener("click", () => go(current + 1));
        dialog.querySelector("[data-action='close']").addEventListener("click", () => dialog.close());

        // Escape is handled by the dialog itself; the arrows step through the slides,
        // unless a video's seek bar has focus and wants them.
        dialog.addEventListener("keydown", (event) => {
            if (event.target.matches("input")) return;
            if (event.key === "ArrowLeft") { event.preventDefault(); go(current - 1); }
            if (event.key === "ArrowRight") { event.preventDefault(); go(current + 1); }
        });

        dialog.addEventListener("close", () => {
            slides.forEach((slide) => slide.querySelector("video")?.pause());
        });

        // Scrolling by hand (trackpad, touch, scrollbar) moves the counter along.
        let frame = 0;
        track.addEventListener("scroll", () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(sync);
        }, { passive: true });
        track.addEventListener("scrollend", () => {
            steering = false;
            sync();
        });

        // A mouse wheel only scrolls vertically, so one turn of it steps one slide.
        // Sideways trackpad swipes are left to the browser.
        let wheelLocked = false;
        track.addEventListener("wheel", (event) => {
            if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
            event.preventDefault();
            if (wheelLocked || Math.abs(event.deltaY) < 4) return;
            wheelLocked = true;
            go(current + Math.sign(event.deltaY));
            setTimeout(() => { wheelLocked = false; }, 450);
        }, { passive: false });
    });
};

// Circle blocks: clicking an item copies its <template> into the panel, so the panel only
// ever holds the clicked item. The panel is a plain box over the page, not a modal: the
// section behind it keeps scrolling and stays clickable, and clicking another item swaps
// the panel's content. It sits inside the block, so it scrolls with the section. Escape,
// the close button or a click anywhere outside the panel closes it. .is-active keeps the clicked item enlarged.
const handleCircles = () => {
    document.querySelectorAll("[data-circle]").forEach((circle) => {
        const panel = circle.querySelector(".circle-panel");
        const body = panel.querySelector(".circle-panel-body");
        const items = [...circle.querySelectorAll(".circle-item")];
        const buttons = items.map((item) => item.querySelector(".circle-item-label"));
        let opener = null;

        const close = () => {
            if (!panel.open) return;
            // Focus inside the panel would be lost as it hides, so it goes back to the item.
            if (panel.contains(document.activeElement)) opener?.focus();
            panel.close();
        };

        buttons.forEach((button) => {
            button.addEventListener("click", () => {
                const template = button.parentElement.querySelector("template");
                body.replaceChildren(template.content.cloneNode(true));
                panel.setAttribute("aria-labelledby", body.querySelector("h3")?.id ?? "");
                buttons.forEach((other) => other.classList.toggle("is-active", other === button));
                opener = button;
                if (!panel.open) panel.show();
                // Bring the whole circle into view, so the panel and the items around it are visible.
                const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                circle.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
            });
            // The dot is only a mouse shortcut: keyboard and screen readers use the label.
            button.parentElement.querySelector(".circle-item-dot")
                .addEventListener("click", () => button.click());
        });

        panel.querySelector("[data-action='close']").addEventListener("click", close);

        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape") close();
        });

        // A click on one of this block's items swaps the content instead (see above).
        document.addEventListener("pointerdown", (event) => {
            if (panel.contains(event.target)) return;
            if (items.some((item) => item.contains(event.target))) return;
            close();
        });

        panel.addEventListener("close", () => {
            body.replaceChildren();
            buttons.forEach((button) => button.classList.remove("is-active"));
        });
    });
};

// Start as soon as the HTML is parsed, without waiting for images to download.
// Scrolling in the open Rehearsal Room spins its cursor. A CSS cursor can't be animated,
// so each step swaps in a copy of the icon rotated a bit further.
// const handleCursorSpin = async () => {
//     const room = document.querySelector(".rehearsal-room");
//     if (!room || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

//     // Same file as the resting cursor in interactive.css, found relative to this script.
//     const script = document.querySelector('script[src*="assets/js/script.js"]');
//     if (!script) return;
//     const icon = new URL("../icons/cursor-collect.svg", script.src);
//     const response = await fetch(icon);
//     if (!response.ok) return;
//     const svg = await response.text();

//     const STEP = 5; // degrees per frame of the spin
//     const frames = new Map();
//     const frame = (angle) => {
//         if (!frames.has(angle)) {
//             const rotated = svg.replace("<path ", `<path transform="rotate(${angle} 15 15)" `);
//             frames.set(angle, `url("data:image/svg+xml,${encodeURIComponent(rotated)}") 15 15`);
//         }
//         return frames.get(angle);
//     };

//     let angle = 0;
//     room.addEventListener("wheel", (event) => {
//         // Scrolling down turns it clockwise, up anticlockwise; harder scrolls turn faster.
//         angle += Math.max(-30, Math.min(30, event.deltaY * 0.3));
//         const snapped = ((Math.round(angle / STEP) * STEP) % 360 + 360) % 360;
//         room.style.setProperty("--room-cursor", frame(snapped));
//     }, { passive: true });
// };

document.addEventListener("DOMContentLoaded", () => {
    history.scrollRestoration = "manual";
    documentHeight();
    revealPage();
    handleSections();
    handleCollection();
    handleVideoPlayers();
    handleAudioTables();
    handleMediaGalleries();
    handleCircles();
    handleFlow();
    handleInfo();
    handleIntroBox();
});

window.addEventListener("resize", () => {
    documentHeight();
});