// ---------------------------------------------------------------------------
// Standard jetton (TEP-74 / TEP-89) messages used by vaults and LP wallets
// ---------------------------------------------------------------------------

type ForwardPayloadRemainder = RemainingBitsAndRefs

struct (0x0f8a7ea5) AskToTransfer {
    queryId: uint64
    jettonAmount: coins
    transferRecipient: address
    sendExcessesTo: address?
    customPayload: cell?
    forwardTonAmount: coins
    forwardPayload: ForwardPayloadRemainder
}

struct (0x7362d09c) TransferNotificationForRecipient {
    queryId: uint64
    jettonAmount: coins
    transferInitiator: address
    forwardPayload: ForwardPayloadRemainder
}

struct (0xd53276db) ReturnExcessesBack {
    queryId: uint64
}

struct (0x2c76b973) RequestWalletAddress {
    queryId: uint64
    ownerAddress: address
    includeOwnerAddress: bool
}

struct (0xd1735400) ResponseWalletAddress {
    queryId: uint64
    jettonWalletAddress: any_address
    ownerAddress: Cell<address>?
}

// "forward payload" is TL/B `(Either Cell ^Cell)`;
// if ^Cell, no other data may exist in the slice
fun ForwardPayloadRemainder.checkIsCorrectTlbEither(self) {
    var mutableCopy = self;
    if (mutableCopy.loadMaybeRef() != null) {
        mutableCopy.assertEnd();
    }
}

// SAFETY: pushes a constant one-bit slice, no side effects
fun createSliceWithOneZeroBit(): slice
    asm "b{0} PUSHSLICE"

// ---------------------------------------------------------------------------
// LP jetton messages (pool acts as LP jetton minter)
// ---------------------------------------------------------------------------

struct (0x178d4519) LpJettonTransferInternal {
    queryId: uint64
    jettonAmount: coins
    transferInitiator: address
    sendAllTonsInNotifyFlag: bool
    sendExcessesTo: address?
    forwardTonAmount: coins
    forwardPayload: ForwardPayloadRemainder
}

struct LiquidityWithdrawParameters {
    lowerAmountMin: coins
    higherAmountMin: coins
    timeout: uint32
    receiver: address
    liquidityWithdrawPayload: cell?
}

// TEP-74 burn, with withdrawal parameters instead of custom payload
struct (0x595f07bc) LpWithdrawViaJettonBurn {
    queryId: uint64
    jettonAmount: coins
    sendExcessesTo: address?
    parameters: Cell<LiquidityWithdrawParameters>
}

struct (0x7bdd97de) LiquidityWithdrawViaBurnNotification {
    queryId: uint64
    jettonAmount: coins
    burnInitiator: address
    sendExcessesTo: address?
    parameters: Cell<LiquidityWithdrawParameters>
}

// ---------------------------------------------------------------------------
// Swaps
// ---------------------------------------------------------------------------

struct (0x074f7a60) PayoutFromPool {
    otherVault: address
    amount: coins
    receiver: address
    payloadToForward: cell?
}

struct SwapStep {
    pool: address
    minAmountOut: coins
    nextStep: Cell<SwapStep>?
}

struct (0b1) ExactOutSwap {
    cashbackAddress: address?
    exactOutAmount: coins
}

struct (0b0) ExactInSwap {
    minAmountOut: coins
    nextStep: Cell<SwapStep>?
}

type SwapInfo = ExactInSwap | ExactOutSwap

struct SwapParameters {
    // absolute unix time, 0 = no deadline
    timeout: uint32
    payloadOnSuccess: cell?
    payloadOnFailure: cell?
}

struct Swap {
    swapInfo: SwapInfo
    parameters: SwapParameters
}

fun Swap.getNumberOfHops(self): int {
    return match (self.swapInfo) {
        ExactOutSwap => 1,
        ExactInSwap => self.swapInfo.nextStep == null ? 1 : self.swapInfo.nextStep.depth() + 2,
    };
}

fun Swap.getNumberOfPayouts(self): int {
    return match (self.swapInfo) {
        ExactOutSwap => 2,
        ExactInSwap => 1,
    };
}

struct SwapRequest {
    pool: address
    // if null, the asset sender receives the result
    receiver: address?
    swap: Swap
}

struct MultihopInfo {
    lowerVault: address
    higherVault: address
    outVault: address
}

struct (0xac2f5a38) SwapIn {
    amount: coins
    receiver: address
    swap: Cell<Swap>
    multihopInfo: Cell<MultihopInfo>?
}

// TON vault entrypoint for swaps
struct (0x698cba08) SwapRequestTon {
    amount: coins
    action: Cell<SwapRequest>
}

// TON vault -> receiver
struct (0x2d8b123a) PayoutFromTonVault {
    body: cell?
}

// ---------------------------------------------------------------------------
// Liquidity provisioning
// ---------------------------------------------------------------------------

