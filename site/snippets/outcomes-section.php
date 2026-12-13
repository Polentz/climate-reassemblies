<?php /** @var Kirby\Cms\Site $site — the "Film and Podcast" tab, the same on every page: filled from the site's "outcomes" field */ ?>
<section id="outcomes-section" class="section" style="--tab: 1">
    <div class="section-nav-wrapper">
        <h2 class="section-nav-tab" role="tab" tabindex="0">Film and Podcast</h2>
    </div>
    <div class="section-layout-wrapper">
        <div class="section-header">
            <h2 class="text-style-h2">Film and Podcast</h2>
        </div>
        <div class="section-content" data-flow>
            <?php foreach (groupBlocks($site->outcomes()->toBlocks()) as $group): ?>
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
