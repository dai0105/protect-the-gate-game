"use strict";


/* =========================
   CONSTANTS
========================= */

const SCREEN_NAMES = {
    TITLE: "title",
    GAME: "game",
    RESULT: "result",
};

const ROUND_TYPES = {
    NORMAL: "normal",
    DOUBLE_ATTACK: "double-attack",
    LOCKED_GATE: "locked-gate",
};

const GATES = [
    "left",
    "center",
    "right",
];

const GATE_LABELS = {
    left: "LEFT",
    center: "CENTER",
    right: "RIGHT",
};

const TOTAL_ROUNDS = 7;

const SPECIAL_ROUND_CANDIDATES = [
    2,
    3,
    4,
    5,
    6,
];


/* =========================
   GAME STATE
========================= */

let currentRound = 1;

let currentRoundType =
    ROUND_TYPES.NORMAL;

let doubleAttackRound = null;
let lockedGateRound = null;

let lockedGate = null;

let selectedAttack = null;
let selectedGuard = null;

let cpuAttack = null;
let cpuGuard = null;

let playerScore = 0;
let cpuScore = 0;

let battleHistory = [];


/* =========================
   SCREEN ELEMENTS
========================= */

const titleScreen =
    document.getElementById(
        "title-screen"
    );

const gameScreen =
    document.getElementById(
        "game-screen"
    );

const resultScreen =
    document.getElementById(
        "result-screen"
    );


/* =========================
   MAIN BUTTONS
========================= */

const startButton =
    document.getElementById(
        "start-button"
    );

const retryButton =
    document.getElementById(
        "retry-button"
    );

const titleButton =
    document.getElementById(
        "title-button"
    );

const nextRoundButton =
    document.getElementById(
        "next-round-button"
    );


/* =========================
   ROUND ELEMENTS
========================= */

const roundNumberElement =
    document.getElementById(
        "round-number"
    );

const roundInfoElement =
    document.getElementById(
        "round-info"
    );

const roundTypeElement =
    document.getElementById(
        "round-type"
    );

const roundRuleElement =
    document.getElementById(
        "round-rule"
    );


/* =========================
   GATE ELEMENTS
========================= */

const cpuGateElements =
    document.querySelectorAll(
        ".cpu-gate"
    );

const attackButtons =
    document.querySelectorAll(
        ".attack-choice"
    );

const guardButtons =
    document.querySelectorAll(
        ".guard-choice"
    );


/* =========================
   ATTACK / GUARD ELEMENTS
========================= */

const selectedAttackElement =
    document.getElementById(
        "selected-attack"
    );

const selectedGuardElement =
    document.getElementById(
        "selected-guard"
    );

const confirmPlanButton =
    document.getElementById(
        "confirm-plan-button"
    );

const playerActionArea =
    document.getElementById(
        "player-action-area"
    );


/* =========================
   BATTLE ELEMENTS
========================= */

const playerAttackDisplay =
    document.getElementById(
        "player-attack-display"
    );

const playerGuardDisplay =
    document.getElementById(
        "player-guard-display"
    );

const cpuAttackDisplay =
    document.getElementById(
        "cpu-attack-display"
    );

const cpuGuardDisplay =
    document.getElementById(
        "cpu-guard-display"
    );

const battleMessageElement =
    document.getElementById(
        "battle-message"
    );


/* =========================
   SCORE ELEMENTS
========================= */

const playerScoreElement =
    document.getElementById(
        "player-score"
    );

const cpuScoreElement =
    document.getElementById(
        "cpu-score"
    );


/* =========================
   ROUND RESULT ELEMENTS
========================= */

const roundResultPanel =
    document.getElementById(
        "round-result-panel"
    );

const roundResultTitle =
    document.getElementById(
        "round-result-title"
    );

const roundResultMessage =
    document.getElementById(
        "round-result-message"
    );

const roundResultPoint =
    document.getElementById(
        "round-result-point"
    );


/* =========================
   RESULT ELEMENTS
========================= */

const resultTitle =
    document.getElementById(
        "result-title"
    );

const resultPlayerScore =
    document.getElementById(
        "result-player-score"
    );

const resultCpuScore =
    document.getElementById(
        "result-cpu-score"
    );

const resultMessage =
    document.getElementById(
        "result-message"
    );

const resultPlayStyle =
    document.getElementById(
        "result-play-style"
    );

const resultPlayStyleDescription =
    document.getElementById(
        "result-play-style-description"
    );

const cpuAnalysis =
    document.getElementById(
        "cpu-analysis"
    );


/* =========================
   SCREEN CONTROL
========================= */

function showScreen(screenName) {
    titleScreen.hidden =
        screenName !==
        SCREEN_NAMES.TITLE;

    gameScreen.hidden =
        screenName !==
        SCREEN_NAMES.GAME;

    resultScreen.hidden =
        screenName !==
        SCREEN_NAMES.RESULT;

    window.scrollTo({
        top: 0,
        behavior: "smooth",
    });
}


