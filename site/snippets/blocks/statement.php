<div class="flex-column-item" <?= collectAttr($block) ?>>
    <?php if ($block->title()->isNotEmpty()): ?>
        <div class="item-header">
            <?php if ($block->title()->isNotEmpty()): ?>
                <h2 class="text-style-title"><?= $block->title() ?></h2>
            <?php endif ?>
        </div>
    <?php endif ?>
    <div class="item-content">
        <?php if ($block->lead()->isNotEmpty()): ?>
            <div class="item-content-text text-style-h3">
                <?= $block->lead()->kt() ?>
            </div>
        <?php endif ?>
        <?php if ($block->body()->isNotEmpty()): ?>
            <div class="item-content-text text-style-p">
                <?= $block->body()->kt() ?>
            </div>
        <?php endif ?>
    </div>
    <?php snippet('collect-button', ['block' => $block, 'collect' => isCollectable($block)]) ?>
</div>