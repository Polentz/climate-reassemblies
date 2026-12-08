<?php /** @var Kirby\Cms\Block $block — bordered box inside a card grid */ ?>
<div class="grid-item"<?= collectAttr($block) ?>>
    <h3 class="text-style-h3"><?= $block->heading() ?></h3>
    <?php if ($block->body()->isNotEmpty()): ?>
    <?= retag($block->body()->value(), 'p', 'text-style-p') ?>
    <?php endif ?>
    <?php if (isCollectable($block)) snippet('collect-button') ?>
</div>
