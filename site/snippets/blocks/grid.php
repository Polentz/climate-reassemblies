<div class="grid columns-3">
    <?php snippet('origin-tag', ['block' => $block]) ?>
    <?php foreach ($block->cards()->toBlocks() as $card): ?>
        <?= $card ?>
    <?php endforeach ?>
</div>