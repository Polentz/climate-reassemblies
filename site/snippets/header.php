<header class="header">
    <h1 id="line" aria-label="<?= $site->title()->esc('attr') ?>"><?= $site->title()->esc() ?></h1>
</header>
<nav class="nav" aria-label="Main navigation">
    <button class="button nav-button" type="button" data-action="reopen-info"
        aria-label="Show how the Rehearsal Room works" hidden>?</button>
    <?php foreach ($site->children()->listed() as $item): ?>
        <a class="button nav-button<?= $item->isOpen() ? ' is-active' : '' ?>" href="<?= $item->url() ?>" <?= $item->isOpen() ? 'aria-current="page"' : '' ?>
            data-page-link>
            <?= $item->title()->esc() ?>
        </a>
    <?php endforeach ?>
</nav>