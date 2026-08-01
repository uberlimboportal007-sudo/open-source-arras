const {
    normal: ____,
    sbase1: sanc,
    outBorder: X__X,
    stopAI: i__i,
    sanctuaryGuardZone: guard,
    redBarrierGuard: redGuard,
    bossSpawn: boss,
    bossSpawnVoid: spwn
} = tileClass;  

let room_siege_fortress = [
    [ X__X, X__X, X__X, X__X, X__X, X__X, spwn, spwn, X__X, X__X, X__X, X__X, X__X, X__X, ],
    [ X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, ],
    [ X__X, X__X, ____, ____, ____, ____, redGuard, redGuard, ____, ____, ____, ____, X__X, X__X, ],
    [ X__X, X__X, ____, ____, ____, ____, i__i, i__i, ____, ____, ____, ____, X__X, X__X, ],
    [ X__X, X__X, ____, ____, sanc, guard, ____, ____, ____, guard, sanc, ____, X__X, X__X, ],
    [ X__X, X__X, ____, ____, ____, ____, ____, ____, ____, ____, ____, ____, X__X, X__X, ],
    [ spwn, X__X, boss, i__i, ____, ____, ____, ____, ____, ____, i__i, boss, X__X, spwn, ],
    [ spwn, X__X, boss, i__i, ____, ____, ____, ____, ____, ____, i__i, boss, X__X, spwn, ],
    [ X__X, X__X, ____, ____, ____, ____, ____, ____, ____, ____, ____, ____, X__X, X__X, ],
    [ X__X, X__X, ____, ____, sanc, guard, ____, ____, ____, guard, sanc, ____, X__X, X__X, ],
    [ X__X, X__X, ____, ____, ____, ____, i__i, i__i, ____, ____, ____, ____, X__X, X__X, ],
    [ X__X, X__X, ____, ____, ____, ____, redGuard, redGuard, ____, ____, ____, ____, X__X, X__X, ],
    [ X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, X__X, ],
    [ X__X, X__X, X__X, X__X, X__X, X__X, spwn, spwn, X__X, X__X, X__X, X__X, X__X, X__X, ],
]
module.exports = room_siege_fortress;