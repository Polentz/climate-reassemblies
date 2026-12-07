<header class="header">
    <h1 id="line" aria-label="<?= $site->title()->esc('attr') ?>"><?= $site->title()->esc() ?></h1>
    <nav class="header-nav" aria-label="Pages">
        <?php foreach ($site->children()->listed() as $item): ?>
            <a class="header-link" href="<?= $item->url() ?>" <?= $item->isOpen() ? 'aria-current="page"' : '' ?>
                data-page-link><?= $item->title()->esc() ?></a>
        <?php endforeach ?>
    </nav>
</header>

<nav class="nav" aria-label="Links and info">
    <?php foreach ($site->navLinks()->toStructure() as $link): ?>
        <a class="button nav-button" href="<?= $link->url()->esc('attr') ?>" target="_blank"
            rel="noopener"><?= $link->label()->esc() ?></a>
    <?php endforeach ?>
    <a id="info-button" class="button nav-button js-href" href="#info" aria-expanded="false">
        <span class="info-label">Info</span>
        <svg class="info-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M4 4L20 20M20 4L4 20" />
        </svg>
    </a>
</nav>