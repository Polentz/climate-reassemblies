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
    <?php foreach ($site->children()->listed()->not($site->page()) as $item): ?>
        <a class="button nav-button text-style-label" href="<?= $item->url() ?>" <?= $item->isOpen() ? 'aria-current="page"' : '' ?> data-page-link>
            <?= $item->title()->esc() ?>
        </a>
    <?php endforeach ?>
</nav>