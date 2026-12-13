<?php
/**
 * @var Kirby\Cms\Block $block — a video resource: player on the left,
 * title and description on the right. Resources are always collectable.
 */
$video = $block->video()->toFile();
if (!$video)
    return;
?>
<div class="gallery-grid list-item" <?= collectAttr($block, true) ?>>
    <div class="list-item-wrapper list-item-preview">
        <?php snippet('video-player', ['video' => $video, 'poster' => $block->poster()->toFile()]) ?>
        <?php snippet('collect-button', ['block' => $block]) ?>
    </div>
    <div class="list-item-wrapper list-item-content">
        <div class="list-item-header">
            <?php if ($block->category()->isNotEmpty()): ?>
                <p class="text-style-label"><?= $block->category()->esc() ?></p>
            <?php endif ?>
            <h3 class="text-style-title"><?= $block->heading()->esc() ?></h3>
            <?php if ($block->subheading()->isNotEmpty()): ?>
                <p class="text-style-p"><?= $block->subheading()->esc() ?></p>
            <?php endif ?>
        </div>
        <?php if ($block->description()->isNotEmpty()): ?>
            <div class="list-item-description text-style-caption">
                <?= $block->description() ?>
            </div>
        <?php endif ?>
    </div>
</div>