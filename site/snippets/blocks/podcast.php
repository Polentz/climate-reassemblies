<?php
/**
 * @var Kirby\Cms\Block $block — a podcast episode card: square cover, then the audio
 * player of blocks/audio.php. Consecutive podcasts share a 3-column grid, see groupBlocks()
 */
?>
<div class="grid-item podcast-card audio-table">
    <ul class="audio-table-list">
        <?php snippet('blocks/audio', ['block' => $block]) ?>
    </ul>
</div>
