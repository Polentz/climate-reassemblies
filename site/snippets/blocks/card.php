<?php /** @var Kirby\Cms\Block $block — bordered box inside a card grid */ ?>
<div class="grid-item" <?= collectAttr($block) ?>>
    <div class="grid-item-title">
        <?php if ($block->heading()->isNotEmpty()): ?>
            <span class="text-style-label"><?= $block->heading() ?></span>
        <?php endif ?>
        <?php if ($block->title()->isNotEmpty()): ?>
            <h3 class="text-style-h3"><?= $block->title() ?></h3>
        <?php endif ?>
    </div>
    <div class="grid-item-text">
        <?php if ($block->body()->isNotEmpty()): ?>
            <?= retag($block->body()->value(), 'p', 'text-style-p') ?>
        <?php endif ?>
    </div>
    <?php if (isCollectable($block))
        snippet('collect-button') ?>
    </div>