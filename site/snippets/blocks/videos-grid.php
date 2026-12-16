<?php /** @var Kirby\Cms\Block $block — videos in 1, 2 or 3 (default) columns */ ?>
<div class="grid columns-<?= $block->columns()->or('3')->esc('attr') ?>">
    <?php snippet('origin-tag', ['block' => $block]) ?>
    <?php foreach ($block->videos()->toBlocks() as $video): ?>
        <?= $video ?>
    <?php endforeach ?>
</div>
