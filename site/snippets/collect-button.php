<?php
/**
 * The "Collect" control, shown on every collectable item.
 * Pass `block` to show that block's "Made in …" tag beside it, and `collect: false`
 * to show only the tag (for blocks that aren't collectable). Prints nothing when
 * there is neither a button nor a tag.
 */
$collect ??= true;
$tag = isset($block) ? trim(snippet('origin-tag', ['block' => $block], return: true)) : '';
if (!$collect && $tag === '') return;
?>
<div class="interactive-item">
    <?= $tag ?>
    <?php if ($collect): ?>
    <span class="interactive-icon">
        <?php snippet('icons/collect') ?>
    </span>
    <button class="button interactive-button text-style-label" data-action="add-to-collection">
        Collect
    </button>
    <?php endif ?>
</div>
