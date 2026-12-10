<?php
$sections = $page->children()->listed();
// $sectionCount = max($sections->count(), 1) + 1;
$sectionCount = 3;
?>
<?php snippet('head') ?>
<?php snippet('header') ?>

<main class="main" style="--section-count: <?= $sectionCount ?>">
    <section id="<?= $page->slug() ?>-section" class="section current" style="--tab: 0">
        <div class="section-nav-wrapper">
            <h2 class="section-nav-tab" role="tab" tabindex="0"><?= $page->title()->esc() ?></h2>
        </div>
        <div class="section-layout-wrapper">
            <div class="section-content" data-flow>
                <?php foreach ($page->blocks()->toBlocks() as $block): ?>
                    <?= $block ?>
                <?php endforeach ?>
            </div>
        </div>
    </section>

    <?php snippet('collection-section', ['tab' => $sectionCount - 1]) ?>
    <section id="info-section" class="section" style="--tab: 3">
        <div class="section-nav-wrapper">
            <h2 class="section-nav-tab" role="tab" tabindex="0">Info</h2>
        </div>
    </section>
</main>
<?php snippet('interactive') ?>
<?php snippet('footer') ?>
<?php snippet('foot') ?>