/* =========================
   RANDOM
========================= */

function getRandomItem(items) {
    const randomIndex =
        Math.floor(
            Math.random() *
            items.length
        );

    return items[randomIndex];
}

/* =========================
   CPU PREDICTION SETTINGS
========================= */

const CPU_SETTINGS = {
    /*
        CPUが予測を無視して
        ランダムに行動する確率
    */
    randomRate: 0.25,

    /*
        過去の選択1回あたりの
        基本加点
    */
    frequencyWeight: 1,

    /*
        直前と同じ地点を
        選びやすいと判断する加点
    */
    repeatWeight: 1.5,

    /*
        成功後に同じ地点を
        続けた履歴への加点
    */
    repeatAfterSuccessWeight: 1.2,

    /*
        BLOCK後に別地点へ
        変更した履歴への加点
    */
    switchAfterBlockWeight: 1,
};


/* =========================
   SCORE MAP
========================= */

function createGateScoreMap(
    availableGates
) {
    const scoreMap = {};

    availableGates.forEach(
        (gate) => {
            /*
                すべてのゲートに
                最低1POINTを与える。

                履歴が少なくても
                どの地点も候補に残る。
            */
            scoreMap[gate] = 1;
        }
    );

    return scoreMap;
}


/* =========================
   HIGHEST SCORE GATES
========================= */

function getHighestScoreGates(
    scoreMap
) {
    const entries =
        Object.entries(
            scoreMap
        );

    const highestScore =
        entries.reduce(
            (
                currentHighest,
                [, score]
            ) => {
                return Math.max(
                    currentHighest,
                    score
                );
            },
            -Infinity
        );

    return entries
        .filter(
            ([, score]) => {
                return (
                    score ===
                    highestScore
                );
            }
        )
        .map(
            ([gate]) => gate
        );
}


/* =========================
   LOWEST SCORE GATES
========================= */

function getLowestScoreGates(
    scoreMap
) {
    const entries =
        Object.entries(
            scoreMap
        );

    const lowestScore =
        entries.reduce(
            (
                currentLowest,
                [, score]
            ) => {
                return Math.min(
                    currentLowest,
                    score
                );
            },
            Infinity
        );

    return entries
        .filter(
            ([, score]) => {
                return (
                    score ===
                    lowestScore
                );
            }
        )
        .map(
            ([gate]) => gate
        );
}


/* =========================
   PLAYER ATTACK PREDICTION
========================= */

function calculatePlayerAttackScores(
    availableGates
) {
    const scores =
        createGateScoreMap(
            availableGates
        );


    /*
        過去に攻撃した回数を集計
    */

    battleHistory.forEach(
        (history) => {
            if (
                scores[
                    history.playerAttack
                ] !== undefined
            ) {
                scores[
                    history.playerAttack
                ] +=
                    CPU_SETTINGS
                        .frequencyWeight;
            }
        }
    );


    /*
        直前と同じ場所を
        繰り返す可能性
    */

    const lastHistory =
        battleHistory.at(-1);

    if (
        lastHistory &&
        scores[
            lastHistory.playerAttack
        ] !== undefined
    ) {
        scores[
            lastHistory.playerAttack
        ] +=
            CPU_SETTINGS
                .repeatWeight;
    }


    /*
        過去に、
        攻撃成功後も同じ地点を
        選んだことがあるか調べる
    */

    for (
        let index = 1;
        index < battleHistory.length;
        index += 1
    ) {
        const previous =
            battleHistory[
                index - 1
            ];

        const current =
            battleHistory[
                index
            ];

        const previousAttackSuccess =
            previous.playerPoint > 0;

        const repeatedAttack =
            previous.playerAttack ===
            current.playerAttack;


        if (
            previousAttackSuccess &&
            repeatedAttack &&
            scores[
                current.playerAttack
            ] !== undefined
        ) {
            scores[
                current.playerAttack
            ] +=
                CPU_SETTINGS
                    .repeatAfterSuccessWeight;
        }
    }


    /*
        直前の攻撃がBLOCKされた場合、
        プレイヤーが別地点へ
        変える可能性を少し上げる
    */

    if (
        lastHistory &&
        lastHistory.playerPoint === 0
    ) {
        availableGates.forEach(
            (gate) => {
                if (
                    gate !==
                    lastHistory.playerAttack
                ) {
                    scores[gate] +=
                        CPU_SETTINGS
                            .switchAfterBlockWeight;
                }
            }
        );
    }


    return scores;
}


/* =========================
   PLAYER GUARD PREDICTION
========================= */

