<?php /** @var Kirby\Cms\Block $block — cards in 2, 3 or 4 columns */ ?>
<div class="grid columns-<?= $block->columns()->or('4')->esc('attr') ?>">
    <?php foreach ($block->cards()->toBlocks() as $card): ?>
        <?= $card ?>
    <?php endforeach ?>
</div>
