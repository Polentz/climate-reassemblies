<?php /** @var Kirby\Cms\Block $block — milestones along a central line that draws on scroll */ ?>
<div class="timeline">
    <?php snippet('origin-tag', ['block' => $block]) ?>
    <div class="item-header">
        <?php if ($block->title()->isNotEmpty()): ?>
            <h2 class="text-style-h2"><?= $block->title() ?></h2>
        <?php endif ?>
    </div>
    <div class="timeline-track">
        <span class="timeline-line" aria-hidden="true"></span>
        <ol class="timeline-list">
            <?php foreach ($block->entries()->toStructure() as $entry): ?>
                <li
                    class="timeline-row<?= $entry->side()->value() === 'left' ? ' text-left' : '' ?><?= $entry->space()->toBool() ? ' has-space' : '' ?>">
                    <div class="timeline-aside">
                        <?php if ($entry->date()->isNotEmpty()): ?>
                            <p class="timeline-date"><?= $entry->date()->esc() ?></p>
                        <?php endif ?>
                        <?php if ($entry->note()->isNotEmpty()): ?>
                            <div class="timeline-note text-style-mono">
                                <?= $entry->note()->kt() ?>
                            </div>
                        <?php endif ?>
                        <?php if ($entry->end_date()->isNotEmpty()): ?>
                            <p class="timeline-date timeline-date-end"><?= $entry->end_date()->esc() ?></p>
                        <?php endif ?>
                    </div>
                    <div class="timeline-text text-style-p"><?= $entry->text() ?></div>
                </li>
            <?php endforeach ?>
        </ol>
    </div>
    <?php if ($block->footer()->isNotEmpty()): ?>
        <div class="timeline-footer"><?= $block->footer() ?></div>
    <?php endif ?>
</div>