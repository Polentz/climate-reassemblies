<?php
/**
 * @var Kirby\Cms\Block $block — one row of an audio table. The transport line
 * opens once the row is played. Wired up by handleAudioTables() in assets/js/script.js
 * Audio rows are always collectable.
 */
$audio = $block->audio()->toFile();
if (!$audio)
    return;
$title = $block->heading()->esc();
$cover = $block->cover()->toFile();
?>
<li class="audio-table-row" <?= collectAttr($block, true) ?>>
    <?php if ($cover): ?>
        <div class="list-item-preview audio-cover">
            <img src="<?= $cover->thumb(['width' => 800])->url() ?>" alt="" loading="lazy">
        </div>
    <?php endif ?>
    <div class="audio-main">
        <button class="audio-button audio-toggle" type="button" data-action="toggle-play"
            aria-label="Play <?= $block->heading()->esc('attr') ?>">
            <svg class="audio-icon audio-icon-play" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M8 5v14l11-7z" fill="currentColor"></path>
            </svg>
            <svg class="audio-icon audio-icon-pause" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M7 5h3.5v14H7zm6.5 0H17v14h-3.5z" fill="currentColor"></path>
            </svg>
        </button>
        <h3 class="audio-title text-style-p"><?= $title ?></h3>
        <p class="audio-duration text-style-caption"></p>
        <?php snippet('collect-button') ?>
    </div>
    <div class="audio-transport">
        <div class="audio-transport-inner">
            <div class="audio-controls">
                <button class="audio-button" type="button" data-action="stop" aria-label="Stop">
                    <svg class="audio-icon" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M6 6h12v12H6z" fill="currentColor"></path>
                    </svg>
                </button>
                <input class="audio-scrub" type="range" min="0" max="0" step="any" value="0"
                    aria-label="Seek" disabled>
                <span class="audio-time text-style-caption">0:00 / 0:00</span>
                <button class="audio-button" type="button" data-action="toggle-mute" aria-label="Mute">
                    <svg class="audio-icon audio-icon-sound" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"></path>
                        <path d="M16 8.5a4.5 4.5 0 0 1 0 7M18.5 6a8 8 0 0 1 0 12" fill="none"
                            stroke="currentColor" stroke-width="1.75" stroke-linecap="round"></path>
                    </svg>
                    <svg class="audio-icon audio-icon-muted" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"></path>
                        <path d="M16.5 9.5l5 5m0-5l-5 5" fill="none" stroke="currentColor"
                            stroke-width="1.75" stroke-linecap="round"></path>
                    </svg>
                </button>
            </div>
        </div>
    </div>
    <audio src="<?= $audio->url() ?>" preload="metadata"></audio>
</li>
