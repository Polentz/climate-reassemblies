<?php /** @var Kirby\Cms\Block $block — videos, always in 3 columns */ ?>
<div class="grid columns-3">
    <?php snippet('origin-tag', ['block' => $block]) ?>
    <?php foreach ($block->videos()->toBlocks() as $video): ?>
        <?= $video ?>
    <?php endforeach ?>
</div>
