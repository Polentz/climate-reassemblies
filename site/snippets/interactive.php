<?php
/**
 * The interactive line drawing, used as the background of the info panel.
 * assets/js/interactive.js turns every <path> below into points that the pointer
 * pushes around and that spring back.
 *
 * The drawing is laid out on a 1440 x 1024 canvas and fits any screen:
 *  - the diagonals, the middle rectangle and the ellipse are stretched to the window, so
 *    the diagonals always end in its four corners and the rectangle's corners stay on them;
 *  - the boxes and the spring keep their proportions, scale with the window and stay
 *    pinned to its left and right edges.
 * On narrow screens (see assets/js/interactive.js) the boxes and the spring each get three
 * quarters of the canvas (data-narrow-viewbox), so they are bigger instead of tiny.
 * Shapes are filled with --interactive-bg so they hide the lines behind them.
 * Lines use --interactive-line (both are set in assets/css/interactive.css).
 *
 * Only paths marked data-move react to the pointer; the rest stay still.
 *
 * Paths made only of M, H, V and Z are subdivided corner to corner by the script, so keep
 * to absolute M/L/H/V/Z for straight shapes.
 */
?>
<section id="info" class="info interactive-bg" aria-hidden="true">
    <div class="box-item">
        <div class="box-item-text">
            <p class="text-style-p">
                Here we explain how the interactive platform works: navigate through pages, learn from the climate
                assemblies, collect material, bring it with you.</p>
            <p class="text-style-p">
                This is your Rehearsal Room, where you can save and reassemble items from across the platform to create
                your own journey through the Climate ReAssemblies stories, tools, and resources.
                Whenever it appears, click the * button to add items to your collection.
                Return here anytime to review, explore, and re-stage.
            </p>
        </div>
        <div class="box-item-buttons">
            <button class="button nav-button" type="button" data-action="start"
                aria-label="Start exploring the platform">
                Start
            </button>
            <button class="button nav-button" type="button" data-action="remove" aria-label="Remove from collection">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 22 22">
                    <path
                        d="M20.9,18.2c1.7,1.7,1.1,2.7.6,3.2-.3.3-.7.5-1.2.5-.6,0-1.3-.4-2.1-1.1-.5-.5-5.2-6.2-7.2-8.8h0c-2.1,2.6-6.7,8.3-7.2,8.8-.7.7-1.4,1.1-2.1,1.1s-.8-.2-1.2-.5C0,21-.1,20.3.1,19.6c.2-.4.5-.9,1-1.4.5-.5,6.2-5.2,8.8-7.2h0C7.3,8.9,1.6,4.3,1.1,3.7c-.5-.5-.8-.9-1-1.4C-.1,1.7,0,1,.5.5,1.3-.3,2.5-.1,3.7,1.1c.5.5,5.2,6.2,7.2,8.8h0c2.1-2.6,6.7-8.3,7.2-8.8,1.2-1.2,2.4-1.4,3.2-.6s1.1,1.6-.6,3.2c-.5.5-6.2,5.2-8.8,7.2h0c2.6,2,8.3,6.7,8.8,7.2Z" />
                </svg>
            </button>
        </div>
    </div>
    <svg class="interactive-svg" xmlns="http://www.w3.org/2000/svg">
        <g fill="none" stroke="currentColor">

            <!-- Stretched to the window -->
            <svg viewBox="0 0 1440 1024" preserveAspectRatio="none" width="100%" height="100%">
                <path data-move d="M0 0L1440 1024" />
                <path data-move d="M0 1024L1440 0" />
                <path data-move class="interactive-fill" d="M496.5 353.5H943.5V670.5H496.5Z" />
                <path class="interactive-fill" d="M1057 847.5A337 147.5 0 1 1 383 847.5A337 147.5 0 1 1 1057 847.5Z" />
            </svg>

            <!-- Pinned to the left edge -->
            <svg viewBox="0 0 1440 1024" data-narrow-viewbox="0 0 1080 1024" preserveAspectRatio="xMinYMid meet"
                width="100%" height="100%">
                <path d="M214.5 -2000V3000" />
                <path class="interactive-fill" d="M134 152H296V272H134Z" />
                <path class="interactive-fill" d="M134 302H296V422H134Z" />
                <path class="interactive-fill" d="M134 452H296V572H134Z" />
                <path class="interactive-fill" d="M134 602H296V722H134Z" />
                <path class="interactive-fill" d="M134 752H296V872H134Z" />
            </svg>

            <!-- Pinned to the right edge -->
            <svg viewBox="0 0 1440 1024" data-narrow-viewbox="360 0 1080 1024" preserveAspectRatio="xMaxYMid meet"
                width="100%" height="100%">
                <path d="M1226.5 -2000V3000" />
                <path class="interactive-fill" stroke="none"
                    d="M1156.25 762.073C1195.04 764.061 1230.52 767.755 1260.69 772.745C1322.5 762.522 1362 746.861 1362 729.287C1362 711.714 1322.5 696.052 1260.69 685.83C1230.52 690.82 1195.04 694.513 1156.25 696.502C1122.57 698.229 1090.01 692.948 1090.01 685.83C1090.01 678.712 1122.57 673.43 1156.25 675.158C1195.04 677.146 1230.52 680.84 1260.69 685.83C1322.5 675.607 1362 659.946 1362 642.372C1362 624.799 1322.5 609.138 1260.69 598.915C1230.52 603.905 1195.04 607.599 1156.25 609.587C1122.57 611.314 1090.01 606.033 1090.01 598.915C1090.01 591.797 1122.57 586.515 1156.25 588.243C1195.04 590.231 1230.52 593.925 1260.69 598.915C1322.5 588.692 1362 573.031 1362 555.457C1362 537.884 1322.5 522.223 1260.69 512C1230.52 516.99 1195.04 520.684 1156.25 522.672C1122.57 524.399 1090.01 519.118 1090.01 512C1090.01 504.882 1122.57 499.6 1156.25 501.328C1195.04 503.316 1230.52 507.01 1260.69 512C1322.5 501.777 1362 486.116 1362 468.543C1362 450.969 1322.5 435.308 1260.69 425.085C1230.52 430.075 1195.04 433.769 1156.25 435.757C1122.57 437.485 1090.01 432.203 1090.01 425.085C1090.01 417.967 1122.57 412.686 1156.25 414.413C1195.04 416.401 1230.52 420.095 1260.69 425.085C1322.5 414.862 1362 399.201 1362 381.628C1362 364.054 1322.5 348.393 1260.69 338.17C1230.52 343.16 1195.04 346.854 1156.25 348.842C1122.57 350.57 1090.01 345.288 1090.01 338.17C1090.01 331.052 1122.57 325.771 1156.25 327.498C1195.04 329.486 1230.52 333.18 1260.69 338.17C1322.5 327.948 1362 312.286 1362 294.713C1362 277.139 1322.5 261.478 1260.69 251.255C1230.52 256.245 1195.04 259.939 1156.25 261.927C1122.57 263.655 1090.01 258.373 1090.01 251.255C1090.01 244.137 1122.57 238.856 1156.25 240.583C1195.04 242.572 1230.52 246.266 1260.69 251.255C1322.5 261.478 1362 277.139 1362 294.713C1362 312.286 1322.5 327.948 1260.69 338.17C1322.5 348.393 1362 364.054 1362 381.628C1362 399.201 1322.5 414.862 1260.69 425.085C1322.5 435.308 1362 450.969 1362 468.543C1362 486.116 1322.5 501.777 1260.69 512C1322.5 522.223 1362 537.884 1362 555.457C1362 573.031 1322.5 588.692 1260.69 598.915C1322.5 609.138 1362 624.799 1362 642.372C1362 659.946 1322.5 675.607 1260.69 685.83C1322.5 696.052 1362 711.714 1362 729.287C1362 746.861 1322.5 762.522 1260.69 772.745C1230.52 777.734 1195.04 781.428 1156.25 783.417C1122.57 785.144 1090.01 779.863 1090.01 772.745C1090.01 765.627 1122.57 760.345 1156.25 762.073Z" />
                <path
                    d="M1090 872C1240.34 872 1362 847.043 1362 816.202C1362 798.629 1322.5 782.967 1260.69 772.745M1260.69 772.745C1230.52 767.755 1195.04 764.061 1156.25 762.073C1122.57 760.345 1090.01 765.627 1090.01 772.745C1090.01 779.863 1122.57 785.144 1156.25 783.417C1195.04 781.428 1230.52 777.734 1260.69 772.745ZM1260.69 772.745C1322.5 762.522 1362 746.861 1362 729.287C1362 711.714 1322.5 696.052 1260.69 685.83M1260.69 685.83C1230.52 680.84 1195.04 677.146 1156.25 675.158C1122.57 673.43 1090.01 678.712 1090.01 685.83C1090.01 692.948 1122.57 698.229 1156.25 696.502C1195.04 694.513 1230.52 690.82 1260.69 685.83ZM1260.69 685.83C1322.5 675.607 1362 659.946 1362 642.372C1362 624.799 1322.5 609.138 1260.69 598.915M1260.69 598.915C1230.52 593.925 1195.04 590.231 1156.25 588.243C1122.57 586.515 1090.01 591.797 1090.01 598.915C1090.01 606.033 1122.57 611.314 1156.25 609.587C1195.04 607.599 1230.52 603.905 1260.69 598.915ZM1260.69 598.915C1322.5 588.692 1362 573.031 1362 555.457C1362 537.884 1322.5 522.223 1260.69 512M1260.69 512C1230.52 507.01 1195.04 503.316 1156.25 501.328C1122.57 499.6 1090.01 504.882 1090.01 512C1090.01 519.118 1122.57 524.399 1156.25 522.672C1195.04 520.684 1230.52 516.99 1260.69 512ZM1260.69 512C1322.5 501.777 1362 486.116 1362 468.543C1362 450.969 1322.5 435.308 1260.69 425.085M1260.69 425.085C1230.52 420.095 1195.04 416.401 1156.25 414.413C1122.57 412.686 1090.01 417.967 1090.01 425.085C1090.01 432.203 1122.57 437.485 1156.25 435.757C1195.04 433.769 1230.52 430.075 1260.69 425.085ZM1260.69 425.085C1322.5 414.862 1362 399.201 1362 381.628C1362 364.054 1322.5 348.393 1260.69 338.17M1260.69 338.17C1230.52 333.18 1195.04 329.486 1156.25 327.498C1122.57 325.771 1090.01 331.052 1090.01 338.17C1090.01 345.288 1122.57 350.57 1156.25 348.842C1195.04 346.854 1230.52 343.16 1260.69 338.17ZM1260.69 338.17C1322.5 327.948 1362 312.286 1362 294.713C1362 277.139 1322.5 261.478 1260.69 251.255M1260.69 251.255C1230.52 246.266 1195.04 242.572 1156.25 240.583C1122.57 238.856 1090.01 244.137 1090.01 251.255C1090.01 258.373 1122.57 263.655 1156.25 261.927C1195.04 259.939 1230.52 256.245 1260.69 251.255ZM1260.69 251.255C1322.5 241.033 1362 225.371 1362 207.798C1362 176.957 1240.34 152 1090 152" />
            </svg>

        </g>
    </svg>
</section>