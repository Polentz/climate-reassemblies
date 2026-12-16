<?php /** @var Kirby\Cms\Block $block — a table of audio files, each row its own player */ ?>
<div class="audio-table">
    <?php snippet('origin-tag', ['block' => $block]) ?>
    <ul class="audio-table-list">
        <?php foreach ($block->rows()->toBlocks() as $row): ?>
            <?= $row ?>
        <?php endforeach ?>
    </ul>
</div>