function calculatePlayerGuardScores(
    availableGates
) {
    const scores =
        createGateScoreMap(
            availableGates
        );


    /*
        過去に守った回数を集計
    */

    battleHistory.forEach(
        (history) => {
            if (
                scores[
                    history.playerGuard
                ] !== undefined
            ) {
                scores[
                    history.playerGuard
                ] +=
                    CPU_SETTINGS
                        .frequencyWeight;
            }
        }
    );


    const lastHistory =
        battleHistory.at(-1);


    /*
        直前と同じ地点を
        守る可能性
    */

    if (
        lastHistory &&
        scores[
            lastHistory.playerGuard
        ] !== undefined
    ) {
        scores[
            lastHistory.playerGuard
        ] +=
            CPU_SETTINGS
                .repeatWeight;
    }


    /*
        CPUに攻撃された地点を、
        次ROUNDで守る可能性
    */

    if (
        lastHistory &&
        scores[
            lastHistory.cpuAttack
        ] !== undefined
    ) {
        scores[
            lastHistory.cpuAttack
        ] += 1.5;
    }


    /*
        過去に、
        CPUから攻撃された地点を
        次ROUNDで守った履歴を評価
    */

    for (
        let index = 1;
        index < battleHistory.length;
        index += 1
    ) {
        const previous =
            battleHistory[
                index - 1
            ];

        const current =
            battleHistory[
                index
            ];

                const guardedAttackedGate =
            previous.cpuAttack ===
            current.playerGuard;

        if (
            guardedAttackedGate &&
            scores[
                current.playerGuard
            ] !== undefined
        ) {
            scores[
                current.playerGuard
            ] += 1;
        }
    }

    return scores;
}


/* =========================
   RANDOM DECISION CHECK
========================= */

function shouldCpuChooseRandomly() {
    if (
        battleHistory.length === 0
    ) {
        return true;
    }

    return (
        Math.random() <
        CPU_SETTINGS.randomRate
    );
}


/* =========================
   CPU GUARD DECISION
========================= */

function decideCpuGuard(
    availableGates
) {
    if (
        shouldCpuChooseRandomly()
    ) {
        return getRandomItem(
            availableGates
        );
    }

    const attackScores =
        calculatePlayerAttackScores(
            availableGates
        );

    const mostLikelyAttacks =
        getHighestScoreGates(
            attackScores
        );

    return getRandomItem(
        mostLikelyAttacks
    );
}


/* =========================
   CPU ATTACK DECISION
========================= */

function decideCpuAttack(
    availableGates
) {
    if (
        shouldCpuChooseRandomly()
    ) {
        return getRandomItem(
            availableGates
        );
    }

    const guardScores =
        calculatePlayerGuardScores(
            availableGates
        );

    const leastLikelyGuards =
        getLowestScoreGates(
            guardScores
        );

    return getRandomItem(
        leastLikelyGuards
    );
}

      
/* =========================
   SPECIAL ROUND SETUP
========================= */

function decideSpecialRounds() {
    /*
        DOUBLE ATTACKを
        ROUND 2〜6から決定
    */

    doubleAttackRound =
        getRandomItem(
            SPECIAL_ROUND_CANDIDATES
        );


    /*
        DOUBLE ATTACK以外のROUNDを
        LOCKED GATE候補にする
    */

    const lockedCandidates =
        SPECIAL_ROUND_CANDIDATES.filter(
            (round) => {
                return (
                    round !==
                    doubleAttackRound
                );
            }
        );


    lockedGateRound =
        getRandomItem(
            lockedCandidates
        );
}


/* =========================
   ROUND TYPE
========================= */

function updateRoundType() {
    /*
        前ROUNDのLOCK状態を
        いったん解除
    */

    lockedGate = null;


    /*
        DOUBLE ATTACK
    */

    if (
        currentRound ===
        doubleAttackRound
    ) {
        currentRoundType =
            ROUND_TYPES.DOUBLE_ATTACK;

        roundTypeElement.textContent =
            "DOUBLE ATTACK";

        roundRuleElement.textContent =
            "攻撃成功で 2 POINT";

        setRoundInfoClass(
            "double-attack"
        );

        return;
    }


    /*
        LOCKED GATE
    */

    if (
        currentRound ===
        lockedGateRound
    ) {
        currentRoundType =
            ROUND_TYPES.LOCKED_GATE;

        /*
            LOCK地点は
            ROUND開始時に決定
        */

        lockedGate =
            getRandomItem(
                GATES
            );

        roundTypeElement.textContent =
            "LOCKED GATE";

        roundRuleElement.textContent =
            `${GATE_LABELS[lockedGate]} GATE LOCKED ｜ ATTACK・GUARD不可`;

        setRoundInfoClass(
            "locked-gate"
        );

        return;
    }


    /*
        NORMAL
    */

    currentRoundType =
        ROUND_TYPES.NORMAL;

    roundTypeElement.textContent =
        "NORMAL ROUND";

    roundRuleElement.textContent =
        "攻撃成功で 1 POINT";

    setRoundInfoClass(
        "normal"
    );
}


/* =========================
   ROUND INFO CLASS
========================= */

function setRoundInfoClass(
    className
) {
    roundInfoElement.classList.remove(
        "normal",
        "double-attack",
        "locked-gate"
    );

    roundInfoElement.classList.add(
        className
    );
}


