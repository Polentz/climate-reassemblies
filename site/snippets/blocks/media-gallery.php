<?php
/**
 * @var Kirby\Cms\Block $block — a grid of image and video thumbnails. Hovering one
 * shows its title and text in a box; clicking opens every item in a horizontally
 * scrolling lightbox. Wired up by handleMediaGalleries() in assets/js/script.js.
 */
$items = [];
foreach ($block->items()->toStructure() as $item) {
    $video = $item->media()->value() === 'video' ? $item->video()->toFile() : null;
    $image = $video ? null : $item->image()->toFile();
    $poster = $video ? $item->poster()->toFile() : null;
    if (!$video && !$image)
        continue;
    $items[] = compact('item', 'video', 'image', 'poster');
}
if (empty($items))
    return;

$close = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 22 22" aria-hidden="true"><path d="M20.9,18.2c1.7,1.7,1.1,2.7.6,3.2-.3.3-.7.5-1.2.5-.6,0-1.3-.4-2.1-1.1-.5-.5-5.2-6.2-7.2-8.8h0c-2.1,2.6-6.7,8.3-7.2,8.8-.7.7-1.4,1.1-2.1,1.1s-.8-.2-1.2-.5C0,21-.1,20.3.1,19.6c.2-.4.5-.9,1-1.4.5-.5,6.2-5.2,8.8-7.2h0C7.3,8.9,1.6,4.3,1.1,3.7c-.5-.5-.8-.9-1-1.4C-.1,1.7,0,1,.5.5,1.3-.3,2.5-.1,3.7,1.1c.5.5,5.2,6.2,7.2,8.8h0c2.1-2.6,6.7-8.3,7.2-8.8,1.2-1.2,2.4-1.4,3.2-.6s1.1,1.6-.6,3.2c-.5.5-6.2,5.2-8.8,7.2h0c2.6,2,8.3,6.7,8.8,7.2Z"/></svg>';
?>
<div class="media-gallery" data-media-gallery>
    <?php snippet('origin-tag', ['block' => $block]) ?>
    <?php if ($block->title()->isNotEmpty()): ?>
        <?= retag($block->title()->value(), 'h2', 'text-style-h2') ?>
    <?php endif ?>

    <ul class="media-gallery-grid">
        <?php foreach ($items as $i => ['item' => $item, 'video' => $video, 'image' => $image, 'poster' => $poster]): ?>
            <?php
            $thumb = $image ?? $poster;
            $name = $item->title()->value() ?: ($thumb?->alt()->value() ?: 'item ' . ($i + 1));
            ?>
            <li class="media-gallery-item<?= $video ? ' is-video' : '' ?>">
                <span class="media-gallery-number text-style-caption" aria-hidden="true"><?= $i + 1 ?></span>
                <figure class="media-gallery-thumb" type="button" data-index="<?= $i ?>"
                    aria-label="Open <?= esc($name, 'attr') ?> in the gallery">
                    <?php if ($thumb): ?>
                        <img src="<?= $thumb->thumb(['width' => 400])->url() ?>" srcset="<?= $thumb->srcset() ?>"
                            sizes="(max-width: 900px) 30vw, 12vw" alt="<?= $thumb->alt()->esc('attr') ?>" loading="lazy"
                            decoding="async">
                    <?php else: ?>
                        <video src="<?= $video->url() ?>#t=0.1" muted playsinline preload="metadata" aria-hidden="true"></video>
                    <?php endif ?>
                    <?php if ($video): ?>
                        <svg class="media-gallery-play" viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M8 5v14l11-7z" fill="currentColor"></path>
                        </svg>
                    <?php endif ?>
                    <?php if ($item->title()->isNotEmpty() || $thumb->caption()->isNotEmpty()): ?>
                        <figcaption aria-hidden="true">
                            <?php if ($thumb->caption()->isNotEmpty()): ?>
                                <?= retag($thumb->caption()->value(), 'p', 'text-style-caption') ?>
                            <?php endif ?>
                        </figcaption>
                    <?php endif ?>
                </figure>
                <?php if ($item->title()->isNotEmpty() || $item->text()->isNotEmpty()): ?>
                    <div class="box-item media-gallery-box" aria-hidden="true">
                        <div class="box-item-text">
                            <?php if ($item->title()->isNotEmpty()): ?>
                                <h3 class="text-style-label"><?= $item->title()->esc() ?></h3>
                            <?php endif ?>
                            <?php if ($thumb->caption()->isNotEmpty()): ?>
                                <?= retag($thumb->caption()->value(), 'p', 'text-style-caption') ?>
                            <?php endif ?>
                        </div>
                    </div>
                <?php endif ?>
            </li>
        <?php endforeach ?>
    </ul>

    <dialog class="media-lightbox" aria-label="Gallery">
        <div class="media-lightbox-bar">
            <span class="media-lightbox-count text-style-label" aria-live="polite">1 / <?= count($items) ?></span>
            <div class="media-lightbox-nav">
                <button class="button nav-button" type="button" data-action="prev" aria-label="Previous">&larr;</button>
                <button class="button nav-button" type="button" data-action="next" aria-label="Next">&rarr;</button>
                <button class="close-button" type="button" data-action="close"
                    aria-label="Close gallery"><?= $close ?></button>
            </div>
        </div>
        <ol class="media-lightbox-track">
            <?php foreach ($items as $i => ['item' => $item, 'video' => $video, 'image' => $image, 'poster' => $poster]): ?>
                <?php $file = $video ?? $image ?>
                <li class="media-lightbox-slide" <?= collectAttr($file) ?>>
                    <?php if ($video): ?>
                        <?php snippet('video-player', ['video' => $video, 'poster' => $poster]) ?>
                    <?php else: ?>
                        <img src="<?= $image->thumb(['width' => 1800])->url() ?>" srcset="<?= $image->srcset() ?>" sizes="90vw"
                            width="<?= $image->width() ?>" height="<?= $image->height() ?>"
                            alt="<?= $image->alt()->esc('attr') ?>" loading="lazy" decoding="async">
                    <?php endif ?>
                    <p class="media-lightbox-caption text-style-caption">
                        <span class="text-style-label"><?= $i + 1 ?></span>
                        <span data-caption><?= $item->title()->esc() ?></span>
                    </p>
                    <?php if (isCollectable($file))
                        snippet('collect-button') ?>
                </li>
            <?php endforeach ?>
        </ol>
    </dialog>
</div>