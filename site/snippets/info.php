<section id="info" class="info">
    <div class="info-layout-wrapper">
        <div class="info-top">
            <div class="info-block info-contact">
                <h2 class="text-style-h2">
                    <?= $site->contactTitle()->or($site->title())->esc() ?>
                </h2>
                <?php if ($site->contactText()->isNotEmpty()): ?>
                    <h3 class="text-style-h3">
                        <?= nl2br($site->contactText()->esc()) ?>
                    </h3>
                <?php endif ?>
                <?php if ($site->email()->isNotEmpty()): ?>
                    <ul class="info-links">
                        <li><?= Html::email($site->email()->value(), null, ['class' => 'text-style-p']) ?></li>
                    </ul>
                <?php endif ?>
            </div>

            <?php $partners = $site->partners()->toStructure() ?>
            <?php if ($partners->isNotEmpty()): ?>
                <div class="info-block info-partners">
                    <h2 class="text-style-label">Partners</h2>
                    <ul class="info-partner-list">
                        <?php foreach ($partners as $partner): ?>
                            <li class="info-partner">
                                <?php if ($logo = $partner->logo()->toFile()): ?>
                                    <img src="<?= $logo->url() ?>" alt="<?= $logo->alt()->or($partner->name())->esc('attr') ?>">
                                <?php endif ?>
                                <figcaption class="text-style-caption">
                                    <?php if ($partner->link()->isNotEmpty()): ?>
                                        <a href="<?= $partner->link()->esc('attr') ?>" target="_blank"
                                            rel="noopener noreferrer"><?= $partner->name()->esc() ?></a>
                                    <?php else: ?>
                                        <?= $partner->name()->esc() ?>
                                    <?php endif ?>
                                </figcaption>
                            </li>
                        <?php endforeach ?>
                    </ul>
                </div>
            <?php endif ?>

            <?php $credits = $site->credits()->toStructure() ?>
            <?php if ($credits->isNotEmpty()): ?>
                <div class="info-block info-credits">
                    <h2 class="text-style-label">Credits</h2>
                    <ul class="info-credit-list">
                        <?php foreach ($credits as $credit): ?>
                            <li class="text-style-caption"><span
                                    class="text-style-label"><?= $credit->role()->esc() ?></span><br><?= $credit->name()->esc() ?>
                            </li>
                        <?php endforeach ?>
                    </ul>
                </div>
            <?php endif ?>
        </div>

        <div class="info-bottom">
            <p class="text-style-caption">&copy; <?= date('Y') ?>
                <?= $site->copyright()->or($site->title() . '. All rights reserved.')->esc() ?>
            </p>
            <?php $legal = $site->legalLinks()->toStructure() ?>
            <?php if ($legal->isNotEmpty()): ?>
                <ul class="info-legal">
                    <?php foreach ($legal as $link): ?>
                        <li><a class="text-style-caption"
                                href="<?= $link->link()->toUrl() ?? '#' ?>"><?= $link->label()->esc() ?></a></li>
                    <?php endforeach ?>
                </ul>
            <?php endif ?>
        </div>
    </div>
</section>