/* =========================
   ATTACK POINT
========================= */

function getAttackPoint() {
    if (
        currentRoundType ===
        ROUND_TYPES.DOUBLE_ATTACK
    ) {
        return 2;
    }

    return 1;
}


/* =========================
   AVAILABLE GATES
========================= */

function getAvailableGates() {
    if (
        currentRoundType ===
        ROUND_TYPES.LOCKED_GATE &&
        lockedGate !== null
    ) {
        return GATES.filter(
            (gate) => {
                return (
                    gate !==
                    lockedGate
                );
            }
        );
    }

    return [...GATES];
}


/* =========================
   ROUND DISPLAY
========================= */

function updateRoundDisplay() {
    roundNumberElement.textContent =
        `${currentRound} / ${TOTAL_ROUNDS}`;

    updateRoundType();

    applyGateAvailability();
}


/* =========================
   GATE AVAILABILITY
========================= */

function applyGateAvailability() {
    /*
        PLAYER ATTACK
    */

    attackButtons.forEach(
        (button) => {
            const isLocked =
                button.dataset.gate ===
                lockedGate;

            button.disabled =
                isLocked;

            button.classList.toggle(
                "locked",
                isLocked
            );
        }
    );


    /*
        PLAYER GUARD
    */

    guardButtons.forEach(
        (button) => {
            const isLocked =
                button.dataset.gate ===
                lockedGate;

            button.disabled =
                isLocked;

            button.classList.toggle(
                "locked",
                isLocked
            );
        }
    );


    /*
        CPU GATE DISPLAY
    */

    cpuGateElements.forEach(
        (gateElement) => {
            const isLocked =
                gateElement.dataset.gate ===
                lockedGate;

            gateElement.classList.toggle(
                "locked",
                isLocked
            );
        }
    );
}


/* =========================
   SCORE DISPLAY
========================= */

function updateScoreDisplay() {
    playerScoreElement.textContent =
        playerScore;

    cpuScoreElement.textContent =
        cpuScore;
}


/* =========================
   RESET BATTLE DISPLAY
========================= */

function resetBattleDisplay() {
    playerAttackDisplay.textContent =
        "?";

    playerGuardDisplay.textContent =
        "?";

    cpuAttackDisplay.textContent =
        "?";

    cpuGuardDisplay.textContent =
        "?";

    roundResultPanel.hidden = true;

    playerActionArea.hidden = false;
}


/* =========================
   RESET SELECTIONS
========================= */

function resetSelections() {
    selectedAttack = null;
    selectedGuard = null;

    cpuAttack = null;
    cpuGuard = null;

    selectedAttackElement.textContent =
        "未選択";

    selectedGuardElement.textContent =
        "未選択";


    attackButtons.forEach(
        (button) => {
            button.classList.remove(
                "selected"
            );
        }
    );


    guardButtons.forEach(
        (button) => {
            button.classList.remove(
                "selected"
            );
        }
    );


    confirmPlanButton.disabled = true;

    battleMessageElement.textContent =
        "攻撃する場所を選んでください。";
}


/* =========================
   GAME START
========================= */

function startNewGame() {
    currentRound = 1;

    playerScore = 0;
    cpuScore = 0;

    battleHistory = [];

    doubleAttackRound = null;
    lockedGateRound = null;
    lockedGate = null;

    decideSpecialRounds();

    resetSelections();
    resetBattleDisplay();

    updateRoundDisplay();
    updateScoreDisplay();

    showScreen(
        SCREEN_NAMES.GAME
    );
}


/* =========================
   RETURN TO TITLE
========================= */

function returnToTitle() {
    resetSelections();
    resetBattleDisplay();

    showScreen(
        SCREEN_NAMES.TITLE
    );
}


/* =========================
   ATTACK SELECTION
========================= */

function selectAttack(button) {
    if (button.disabled) {
        return;
    }

    selectedAttack =
        button.dataset.gate;


    attackButtons.forEach(
        (attackButton) => {
            attackButton.classList.remove(
                "selected"
            );
        }
    );


    button.classList.add(
        "selected"
    );


    selectedAttackElement.textContent =
        GATE_LABELS[
            selectedAttack
        ];


    updateSelectionState();
}


/* =========================
   GUARD SELECTION
========================= */

function selectGuard(button) {
    if (button.disabled) {
        return;
    }

    selectedGuard =
        button.dataset.gate;


    guardButtons.forEach(
        (guardButton) => {
            guardButton.classList.remove(
                "selected"
            );
        }
    );


    button.classList.add(
        "selected"
    );


    selectedGuardElement.textContent =
        GATE_LABELS[
            selectedGuard
        ];


    updateSelectionState();
}


/* =========================
   SELECTION STATE
========================= */

