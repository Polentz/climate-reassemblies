<header class="header">
    <h1 id="line" aria-label="<?= $site->title()->esc('attr') ?>"><?= $site->title()->esc() ?></h1>
    <!-- <nav class="header-nav" aria-label="Pages">
        <?php foreach ($site->children()->listed() as $item): ?>
            <a class="button nav-button text-style-label" href="<?= $item->url() ?>" <?= $item->isOpen() ? 'aria-current="page"' : '' ?> data-page-link>
                <?= $item->title()->esc() ?>
            </a>
        <?php endforeach ?>
    </nav> -->
</header>
<nav class="nav" aria-label="Main navigation">
    <!-- Shown in the Rehearsal Room once its intro box is closed; reopens it (see handleIntroBox()). -->
    <button class="button nav-button text-style-label" type="button" data-action="reopen-intro"
        aria-label="Show how the Rehearsal Room works" hidden>?</button>
    <?php foreach ($site->children()->listed() as $item): ?>
        <a class="button nav-button text-style-label" href="<?= $item->url() ?>" <?= $item->isOpen() ? 'aria-current="page"' : '' ?> data-page-link>
            <?= $item->title()->esc() ?>
        </a>
    <?php endforeach ?>
</nav>