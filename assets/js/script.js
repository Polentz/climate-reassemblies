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

    measure();
    layout(sections.find((s) => s.classList.contains("current")) || sections[0], false);

    document.querySelector(".main").addEventListener("click", (e) => {
        const wrapper = e.target.closest(".section-nav-wrapper");
        if (wrapper) activate(wrapper.closest(".section"));
    });

    // Re-measure in case the tab width changed (e.g. root font size).
    window.addEventListener("resize", () => {
        measure();
        layout(document.querySelector(".section.current") || sections[0], false);
    });
};

const handleCollection = async () => {
    const EXCERPT_LENGTH = 300;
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

    const excerpt = (text, limit = EXCERPT_LENGTH) => {
        const clean = text.replace(/\s+/g, " ").trim();
        if (clean.length <= limit) return clean;
        const cut = clean.slice(0, limit);
        // Back up to the last space so the excerpt never ends mid-word.
        return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
    };

    const container = document.querySelector("#collection-container");
    const template = document.querySelector("#collection-item-template");
    if (!container || !template) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const plainText = (el) => el.textContent.replace(/\s+/g, " ").trim();

    // Marks an item's header as the thing you click to reveal the rest of it. The CSS
    // hangs the pointer cursor and the arrow rotation off aria-expanded, so an item
    // with nothing to reveal never gets this and stays inert.
    const enableToggle = (item) => {
        const toggle = item.querySelector(".interactive-item");
        toggle.setAttribute("role", "button");
        toggle.setAttribute("tabindex", "0");
        toggle.setAttribute("aria-expanded", "false");
    };

    // A collected text item shows a 500-character excerpt and stashes both versions,
    // so clicking its header can swap between them. Copy that already fits gets no toggle.
    const fillText = (source, content, item) => {
        const blocks = [...source.querySelectorAll("h3, p, blockquote")]
            .filter((el) => !el.closest(".interactive-item"))
            // A quotation's attribution is a <p> nested in the blockquote. The blockquote
            // brings it along, so picking it up on its own would print it twice.
            .filter((el) => el.tagName === "BLOCKQUOTE" || !el.closest("blockquote"))
            .filter((el) => plainText(el));

        // Quotes keep their own markup so they still read as quotes in the collection;
        // everything else is flattened to a paragraph.
        const full = blocks
            .map((el) => (el.tagName === "BLOCKQUOTE" ? el.outerHTML : `<p class="text-style-p">${plainText(el)}</p>`))
            .join("");

        const text = blocks.map(plainText).join(" ");
        if (text.length <= EXCERPT_LENGTH) {
            content.innerHTML = full;
            return;
        }

        const short = `<p class="text-style-p">${excerpt(text)}</p>`;
        content.innerHTML = short;
        content.dataset.full = full;
        content.dataset.excerpt = short;

        enableToggle(item);
    };

    const fillMedia = (source, media, content, item, page) => {
        enableToggle(item);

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

        const caption = source.querySelector("figcaption")?.textContent.trim();
        if (!caption) return;

        const figcaption = document.createElement("p");
        figcaption.className = "collection-caption text-style-caption";
        figcaption.textContent = caption;
        figcaption.hidden = true;
        content.append(figcaption);
    };

    const collect = (source, page) => {
        const item = template.content.firstElementChild.cloneNode(true);
        const { type = "", category = "" } = source.dataset;

        item.dataset.id = source.dataset.id;
        item.dataset.page = page;
        item.dataset.type = type;
        item.querySelector("[data-label='category']").textContent = category;
        item.querySelector("[data-label='type']").textContent = type;

        const content = item.querySelector(".collection-content");
        const media = source.querySelector("img, video");
        if (media) {
            fillMedia(source, media, content, item, page);
        } else {
            fillText(source, content, item);
        };

        container.append(item);
        return item;
    };

    const revealItem = (item) => {
        if (reduced) return;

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

    const growThumbnail = (content, expanded) => {
        const thumbnail = content.querySelector(".collection-thumbnail");
        const caption = content.querySelector(".collection-caption");

        if (caption && (expanded || reduced)) caption.hidden = !expanded;
        if (reduced) return;
        if (!caption) return;

        if (expanded) {
            gsap.fromTo(caption,
                { opacity: 0, y: 10 },
                { opacity: 1, y: 0, duration: 0.4, delay: 0.25, ease: "power2.out", clearProps: "all" });
        } else {
            gsap.to(caption, {
                opacity: 0,
                y: 10,
                duration: 0.25,
                ease: "power2.in",
                onComplete: () => {
                    caption.hidden = true;
                    gsap.set(caption, { clearProps: "all" });
                },
            });
        };
    };

    const growContent = (content, expanded) => {
        content.innerHTML = expanded ? content.dataset.full : content.dataset.excerpt;
        if (reduced) return;
        gsap.set(content, { height: "auto" });
    };

    const toggleItem = (item) => {
        const toggle = item.querySelector(".interactive-item");
        // Only items that were given a toggle have something to reveal.
        if (toggle.getAttribute("aria-expanded") === null) return;

        const content = item.querySelector(".collection-content");
        const expanded = item.classList.toggle("expanded");
        toggle.setAttribute("aria-expanded", String(expanded));

        if (content.querySelector(".collection-thumbnail")) {
            growThumbnail(content, expanded);
        } else {
            growContent(content, expanded);
        }
    };

    container.addEventListener("click", (e) => {
        const toggle = e.target.closest(".interactive-item");
        if (toggle) toggleItem(toggle.closest(".collection-item"));
    });

    container.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        const toggle = e.target.closest(".interactive-item");
        if (!toggle) return;
        e.preventDefault(); // Space would otherwise scroll the card.
        toggleItem(toggle.closest(".collection-item"));
    });

    const markCollected = (source) => {
        source.dataset.collected = "true";
        const button = source.querySelector("[data-action='add-to-collection']");
        if (button) button.textContent = "Collected";
        if (button) button.style.pointerEvents = "none";
        if (button) button.classList.add("collected");
    };

    // Hand the source back: its asterisk can collect it again.
    const releaseSource = (id) => {
        const source = sourceOf(id);
        if (!source) return;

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
            collect(source, entry.page);
            return true;
        });

        writeStore(kept);
    };

    await restore();

    // Storage holds the running order, so re-read it off the DOM whenever that changes.
    // Every collected item has a card here now, so the DOM is the order, in full.
    const saveOrder = () => {
        const entries = [...container.children]
            .map((item) => ({ id: item.dataset.id, page: item.dataset.page }));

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

// `scope` lets a single, freshly-built player (e.g. a collected card) be wired up
// on its own, rather than only the ones present on the page at load.
const handleVideoPlayers = (scope = document) => {
    const players = scope.matches?.(".video-player")
        ? [scope]
        : [...scope.querySelectorAll(".video-player")];
    if (!players.length) return;

    const clock = (seconds) => {
        // Duration is NaN until the browser has read the file's metadata.
        if (!Number.isFinite(seconds)) return "0:00";
        const minutes = Math.floor(seconds / 60);
        const rest = Math.floor(seconds % 60);
        return `${minutes}:${String(rest).padStart(2, "0")}`;
    };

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

// A spine down the middle of the page that draws itself as the card scrolls. Rules and
// card borders branch out from it as it reaches them, and it breaks around any text
// that sits across the middle. On narrow screens it runs down the left.
const handleFlow = () => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const narrow = window.matchMedia("(max-width: 900px)");

    const TIP = 0.7;    // how far down the window the head of the spine sits
    const BRANCH = 240; // scroll distance it takes a rule to grow out
    const CLEAR = 16;   // breathing room where the spine stops short of text
    const MARGIN = 16;  // on narrow screens, distance between the content and the spine
    const RISE = 32;    // how far above the content the spine starts
    const STAGGER = 0.1; // seconds between elements that fade in together

    // What fades in as the head reaches it. Cards keep their box, which the line
    // draws, and fade in what is inside.
    const REVEAL = ".flex-column-item, .grid-item > *, .gallery-item, .list-item, "
        + ".timeline > .text-style-h2, .timeline-row, .timeline-footer";

    const svgElement = (name, attributes = {}) => {
        const element = document.createElementNS("http://www.w3.org/2000/svg", name);
        Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
        return element;
    };

    const clamp = (value, min = 0, max = 1) => Math.min(Math.max(value, min), max);

    document.querySelectorAll("[data-flow]").forEach((content) => {
        const section = content.closest(".section");
        if (!section) return;

        const svg = svgElement("svg", { class: "flow", "aria-hidden": "true" });
        content.prepend(svg);
        content.classList.add("has-flow");

        // Elements still waiting to fade in. Once shown, they stay.
        let hidden = [...content.querySelectorAll(REVEAL)].map((element) => {
            element.classList.add("reveal");
            return { element, y: 0 };
        });

        let strokes = []; // every line: its path, and the stretch of scrolling that draws it
        let cards = [];
        let dates = [];
        let end = 0;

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

        // Whether any of an element's text lies across the vertical line at x.
        const textCrosses = (element, x) => {
            const offset = place(element).x - element.getBoundingClientRect().left;
            const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
            const range = document.createRange();
            while (walker.nextNode()) {
                if (!walker.currentNode.textContent.trim()) continue;
                range.selectNodeContents(walker.currentNode);
                const crosses = [...range.getClientRects()]
                    .some((r) => r.left + offset < x + CLEAR && r.right + offset > x - CLEAR);
                if (crosses) return true;
            }
            return false;
        };

        // Adds one line through the points, drawn while the head goes from `from` to `to`.
        const stroke = (points, from, to) => {
            const length = points.slice(1).reduce((sum, [x, y], i) =>
                sum + Math.abs(x - points[i][0]) + Math.abs(y - points[i][1]), 0);
            if (length < 1) return null;

            const path = svgElement("path", { d: "M" + points.map((p) => p.join(" ")).join(" L") });
            path.style.strokeDasharray = `${length} ${length}`;
            path.style.strokeDashoffset = length;
            svg.append(path);

            const item = { path, length, from, to };
            strokes.push(item);
            end = Math.max(end, to);
            return item;
        };

        const build = () => {
            const width = content.clientWidth;
            const height = content.clientHeight;
            if (!width || !height) return;

            svg.replaceChildren();
            strokes = [];
            end = height;

            const spine = narrow.matches ? -MARGIN + 0.5 : Math.round(width / 2) + 0.5;
            const gaps = [];   // stretches the spine skips
            const detours = []; // stretches where it runs at another x

            // A horizontal rule growing out from x towards both ends of a block.
            const rule = (x, box, y) => {
                [box.x, box.x + box.width].forEach((to) => {
                    // On narrow screens the spine is left of the block, so one branch does it.
                    if (narrow.matches && to === box.x) return;
                    stroke([[x, y], [to, y]], y, y + BRANCH);
                });
            };

            content.querySelectorAll(".flex-column-item, .timeline-footer").forEach((element) => {
                const box = place(element);
                if (!box.height) return;

                if (element.querySelector(":scope > .text-style-quote")) {
                    const top = box.y + 0.5;
                    const bottom = box.y + box.height - 0.5;
                    rule(spine, box, top);
                    rule(spine, box, bottom);
                    if (!narrow.matches) gaps.push([top, bottom]);
                } else if (textCrosses(element, spine)) {
                    gaps.push([box.y - CLEAR, box.y + box.height + CLEAR]);
                }
            });

            content.querySelectorAll(".timeline-track").forEach((element) => {
                const box = place(element);
                const top = box.y + 0.5;
                const bottom = box.y + box.height - 0.5;
                const line = parseFloat(getComputedStyle(element.querySelector(".timeline-line")).left);
                const x = Math.round(box.x + line) + 0.5;

                rule(spine, box, top);
                rule(spine, box, bottom);

                // On narrow screens the timeline's line is just inside the block.
                if (x !== spine) {
                    gaps.push([top, bottom]);
                    detours.push([x, top, bottom]);
                }
            });

            // Card borders: from the point of the top edge nearest the spine, round both
            // ways, finishing together as the head passes the bottom of the card.
            cards = [...content.querySelectorAll(".grid-item")].map((element) => {
                const box = place(element);
                const left = box.x + 0.5;
                const right = box.x + box.width - 0.5;
                const top = box.y + 0.5;
                const bottom = box.y + box.height - 0.5;
                const start = clamp(spine, left, right);
                const to = top + Math.max(box.height, BRANCH);

                const parts = [
                    stroke([[start, top], [left, top], [left, bottom], [start, bottom]], top, to),
                    stroke([[start, top], [right, top], [right, bottom], [start, bottom]], top, to),
                ];
                if (Math.abs(start - spine) > 1) parts.push(stroke([[spine, top], [start, top]], top, to));

                return { element, parts: parts.filter(Boolean) };
            });

            // The spine itself: everything from the top down, minus the gaps.
            let y = -RISE;
            gaps.sort((a, b) => a[0] - b[0]).forEach(([from, to]) => {
                if (from > y) stroke([[spine, y], [spine, from]], y, from);
                y = Math.max(y, to);
            });
            if (height > y) stroke([[spine, y], [spine, height]], y, height);
            detours.forEach(([x, from, to]) => stroke([[x, from], [x, to]], from, to));

            svg.append(svgElement("circle", { cx: spine, cy: -RISE, r: 6 }));

            dates = [...content.querySelectorAll(".timeline-date")]
                .map((element) => ({ element, y: place(element).y }));

            hidden.forEach((item) => (item.y = place(item.element).y));
        };

        // How far down the content the drawing should have got.
        const target = () => {
            if (reduced.matches) return end;

            const tip = window.innerHeight * TIP - content.getBoundingClientRect().top;

            // The last blocks can't be scrolled as high as the tip, so make up the
            // difference gradually over the final stretch of scrolling.
            const remaining = Math.max(section.scrollHeight - section.clientHeight - section.scrollTop, 0);
            const short = end - (tip + remaining);
            if (short <= 0) return tip;
            return tip + short * clamp(1 - remaining / Math.max(short * 2, 1));
        };

        const draw = () => {
            const at = target();
            const progress = ({ from, to }) => (to > from ? clamp((at - from) / (to - from)) : Number(at >= to));

            strokes.forEach((item) => {
                item.path.style.strokeDashoffset = item.length * (1 - progress(item));
            });
            // A finished card gets its real border back, so its rounded hover still works.
            cards.forEach(({ element, parts }) => {
                const done = parts.every((item) => progress(item) === 1);
                element.classList.toggle("is-drawn", done);
                parts.forEach(({ path }) => (path.style.visibility = done ? "hidden" : ""));
            });
            dates.forEach(({ element, y }) => element.classList.toggle("is-pending", y > at));

            let shown = 0;
            hidden = hidden.filter(({ element, y }) => {
                if (y > at) return true;
                // Capped, so a fast scroll doesn't leave a long queue of blank blocks.
                element.style.animationDelay = `${Math.min(shown++, 4) * STAGGER}s`;
                element.classList.add("is-visible");
                return false;
            });
        };

        let ticking = false;
        let stale = true;
        const request = (rebuild) => {
            stale ||= rebuild === true;
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(() => {
                ticking = false;
                if (stale) build();
                stale = false;
                draw();
            });
        };

        section.addEventListener("scroll", () => request(), { passive: true });
        window.addEventListener("resize", () => request(true));
        reduced.addEventListener("change", () => request(true));
        document.fonts.ready.then(() => request(true));
        // Covers images loading and anything else that moves the blocks.
        new ResizeObserver(() => request(true)).observe(content);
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
        // The visible label is swapped for a × icon in CSS, so name it for screen readers.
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

// Start as soon as the HTML is parsed, without waiting for images to download.
document.addEventListener("DOMContentLoaded", () => {
    history.scrollRestoration = "manual";
    documentHeight();
    revealPage();
    handleSections();
    handleCollection();
    handleVideoPlayers();
    handleFlow();
    handleInfo();
});

window.addEventListener("resize", () => {
    documentHeight();
});