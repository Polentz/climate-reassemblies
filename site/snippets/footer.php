<footer class="footer header-nav" aria-label="Links and info">
    <!-- <?php foreach ($site->navLinks()->toStructure() as $link): ?>
        <a class="header-link" href="<?= $link->url()->esc('attr') ?>" target="_blank"
            rel="noopener"><?= $link->label()->esc() ?></a>
    <?php endforeach ?>-->
    <a id="info-button" class="header-link js-href" href="#info" aria-expanded="false">
        <span class="info-label">Rehearsal Room</span>
        <svg class="info-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M4 4L20 20M20 4L4 20" />
        </svg>
    </a>
</footer>