function updateSelectionState() {
    const hasAttack =
        selectedAttack !== null;

    const hasGuard =
        selectedGuard !== null;


    if (
        hasAttack &&
        hasGuard
    ) {
        confirmPlanButton.disabled =
            false;

        battleMessageElement.textContent =
            "作戦を確認して、「この作戦でいく」を押してください。";

        return;
    }


    confirmPlanButton.disabled = true;


    if (hasAttack) {
        battleMessageElement.textContent =
            "次に、守る場所を選んでください。";

        return;
    }


    if (hasGuard) {
        battleMessageElement.textContent =
            "次に、攻撃する場所を選んでください。";

        return;
    }


    battleMessageElement.textContent =
        "攻撃する場所を選んでください。";
}


/* =========================
   CPU PLAN
========================= */

function decideCpuPlan() {
    const availableGates =
        getAvailableGates();


    /*
        重要：
        ここで参照するのは
        過去のbattleHistoryのみ。

        現在のselectedAttackや
        selectedGuardは参照しない。
    */

    cpuGuard =
        decideCpuGuard(
            availableGates
        );

    cpuAttack =
        decideCpuAttack(
            availableGates
        );
}


/* =========================
   REVEAL PLANS
========================= */

function revealPlans() {
    playerAttackDisplay.textContent =
        GATE_LABELS[
            selectedAttack
        ];

    playerGuardDisplay.textContent =
        GATE_LABELS[
            selectedGuard
        ];

    cpuAttackDisplay.textContent =
        GATE_LABELS[
            cpuAttack
        ];

    cpuGuardDisplay.textContent =
        GATE_LABELS[
            cpuGuard
        ];
}


/* =========================
   BATTLE JUDGEMENT
========================= */

function judgeBattle() {
    const attackPoint =
        getAttackPoint();


    const playerAttackSuccess =
        selectedAttack !==
        cpuGuard;

    const cpuAttackSuccess =
        cpuAttack !==
        selectedGuard;


    /*
        PERFECT
    */

    if (
        playerAttackSuccess &&
        !cpuAttackSuccess
    ) {
        playerScore +=
            attackPoint;

        return {
            type:
                "perfect",

            title:
                "PERFECT!",

            message:
                "攻撃成功 ＆ 防御成功",

            point:
                `YOU +${attackPoint} POINT`,

            playerPoint:
                attackPoint,

            cpuPoint:
                0,
        };
    }


    /*
        EXCHANGE
    */

    if (
        playerAttackSuccess &&
        cpuAttackSuccess
    ) {
        playerScore +=
            attackPoint;

        cpuScore +=
            attackPoint;

        return {
            type:
                "exchange",

            title:
                "EXCHANGE",

            message:
                "互いに攻撃成功",

            point:
                `YOU +${attackPoint} / CPU +${attackPoint}`,

            playerPoint:
                attackPoint,

            cpuPoint:
                attackPoint,
        };
    }


    /*
        DOUBLE BLOCK
    */

    if (
        !playerAttackSuccess &&
        !cpuAttackSuccess
    ) {
        return {
            type:
                "double-block",

            title:
                "DOUBLE BLOCK",

            message:
                "互いに防御成功",

            point:
                "NO POINT",

            playerPoint:
                0,

            cpuPoint:
                0,
        };
    }


    /*
        OUTPLAYED
    */

    cpuScore +=
        attackPoint;

    return {
        type:
            "outplayed",

        title:
            "OUTPLAYED",

        message:
            "作戦を読まれました",

        point:
            `CPU +${attackPoint} POINT`,

        playerPoint:
            0,

        cpuPoint:
            attackPoint,
    };
}


/* =========================
   ROUND HISTORY
========================= */

function saveRoundHistory(result) {
    battleHistory.push({
        round:
            currentRound,

        roundType:
            currentRoundType,

        lockedGate:
            lockedGate,

        playerAttack:
            selectedAttack,

        playerGuard:
            selectedGuard,

        cpuAttack:
            cpuAttack,

        cpuGuard:
            cpuGuard,

        result:
            result.type,

        resultTitle:
            result.title,

        playerPoint:
            result.playerPoint,

        cpuPoint:
            result.cpuPoint,
    });
}


/* =========================
   ROUND TYPE LABEL
========================= */

function getRoundTypeLabel(
    history
) {
    if (
        history.roundType ===
        ROUND_TYPES.DOUBLE_ATTACK
    ) {
        return "DOUBLE ATTACK";
    }


    if (
        history.roundType ===
        ROUND_TYPES.LOCKED_GATE
    ) {
        return (
            `LOCKED GATE / ${
                GATE_LABELS[
                    history.lockedGate
                ]
            } LOCKED`
        );
    }


    return "NORMAL";
}


/* =========================
   ROUND RESULT
========================= */

function showRoundResult(result) {
    roundResultTitle.textContent =
        result.title;

    roundResultMessage.textContent =
        result.message;

    roundResultPoint.textContent =
        result.point;

    roundResultPanel.dataset.result =
        result.type;

    roundResultPanel.hidden = false;

    playerActionArea.hidden = true;

    updateScoreDisplay();


    if (
        currentRound ===
        TOTAL_ROUNDS
    ) {
        nextRoundButton.textContent =
            "最終結果を見る";
    } else {
        nextRoundButton.textContent =
            "次のROUNDへ";
    }
}


