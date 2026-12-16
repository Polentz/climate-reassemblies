<?php
/**
 * @var Kirby\Cms\Block $block — a video card inside a videos grid:
 * player, then title. The description appears once the video plays and stays until another starts.
 * Videos are always collectable.
 */
$video = $block->video()->toFile();
if (!$video)
    return;
?>
<div class="grid-item video-card" <?= collectAttr($block, true) ?>>
    <div class="list-item-preview">
        <?php snippet('video-player', ['video' => $video, 'poster' => $block->poster()->toFile()]) ?>
    </div>
    <div class="list-item-header">
        <?php if ($block->category()->isNotEmpty()): ?>
            <p class="text-style-label"><?= $block->category()->esc() ?></p>
        <?php endif ?>
        <h3 class="text-style-h3"><?= $block->heading()->esc() ?></h3>
        <?php if ($block->subheading()->isNotEmpty()): ?>
            <p class="text-style-p"><?= $block->subheading()->esc() ?></p>
        <?php endif ?>
    </div>
    <?php if ($block->description()->isNotEmpty()): ?>
        <div class="list-item-description text-style-caption">
            <?= $block->description() ?>
        </div>
    <?php endif ?>
    <?php snippet('collect-button', ['block' => $block]) ?>
</div>
