<?php
/**
 * @var Kirby\Cms\Block $block — items placed around a circle. The ring is drawn on scroll by
 * handleFlow(), and each dot appears as the line reaches it. Each item's label is the button
 * (styled like the nav buttons); the dot beside it only marks its place on the ring and
 * forwards clicks to it. Clicking copies the item's <template> into the panel. See handleCircles() in
 * assets/js/script.js.
 */
$items = $block->items()->toStructure();
if ($items->isEmpty())
    return;

// Items are spread evenly around the circle, clockwise. The whole set is turned by
// $rotation degrees, so the first item sits just past the top rather than on it.
$rotation = 15;
$step = 360 / $items->count();

$close = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 22 22" aria-hidden="true"><path d="M20.9,18.2c1.7,1.7,1.1,2.7.6,3.2-.3.3-.7.5-1.2.5-.6,0-1.3-.4-2.1-1.1-.5-.5-5.2-6.2-7.2-8.8h0c-2.1,2.6-6.7,8.3-7.2,8.8-.7.7-1.4,1.1-2.1,1.1s-.8-.2-1.2-.5C0,21-.1,20.3.1,19.6c.2-.4.5-.9,1-1.4.5-.5,6.2-5.2,8.8-7.2h0C7.3,8.9,1.6,4.3,1.1,3.7c-.5-.5-.8-.9-1-1.4C-.1,1.7,0,1,.5.5,1.3-.3,2.5-.1,3.7,1.1c.5.5,5.2,6.2,7.2,8.8h0c2.1-2.6,6.7-8.3,7.2-8.8,1.2-1.2,2.4-1.4,3.2-.6s1.1,1.6-.6,3.2c-.5.5-6.2,5.2-8.8,7.2h0c2.6,2,8.3,6.7,8.8,7.2Z"/></svg>';
?>
<div class="circle" data-circle <?= collectAttr($block) ?>>
    <?php snippet('collect-button', ['block' => $block, 'collect' => isCollectable($block)]) ?>
    <div class="circle-stage">
        <?php if ($block->title()->isNotEmpty()): ?>
            <div class="circle-title">
                <h2 class="text-style-title">
                    <?= $block->title() ?>
                </h2>
            </div>
        <?php endif ?>
        <ul class="circle-orbit">
            <?php $i = 0 ?>
            <?php foreach ($items as $item): ?>
                <?php
                $angle = deg2rad($rotation + $i * $step);
                $x = round(sin($angle), 4);
                $y = round(-cos($angle), 4);
                $heading = 'circle-' . $block->id() . '-' . $i;
                // Labels point towards the centre, so they stay inside the ring and never
                // run off the edge of the screen: items on the left half get theirs on the right.
                $side = $x < 0 ? 'right' : 'left';
                ?>
                <li class="circle-item" data-label-side="<?= $side ?>" style="--x: <?= $x ?>; --y: <?= $y ?>">
                    <span class="circle-item-dot" aria-hidden="true"></span>
                    <button class="circle-item-label button nav-button" type="button" aria-haspopup="dialog">
                        <?= $item->title()->esc() ?>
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
                <button class="ui-button circle-panel-close text-style-mono" type="button" data-action="close"
                    aria-label="Close">Close</button>
                <div class="circle-panel-body"></div>
            </div>
        </dialog>
    </div>
</div>