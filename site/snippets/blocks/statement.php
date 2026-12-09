<div class="flex-column-item" <?= collectAttr($block) ?>>
    <?php if ($block->title()->isNotEmpty()): ?>
        <?= retag($block->title()->value(), 'h2', 'text-style-h2') ?>
    <?php endif ?>
    <?= retag($block->lead()->value(), 'h3', 'text-style-h3') ?>
    <?php if ($block->body()->isNotEmpty()): ?>
            <?= retag($block->body()->value(), 'p', 'text-style-p') ?>
    <?php endif ?>
    <?php if (isCollectable($block))
        snippet('collect-button') ?>
        </div>