struct LiquidityDepositWithInitData {
    otherVault: address
    otherAmount: coins
    contractId: uint64
}

struct LpAdditionalParams {
    minAmountToDeposit: coins
    lpTimeout: uint32
    payloadOnSuccess: cell?
    payloadOnFailure: cell?
}

struct LiquidityDepositExtraFields {
    lpTokensReceiver: address
    // salt for simultaneous provisionings
    contractId: uint64
}

struct (0x1b434676) AddLiquidityPartTon {
    amountIn: coins
    destination: LiquidityDepositWithInitData
    additionalParams: Cell<LpAdditionalParams>
    lpTokensReceiver: address?
}

// vault -> liquidity deposit contract
struct (0xe7a3475f) PartHasBeenDeposited {
    amount: coins
    additionalParams: Cell<LpAdditionalParams>
}

// liquidity deposit -> pool (USDT-like mint opcode, nice in explorers)
struct (0x642b7d07) NotifyPoolAboutLiquidityDeposit {
    lowerAmount: coins
    higherAmount: coins
    extra: Cell<LiquidityDepositExtraFields>
    lowerAdditionalParams: Cell<LpAdditionalParams>
    higherAdditionalParams: Cell<LpAdditionalParams>
}

// lpTokensReceiver (any time) or anyone (after lpTimeout) -> liquidity deposit
struct (0x6b8a4c19) CancelLiquidityDeposit {
    queryId: uint64
}

struct RefundSides {
    refundLower: bool
    refundHigher: bool
    lowerPayload: cell?
    higherPayload: cell?
}

// liquidity deposit -> pool: return deposited parts via vaults
struct (0x3e9d7a54) RefundLiquidityPart {
    lowerAmount: coins
    higherAmount: coins
    extra: Cell<LiquidityDepositExtraFields>
    sides: Cell<RefundSides>
}

// ---------------------------------------------------------------------------
// Jetton vault
// ---------------------------------------------------------------------------

// anyone -> jetton vault: start TEP-89 discovery of the vault's jetton wallet
struct (0x2fa7b5e1) InitJettonVault {
    queryId: uint64
}

struct (0xbfa68001) SwapRequestAction {
    request: SwapRequest
}

struct (0x64c08bfc) LpDepositPartAction {
    destination: LiquidityDepositWithInitData
    additionalParams: Cell<LpAdditionalParams>
    lpTokensReceiver: address?
}

type JettonVaultAction = SwapRequestAction | LpDepositPartAction

// TEP-74 transfer notification; forward payload is (Either JettonVaultAction ^JettonVaultAction)
struct (0x7362d09c) JettonNotifyToVault {
    queryId: uint64
    jettonAmount: coins
    transferInitiator: address
    forwardPayload: ForwardPayloadRemainder
}

fun JettonNotifyToVault.parseAction(self): JettonVaultAction {
    var payload = self.forwardPayload;
    if (payload.loadBool()) {
        payload = payload.loadRef().beginParse();
    }
    return JettonVaultAction.fromSlice(payload);
}

// return jettons to the transfer initiator via the wallet that notified us
fun refundJettons(jettonWallet: address, queryId: uint64, amount: coins, receiver: address) {
    val refundMsg = createMessage({
        body: AskToTransfer {
            queryId,
            jettonAmount: amount,
            transferRecipient: receiver,
            sendExcessesTo: receiver,
            customPayload: null,
            forwardTonAmount: 0,
            forwardPayload: createSliceWithOneZeroBit(),
        },
        bounce: false,
        dest: jettonWallet,
        value: 0,
    });
    refundMsg.send(SEND_MODE_CARRY_ALL_REMAINING_MESSAGE_VALUE | SEND_MODE_IGNORE_ERRORS);
}

// ---------------------------------------------------------------------------
// Protocol administration (Factory -> Pool)
// ---------------------------------------------------------------------------

struct (0x4c5b9e32) CollectProtocolFees {
    queryId: uint64
    receiver: address
}

struct (0x1d2e6f73) SetProtocolFee {
    queryId: uint64
    newProtocolFeeBps: uint16
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

struct (0x45d2a7c3) DeployJettonVault {
    queryId: uint64
    jettonMaster: address
}

struct (0x45d2a7c4) DeployTonVault {
    queryId: uint64
}

struct (0x5a1f3c88) FactoryCollectFees {
    queryId: uint64
    pool: address
    receiver: address
}

struct (0x7e2b4d96) FactorySetPoolFee {
    queryId: uint64
    pool: address
    newProtocolFeeBps: uint16
}

struct (0x0c4e8a27) ChangeFactoryOwner {
    queryId: uint64
    newOwner: address
}

struct (0x9b3f1d65) ClaimFactoryOwnership {
    queryId: uint64
}

struct (0xd372158c) TopUpTons {}
