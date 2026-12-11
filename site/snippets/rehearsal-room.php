<?php
/**
 * "Rehearsal Room": the last tab of the home deck. Clicked, it doesn't slide to the front
 * like the other cards: it grows from where it is to fill the window, and its own tab
 * shrinks it back (data-expand, see handleSections() in assets/js/script.js).
 * It never scrolls: the interactive line drawing (snippets/interactive.php) fills it, with
 * the intro box and the visitor's collection laid over it as a canvas: cards can be dragged
 * anywhere and stay where they are dropped. Filled in the browser by handleCollection().
 *
 * @var Kirby\Cms\Site $site
 */
?>
<section id="rehearsal-room" class="section rehearsal-room" data-expand style="--tab: 2">
    <div class="section-nav-wrapper">
        <h2 class="section-nav-tab" role="tab" tabindex="0">Rehearsal Room</h2>
    </div>
    <div class="rehearsal-room-stage">
        <?php snippet('interactive') ?>
        <div id="collection" class="rehearsal-room-collection">
            <ul id="collection-container">
                <li class="collection-empty">
                    <button class="text-style-label" type="button" data-action="reopen-info"
                        aria-label="Show how the Rehearsal Room works">
                        <?= $site->collectionEmpty()->or('Your collection is still empty')->esc() ?>
                    </button>
                </li>
            </ul>
            <?php snippet('collection-template') ?>
        </div>
    </div>
</section>