/* =========================
   LOCK PLAYER CONTROLS
========================= */

function lockPlayerControls() {
    attackButtons.forEach(
        (button) => {
            button.disabled = true;
        }
    );


    guardButtons.forEach(
        (button) => {
            button.disabled = true;
        }
    );


    confirmPlanButton.disabled = true;
}


/* =========================
   CONFIRM PLAN
========================= */

function confirmPlayerPlan() {
    if (
        selectedAttack === null ||
        selectedGuard === null
    ) {
        return;
    }


    /*
        念のため、
        LOCK地点が選ばれていたら
        処理しない
    */

    if (
        currentRoundType ===
            ROUND_TYPES.LOCKED_GATE &&
        (
            selectedAttack ===
                lockedGate ||
            selectedGuard ===
                lockedGate
        )
    ) {
        return;
    }


    lockPlayerControls();

    decideCpuPlan();

    revealPlans();


    const result =
        judgeBattle();


    saveRoundHistory(
        result
    );

    battleMessageElement.textContent =
        `${result.title} ${result.message}`;


    showRoundResult(
        result
    );

}


/* =========================
   NEXT ROUND
========================= */

function goToNextRound() {
    if (
        currentRound >=
        TOTAL_ROUNDS
    ) {
        showFinalResult();

        return;
    }


    currentRound += 1;


    /*
        先に選択状態をクリア
    */

    resetSelections();
    resetBattleDisplay();


    /*
        新ROUNDの種類を決定し、
        LOCK状態も反映
    */

    updateRoundDisplay();


    window.scrollTo({
        top: 0,
        behavior: "smooth",
    });
}

/* =========================
   PLAY STYLE ANALYSIS
========================= */

function countPlayerAttackSuccesses() {
    return battleHistory.filter(
        (history) => {
            return (
                history.playerPoint > 0
            );
        }
    ).length;
}


function countPlayerBlocks() {
    return battleHistory.filter(
        (history) => {
            /*
                CPUの得点が0なら、
                CPUの攻撃をBLOCKできた
            */
            return (
                history.cpuPoint === 0
            );
        }
    ).length;
}


function countPerfectRounds() {
    return battleHistory.filter(
        (history) => {
            return (
                history.result ===
                "perfect"
            );
        }
    ).length;
}


function countCpuBlocksAgainstPlayer() {
    return battleHistory.filter(
        (history) => {
            /*
                プレイヤー得点0なら
                プレイヤーの攻撃はBLOCKされた
            */
            return (
                history.playerPoint === 0
            );
        }
    ).length;
}


function getPlayerAttackCounts() {
    const counts = {
        left: 0,
        center: 0,
        right: 0,
    };

    battleHistory.forEach(
        (history) => {
            counts[
                history.playerAttack
            ] += 1;
        }
    );

    return counts;
}


function getAttackSpread() {
    const counts =
        getPlayerAttackCounts();

    const values =
        Object.values(
            counts
        );

    const highest =
        Math.max(
            ...values
        );

    const lowest =
        Math.min(
            ...values
        );

    return {
        counts,
        difference:
            highest - lowest,
    };
}


function wasLockedGatePerfect() {
    return battleHistory.some(
        (history) => {
            return (
                history.roundType ===
                    ROUND_TYPES.LOCKED_GATE &&
                history.result ===
                    "perfect"
            );
        }
    );
}


/* =========================
   DETERMINE PLAY STYLE
========================= */

function determinePlayStyle() {
    const perfectCount =
        countPerfectRounds();

    const blockCount =
        countPlayerBlocks();

    const attackSuccessCount =
        countPlayerAttackSuccesses();

    const cpuBlockCount =
        countCpuBlocksAgainstPlayer();

    const attackSpread =
        getAttackSpread();


    /*
        1. GATE KEEPER

        LOCKED GATEで
        PERFECTを達成
    */

    if (
        wasLockedGatePerfect()
    ) {
        return {
            name:
                "GATE KEEPER",

            description:
                "限られた2つのゲートで、攻撃と防御の両方を読み切りました。",
        };
    }


    /*
        2. COUNTER MASTER

        PERFECT 3回以上
    */

    if (
        perfectCount >= 3
    ) {
        return {
            name:
                "COUNTER MASTER",

            description:
                "攻撃を通しながらCPUの攻撃も防ぐ、見事な読み合いでした。",
        };
    }


    /*
        3. PERFECT GUARD

        CPUの攻撃を
        4回以上BLOCK
    */

    if (
        blockCount >= 4
    ) {
        return {
            name:
                "PERFECT GUARD",

            description:
                "CPUの攻撃を何度も読み切りました。守りの読みが光るプレイです。",
        };
    }


    /*
        4. UNPREDICTABLE

        3地点の攻撃回数の差が
        最大1以内 ＋
        CPUからのBLOCKが2回以下
    */

    if (
        attackSpread.difference <= 1 &&
        cpuBlockCount <= 2
    ) {
        return {
            name:
                "UNPREDICTABLE",

            description:
                "攻撃地点の偏りが少なく、CPUに狙いを絞らせませんでした。",
        };
    }


    /*
        5. AGGRESSOR

        5ROUND以上で
        攻撃成功
    */

    if (
        attackSuccessCount >= 5
    ) {
        return {
            name:
                "AGGRESSOR",

            description:
                "積極的に攻撃を通し、POINTを重ねました。",
        };
    }


    /*
        6. READABLE

        CPUに3回以上
        攻撃をBLOCKされた
    */

    if (
        cpuBlockCount >= 3
    ) {
        return {
            name:
                "READABLE",

            description:
                "CPUに攻撃パターンを読まれたようです。次は攻撃地点を散らしてみよう。",
        };
    }


    /*
        どの条件にも
        強く当てはまらなかった場合

        RESULT画面を空にしないための
        標準スタイル
    */

    return {
        name:
            "BALANCED",

        description:
            "攻撃と防御をバランスよく使った、安定したプレイでした。",
    };
}

