<footer class="footer header-nav" aria-label="Links and info">
    <!-- <?php foreach ($site->navLinks()->toStructure() as $link): ?>
        <a class="header-link" href="<?= $link->url()->esc('attr') ?>" target="_blank"
            rel="noopener"><?= $link->label()->esc() ?></a>
    <?php endforeach ?>-->
    <a id="info-button" class="header-link js-href" href="#info" aria-expanded="false">
        <span class="info-label">Rehearsal Room</span>
        <!-- <svg class="info-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M4 4L20 20M20 4L4 20" />
        </svg> -->
        <svg class="info-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 22 22">
            <path
                d="M20.9,18.2c1.7,1.7,1.1,2.7.6,3.2-.3.3-.7.5-1.2.5-.6,0-1.3-.4-2.1-1.1-.5-.5-5.2-6.2-7.2-8.8h0c-2.1,2.6-6.7,8.3-7.2,8.8-.7.7-1.4,1.1-2.1,1.1s-.8-.2-1.2-.5C0,21-.1,20.3.1,19.6c.2-.4.5-.9,1-1.4.5-.5,6.2-5.2,8.8-7.2h0C7.3,8.9,1.6,4.3,1.1,3.7c-.5-.5-.8-.9-1-1.4C-.1,1.7,0,1,.5.5,1.3-.3,2.5-.1,3.7,1.1c.5.5,5.2,6.2,7.2,8.8h0c2.1-2.6,6.7-8.3,7.2-8.8,1.2-1.2,2.4-1.4,3.2-.6s1.1,1.6-.6,3.2c-.5.5-6.2,5.2-8.8,7.2h0c2.6,2,8.3,6.7,8.8,7.2Z" />
        </svg>
    </a>
</footer>