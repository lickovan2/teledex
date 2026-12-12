struct SortedAddresses {
    lower: address
    higher: address
}

struct SortedAddressesAndAmounts {
    lower: address
    higher: address
    lowerAmount: coins
    higherAmount: coins
}

@inline
fun sortAddresses(a: address, b: address): SortedAddresses {
    val (_, aHash) = a.getWorkchainAndHash();
    val (_, bHash) = b.getWorkchainAndHash();

    if (aHash > bHash) {
        return { lower: b, higher: a };
    }
    return { lower: a, higher: b };
}

fun sortAddressesAndAmounts(
    a: address,
    b: address,
    aAmount: coins,
    bAmount: coins,
): SortedAddressesAndAmounts {
    val (_, aHash) = a.getWorkchainAndHash();
    val (_, bHash) = b.getWorkchainAndHash();

    if (aHash > bHash) {
        return {
            lower: b,
            higher: a,
            lowerAmount: bAmount,
            higherAmount: aAmount,
        };
    }
    return {
        lower: a,
        higher: b,
        lowerAmount: aAmount,
        higherAmount: bAmount,
    };
}

// SAFETY: pure stack op; throws 5 on zero (callers check num != 0), UBITSIZE of a positive int minus one is floor(log2)
@pure
fun log2(num: int): int
    asm "DUP 5 THROWIFNOT UBITSIZE DEC"

// SAFETY: pure ceiling division; y is always a positive Newton iterate
@pure
fun divc(x: int, y: int): int
    asm "DIVC"

fun sqrt(num: int): int {
    if (num == 0) {
        return 0;
    }

    val s = log2(num);

    var x = (s == 1 ? (num - 1) / 2 + 1 : 1 << ((s + 1) / 2));
    var q = 0;

    do {
        q = (divc(num, x) - x) >> 1; // floor halving, same as `/ 2` in TVM
        x += q;
    } while (q != 0);

    // Newton iteration with DIVC may overshoot by one
    while (x * x > num) {
        x -= 1;
    }

    return x;
}

@inline
fun Uint32.isTimeoutExceeded(self): bool {
    return self > 0 && self < blockchain.now();
}

@inline
fun address.isOnBasechain(self): bool {
    return self.getWorkchain() == BASECHAIN;
}