/* =========================
   CPU ANALYSIS
========================= */

function getMostUsedGate(
    valueKey
) {
    const counts = {
        left: 0,
        center: 0,
        right: 0,
    };

    battleHistory.forEach(
        (history) => {
            const gate =
                history[valueKey];

            if (
                counts[gate] !==
                undefined
            ) {
                counts[gate] += 1;
            }
        }
    );

    const highestCount =
        Math.max(
            ...Object.values(
                counts
            )
        );

    const mostUsedGates =
        Object.entries(
            counts
        )
            .filter(
                ([, count]) => {
                    return (
                        count ===
                        highestCount
                    );
                }
            )
            .map(
                ([gate]) => gate
            );

    /*
        1地点だけ突出している場合のみ
        「よく使う」と判定する。

        同率ならnull。
    */

    if (
        mostUsedGates.length !== 1
    ) {
        return null;
    }

    return {
        gate:
            mostUsedGates[0],

        count:
            highestCount,
    };
}


/* =========================
   REPEAT ATTACK ANALYSIS
========================= */

function countRepeatAttacks() {
    let repeatCount = 0;

    for (
        let index = 1;
        index < battleHistory.length;
        index += 1
    ) {
        const previous =
            battleHistory[
                index - 1
            ];

        const current =
            battleHistory[
                index
            ];

        if (
            previous.playerAttack ===
            current.playerAttack
        ) {
            repeatCount += 1;
        }
    }

    return repeatCount;
}


/* =========================
   SWITCH AFTER BLOCK
========================= */

function getSwitchAfterBlockData() {
    let opportunities = 0;
    let switches = 0;

    for (
        let index = 1;
        index < battleHistory.length;
        index += 1
    ) {
        const previous =
            battleHistory[
                index - 1
            ];

        const current =
            battleHistory[
                index
            ];

        /*
            前ROUNDで
            YOUの攻撃がBLOCKされた
        */

        if (
            previous.playerPoint === 0
        ) {
            opportunities += 1;

            if (
                previous.playerAttack !==
                current.playerAttack
            ) {
                switches += 1;
            }
        }
    }

    return {
        opportunities,
        switches,
    };
}


/* =========================
   GUARD AFTER ATTACK
========================= */

function getGuardAfterAttackData() {
    let opportunities = 0;
    let guardedSameGate = 0;

    for (
        let index = 1;
        index < battleHistory.length;
        index += 1
    ) {
        const previous =
            battleHistory[
                index - 1
            ];

        const current =
            battleHistory[
                index
            ];

        opportunities += 1;

        /*
            前ROUNDでCPUが攻撃した場所を
            次ROUNDでYOUが守ったか
        */

        if (
            previous.cpuAttack ===
            current.playerGuard
        ) {
            guardedSameGate += 1;
        }
    }

    return {
        opportunities,
        guardedSameGate,
    };
}


/* =========================
   ATTACK AFTER SUCCESS
========================= */

function getRepeatAfterSuccessData() {
    let opportunities = 0;
    let repeats = 0;

    for (
        let index = 1;
        index < battleHistory.length;
        index += 1
    ) {
        const previous =
            battleHistory[
                index - 1
            ];

        const current =
            battleHistory[
                index
            ];

        if (
            previous.playerPoint > 0
        ) {
            opportunities += 1;

            if (
                previous.playerAttack ===
                current.playerAttack
            ) {
                repeats += 1;
            }
        }
    }

    return {
        opportunities,
        repeats,
    };
}


/* =========================
   BUILD CPU ANALYSIS
========================= */

