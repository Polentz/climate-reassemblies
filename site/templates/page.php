<?php
$sections = $page->children()->listed();

// One card per section page, or one fallback card when there are none,
// plus the "Collect & ReAssemble" card at the end.
$sectionCount = max($sections->count(), 1) + 1;
?>
<?php snippet('head') ?>
<?php snippet('header') ?>

<main class="main" style="--section-count: <?= $sectionCount ?>">
    <section id="<?= $page->slug() ?>-section" class="section  current" style="--tab: 0">
        <div class="section-nav-wrapper">
            <h2 class="section-nav-tab" role="tab" tabindex="0"><?= $page->title()->esc() ?></h2>
        </div>
        <div class="section-layout-wrapper">
            <div class="section-content">
                <?php foreach (groupBlocks($page->blocks()->toBlocks()) as $group): ?>
                    <?php if ($group['wrapper']): ?>
                        <div class="<?= $group['wrapper'] ?>">
                            <?php foreach ($group['blocks'] as $block): ?>
                                <?= $block ?>
                            <?php endforeach ?>
                        </div>
                    <?php else: ?>
                        <?php foreach ($group['blocks'] as $block): ?>
                            <?= $block ?>
                        <?php endforeach ?>
                    <?php endif ?>
                <?php endforeach ?>
            </div>
        </div>
    </section>

    <?php snippet('collection-section', ['tab' => $sectionCount - 1]) ?>
</main>
<?php snippet('info') ?>
<?php snippet('footer') ?>
<?php snippet('foot') ?>