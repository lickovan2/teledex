import "config"
import "math"
import "messages"
import "storage"

// shared by both vaults
fun sendLiquidityPart(
    destination: LiquidityDepositWithInitData,
    amount: coins,
    additionalParams: Cell<LpAdditionalParams>,
    lpTokensReceiver: address,
    config: Cell<DexConfig>,
    sendMode: int,
) {
    val sorted = sortAddressesAndAmounts(
        contract.getAddress(),
        destination.otherVault,
        amount,
        destination.otherAmount,
    );
    val notifyMsg = createMessage({
        body: PartHasBeenDeposited { amount, additionalParams },
        bounce: false,
        dest: calcLiquidityDepositStateInit(
            sorted.lower,
            sorted.higher,
            sorted.lowerAmount,
            sorted.higherAmount,
            (lpTokensReceiver, destination.contractId),
            config,
        ),
        value: 0,
    });
    notifyMsg.send(sendMode);
}