function buildCpuAnalysis() {
    const analyses = [];

    const favoriteAttack =
        getMostUsedGate(
            "playerAttack"
        );

    const favoriteGuard =
        getMostUsedGate(
            "playerGuard"
        );

    const switchAfterBlock =
        getSwitchAfterBlockData();

    const guardAfterAttack =
        getGuardAfterAttackData();

    const repeatAfterSuccess =
        getRepeatAfterSuccessData();

    const repeatAttackCount =
        countRepeatAttacks();


    /*
        よく攻撃した場所
    */

    if (
        favoriteAttack &&
        favoriteAttack.count >= 3
    ) {
        analyses.push(
            `${GATE_LABELS[favoriteAttack.gate]}をよく攻撃していました。`
        );
    }


    /*
        よく守った場所
    */

    if (
        favoriteGuard &&
        favoriteGuard.count >= 3
    ) {
        analyses.push(
            `${GATE_LABELS[favoriteGuard.gate]}を守ることが多いプレイでした。`
        );
    }


    /*
        BLOCKされた後に
        場所を変える傾向
    */

    if (
        switchAfterBlock.opportunities >= 2 &&
        switchAfterBlock.switches /
            switchAfterBlock.opportunities >=
            0.6
    ) {
        analyses.push(
            "攻撃をBLOCKされると、次のROUNDでは別の場所へ攻撃を変える傾向がありました。"
        );
    }


    /*
        CPUに攻撃された場所を
        次に守る傾向
    */

    if (
        guardAfterAttack.opportunities >= 3 &&
        guardAfterAttack.guardedSameGate /
            guardAfterAttack.opportunities >=
            0.5
    ) {
        analyses.push(
            "CPUに攻撃された場所を、次のROUNDで守る傾向がありました。"
        );
    }


    /*
        成功した場所を
        再び攻撃する傾向
    */

    if (
        repeatAfterSuccess.opportunities >= 2 &&
        repeatAfterSuccess.repeats /
            repeatAfterSuccess.opportunities >=
            0.5
    ) {
        analyses.push(
            "攻撃に成功すると、次のROUNDでも同じ場所を狙う傾向がありました。"
        );
    }


    /*
        同じ場所をあまり
        連続攻撃しなかった場合
    */

    if (
        repeatAttackCount <= 1
    ) {
        analyses.push(
            "同じ場所への連続攻撃が少なく、攻撃先を読みづらいプレイでした。"
        );
    }


    /*
        特徴が弱い場合
    */

    if (
        analyses.length === 0
    ) {
        analyses.push(
            "大きな偏りは見つかりませんでした。攻撃と防御をバランスよく変化させています。"
        );
    }


    /*
        RESULT画面が長くなりすぎないよう
        最大3件
    */

    return analyses.slice(
        0,
        3
    );
}

/* =========================
   FINAL RESULT
========================= */

function showFinalResult() {
    resultPlayerScore.textContent =
        playerScore;

    resultCpuScore.textContent =
        cpuScore;


    if (
        playerScore >
        cpuScore
    ) {
        resultTitle.textContent =
            "YOU WIN!";

        resultMessage.textContent =
            "CPUとの読み合いを制しました。";
    }

    else if (
        playerScore <
        cpuScore
    ) {
        resultTitle.textContent =
            "CPU WIN";

        resultMessage.textContent =
            "作戦を読まれました。次は裏をかこう。";
    }

    else {
        resultTitle.textContent =
            "DRAW";

        resultMessage.textContent =
            "互角の7ROUNDでした。";
    }


    const playStyle =
        determinePlayStyle();

    resultPlayStyle.textContent =
        playStyle.name;

    resultPlayStyleDescription.textContent =
        playStyle.description;


    cpuAnalysis.replaceChildren();

    const analyses =
        buildCpuAnalysis();

    analyses.forEach(
        (analysisText) => {
            const analysisItem =
                document.createElement(
                    "p"
                );

            analysisItem.className =
                "cpu-analysis-item";

            analysisItem.textContent =
                analysisText;

            cpuAnalysis.appendChild(
                analysisItem
            );
        }
    );



    showScreen(
        SCREEN_NAMES.RESULT
    );
}


/* =========================
   ATTACK EVENTS
========================= */

attackButtons.forEach(
    (button) => {
        button.addEventListener(
            "click",
            () => {
                selectAttack(
                    button
                );
            }
        );
    }
);


/* =========================
   GUARD EVENTS
========================= */

guardButtons.forEach(
    (button) => {
        button.addEventListener(
            "click",
            () => {
                selectGuard(
                    button
                );
            }
        );
    }
);


/* =========================
   MAIN BUTTON EVENTS
========================= */

startButton.addEventListener(
    "click",
    startNewGame
);

retryButton.addEventListener(
    "click",
    startNewGame
);

titleButton.addEventListener(
    "click",
    returnToTitle
);

confirmPlanButton.addEventListener(
    "click",
    confirmPlayerPlan
);

nextRoundButton.addEventListener(
    "click",
    goToNextRound
);


/* =========================
   INITIAL DISPLAY
========================= */

showScreen(
    SCREEN_NAMES.TITLE
);

