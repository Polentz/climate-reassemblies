<?php
/**
 * @var Kirby\Cms\Block $block — items placed around a circle. The ring is drawn on scroll by
 * handleFlow(), and each dot appears as the line reaches it. Hovering an item enlarges its
 * label; clicking it copies its <template> into the panel. See handleCircles() in
 * assets/js/script.js.
 */
$items = $block->items()->toStructure();
if ($items->isEmpty())
    return;

// Random places along the circle, seeded by the block id so they stay put between visits.
// Each item gets an even share of the circle and is jittered inside it, so labels never pile up.
$seed = crc32($block->id());
$random = function () use (&$seed) {
    $seed = ($seed * 1103515245 + 12345) % 2147483648;
    return $seed / 2147483648;
};
$step = 360 / $items->count();
$offset = $random() * 360;

$close = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 22 22" aria-hidden="true"><path d="M20.9,18.2c1.7,1.7,1.1,2.7.6,3.2-.3.3-.7.5-1.2.5-.6,0-1.3-.4-2.1-1.1-.5-.5-5.2-6.2-7.2-8.8h0c-2.1,2.6-6.7,8.3-7.2,8.8-.7.7-1.4,1.1-2.1,1.1s-.8-.2-1.2-.5C0,21-.1,20.3.1,19.6c.2-.4.5-.9,1-1.4.5-.5,6.2-5.2,8.8-7.2h0C7.3,8.9,1.6,4.3,1.1,3.7c-.5-.5-.8-.9-1-1.4C-.1,1.7,0,1,.5.5,1.3-.3,2.5-.1,3.7,1.1c.5.5,5.2,6.2,7.2,8.8h0c2.1-2.6,6.7-8.3,7.2-8.8,1.2-1.2,2.4-1.4,3.2-.6s1.1,1.6-.6,3.2c-.5.5-6.2,5.2-8.8,7.2h0c2.6,2,8.3,6.7,8.8,7.2Z"/></svg>';
?>
<div class="circle" data-circle>
    <?php if ($block->title()->isNotEmpty()): ?>
        <div class="item-header">
            <h2 class="text-style-h2"><?= $block->title() ?></h2>
        </div>
    <?php endif ?>

    <div class="circle-stage">
        <ul class="circle-orbit">
            <?php $i = 0 ?>
            <?php foreach ($items as $item): ?>
                <?php
                // Clockwise from the top: --x and --y place the item on the ring (see .circle-item).
                $angle = deg2rad($offset + $i * $step + ($random() - 0.5) * $step * 0.6);
                $x = round(sin($angle), 4);
                $y = round(-cos($angle), 4);
                $heading = 'circle-' . $block->id() . '-' . $i;
                ?>
                <li class="circle-item" style="--x: <?= $x ?>; --y: <?= $y ?>">
                    <button class="circle-button" type="button" aria-haspopup="dialog">
                        <span class="circle-label"><?= $item->title()->esc() ?></span>
                    </button>
                    <template>
                        <article class="circle-panel-item" aria-labelledby="<?= $heading ?>">
                            <h3 class="text-style-label" id="<?= $heading ?>"><?= $item->title()->esc() ?></h3>
                            <?php if ($item->intro()->isNotEmpty()): ?>
                                <div class="circle-panel-intro text-style-p"><?= $item->intro() ?></div>
                            <?php endif ?>
                            <?php if ($item->notes()->isNotEmpty()): ?>
                                <div class="circle-panel-notes text-style-mono"><?= $item->notes() ?></div>
                            <?php endif ?>
                        </article>
                    </template>
                </li>
                <?php $i++ ?>
            <?php endforeach ?>
        </ul>

        <dialog class="circle-panel">
            <div class="circle-panel-inner">
                <button class="close-button circle-panel-close" type="button" data-action="close"
                    aria-label="Close"><?= $close ?></button>
                <div class="circle-panel-body"></div>
            </div>
        </dialog>
    </div>
</div>
