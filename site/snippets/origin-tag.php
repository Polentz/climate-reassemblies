<?php
/**
 * @var Kirby\Cms\Block $block — prints the optional "Made in …" label set by
 * fields/origin.yml. Outputs nothing when no country is chosen.
 */
$labels = [
    'uk' => 'Sheffield (UK)',
    'de' => 'Tübingen (DE)',
];
$label = $labels[$block->origin()->value()] ?? null;
if ($label === null)
    return;
?>
<p class="origin-tag text-style-mono"><?= $label ?></p>