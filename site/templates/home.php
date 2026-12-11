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
            <div class="section-header">
                <h2 class="text-style-h2">
                    <?= $page->title()->esc() ?>
                </h2>
            </div>
            <div class="section-content" data-flow>
                <?php foreach ($page->blocks()->toBlocks() as $block): ?>
                    <?= $block ?>
                <?php endforeach ?>
            </div>
        </div>
    </section>

    <section id="info-section" class="section" style="--tab: 1">
        <div class="section-nav-wrapper">
            <h2 class="section-nav-tab" role="tab" tabindex="0">Film and Podcast</h2>
        </div>
        <div class="section-layout-wrapper">
            <div class="section-header">
                <h2 class="text-style-h2">Film and Podcast</h2>
            </div>
            <div class="section-content" data-flow>
                <!-- new content code -->
            </div>
        </div>
    </section>
    <?php snippet('rehearsal-room', ['tab' => $sectionCount - 1]) ?>
</main>
<?php snippet('footer') ?>
<?php snippet('foot') ?>