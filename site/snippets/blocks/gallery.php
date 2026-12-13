<?php
/**
 * @var Kirby\Cms\Block $block — image grid: four large images, then thumbnails. Caption, alt text and
 * "collectable" are set per image (click an image in the Panel to edit them).
 */
$images = $block->images()->toFiles();
if ($images->isEmpty())
    return;

?>
<div class="gallery-grid" data-media-gallery>
    <?php snippet('origin-tag', ['block' => $block]) ?>
    <?php foreach ($images->values() as $i => $image): ?>
        <figure class="gallery-item<?= $image->isPortrait() ? ' gallery-item--portrait' : '' ?>" <?= collectAttr($image) ?>>
            <button class="gallery-open" type="button" data-index="<?= $i ?>"
                aria-label="Enlarge <?= esc($image->alt()->or('image ' . ($i + 1))->value(), 'attr') ?>">
                <img src="<?= $image->thumb(['width' => 1200])->url() ?>" srcset="<?= $image->srcset() ?>"
                    sizes="(max-width: 900px) 100vw, <?= $i < 4 ? '25vw' : '17vw' ?>"
                    alt="<?= $image->alt()->esc('attr') ?>" loading="lazy" decoding="async">
            </button>
            <figcaption class="text-style-caption" hidden><?= $image->caption()->esc() ?></figcaption>
            <?php if (isCollectable($image))
                snippet('collect-button') ?>
            </figure>
    <?php endforeach ?>

    <dialog class="media-lightbox gallery-lightbox" aria-label="Image gallery">
        <div class="media-lightbox-bar">
            <div class="media-lightbox-nav">
                <button class="button nav-button" type="button" data-action="prev" aria-label="Previous">&larr;</button>
                <button class="button nav-button" type="button" data-action="next" aria-label="Next">&rarr;</button>
                <button class="ui-button text-style-mono" type="button" data-action="close"
                    aria-label="Close gallery">Close</button>
            </div>
        </div>
        <ol class="media-lightbox-track">
            <?php foreach ($images as $image): ?>
                <li class="media-lightbox-slide">
                    <img src="<?= $image->thumb(['width' => 1800])->url() ?>" srcset="<?= $image->srcset() ?>" sizes="90vw"
                        width="<?= $image->width() ?>" height="<?= $image->height() ?>"
                        alt="<?= $image->alt()->esc('attr') ?>" loading="lazy" decoding="async">
                    <?php if ($image->caption()->isNotEmpty()): ?>
                        <p class="media-lightbox-caption text-style-caption"><?= $image->caption()->esc() ?></p>
                    <?php endif ?>
                </li>
            <?php endforeach ?>
        </ol>
    </dialog>
</div>