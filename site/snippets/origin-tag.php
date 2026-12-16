<?php

$labels = [
    'uk' => 'Sheffield (UK)',
    'de' => 'Tübingen (DE)',
];
$label = $labels[$block->origin()->value()] ?? null;
if ($label === null)
    return;
?>
<p class="origin-tag text-style-mono"><?= $label ?></p>