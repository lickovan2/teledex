// AUTO-GENERATED, do not edit
// It's a TypeScript wrapper for a TonVault contract in Tolk.
/* eslint-disable */

import * as c from '@ton/core';
import { beginCell, ContractProvider, Sender, SendMode } from '@ton/core';

// ————————————————————————————————————————————
//   predefined types and functions
//

type RemainingBitsAndRefs = c.Slice

type StoreCallback<T> = (obj: T, b: c.Builder) => void
type LoadCallback<T> = (s: c.Slice) => T

export type CellRef<T> = {
    ref: T
}

function makeCellFrom<T>(self: T, storeFn_T: StoreCallback<T>): c.Cell {
    let b = beginCell();
    storeFn_T(self, b);
    return b.endCell();
}

function loadAndCheckPrefix32(s: c.Slice, expected: number, structName: string): void {
    let prefix = s.loadUint(32);
    if (prefix !== expected) {
        throw new Error(`Incorrect prefix for '${structName}': expected 0x${expected.toString(16).padStart(8, '0')}, got 0x${prefix.toString(16).padStart(8, '0')}`);
    }
}

function formatPrefix(prefixNum: number, prefixLen: number): string {
    return prefixLen % 4 ? `0b${prefixNum.toString(2).padStart(prefixLen, '0')}` : `0x${prefixNum.toString(16).padStart(prefixLen / 4, '0')}`;
}

function loadAndCheckPrefix(s: c.Slice, expected: number, prefixLen: number, structName: string): void {
    let prefix = s.loadUint(prefixLen);
    if (prefix !== expected) {
        throw new Error(`Incorrect prefix for '${structName}': expected ${formatPrefix(expected, prefixLen)}, got ${formatPrefix(prefix, prefixLen)}`);
    }
}

function lookupPrefix(s: c.Slice, expected: number, prefixLen: number): boolean {
    return s.remainingBits >= prefixLen && s.preloadUint(prefixLen) === expected;
}

function throwNonePrefixMatch(fieldPath: string): never {
    throw new Error(`Incorrect prefix for '${fieldPath}': none of variants matched`);
}

function storeCellRef<T>(cell: CellRef<T>, b: c.Builder, storeFn_T: StoreCallback<T>): void {
    let b_ref = c.beginCell();
    storeFn_T(cell.ref, b_ref);
    b.storeRef(b_ref.endCell());
}

function loadCellRef<T>(s: c.Slice, loadFn_T: LoadCallback<T>): CellRef<T> {
    let s_ref = s.loadRef().beginParse();
    return { ref: loadFn_T(s_ref) };
}

function storeTolkRemaining(v: RemainingBitsAndRefs, b: c.Builder): void {
    b.storeSlice(v);
}

function loadTolkRemaining(s: c.Slice): RemainingBitsAndRefs {
    let rest = s.clone();
    s.loadBits(s.remainingBits);
    while (s.remainingRefs) {
        s.loadRef();
    }
    return rest;
}

function storeTolkNullable<T>(v: T | null, b: c.Builder, storeFn_T: StoreCallback<T>): void {
    if (v === null) {
        b.storeUint(0, 1);
    } else {
        b.storeUint(1, 1);
        storeFn_T(v, b);
    }
}

// ————————————————————————————————————————————
//   parse get methods result from a TVM stack
//

class StackReader {
    constructor(private tuple: c.TupleItem[]) {
    }

    static fromGetMethod(expectedN: number, getMethodResult: { stack: c.TupleReader }): StackReader {
        let tuple = [] as c.TupleItem[];
        while (getMethodResult.stack.remaining) {
            tuple.push(getMethodResult.stack.pop());
        }
        if (tuple.length !== expectedN) {
            throw new Error(`expected ${expectedN} stack width, got ${tuple.length}`);
        }
        return new StackReader(tuple);
    }

    private popExpecting<ItemT>(itemType: string): ItemT {
        const item = this.tuple.shift();
        if (item?.type === itemType) {
            return item as ItemT;
        }
        throw new Error(`not '${itemType}' on a stack`);
    }

    private popCellLike(): c.Cell {
        const item = this.tuple.shift();
        if (item && (item.type === 'cell' || item.type === 'slice' || item.type === 'builder')) {
            return item.cell;
        }
        throw new Error(`not cell/slice on a stack`);
    }

    readBigInt(): bigint {
        return this.popExpecting<c.TupleItemInt>('int').value;
    }

    readBoolean(): boolean {
        return this.popExpecting<c.TupleItemInt>('int').value !== 0n;
    }

    readCell(): c.Cell {
        return this.popCellLike();
    }

    readSlice(): c.Slice {
        return this.popCellLike().beginParse();
    }
}

// ————————————————————————————————————————————
//   auto-generated serializers to/from cells
//

type coins = bigint

type uint32 = bigint
type uint64 = bigint

/**
 > type ForwardPayloadRemainder = RemainingBitsAndRefs
 */
export type ForwardPayloadRemainder = RemainingBitsAndRefs

export const ForwardPayloadRemainder = {
    fromSlice(s: c.Slice): ForwardPayloadRemainder {
        return loadTolkRemaining(s);
    },
    store(self: ForwardPayloadRemainder, b: c.Builder): void {
        storeTolkRemaining(self, b);
    },
    toCell(self: ForwardPayloadRemainder): c.Cell {
        return makeCellFrom<ForwardPayloadRemainder>(self, ForwardPayloadRemainder.store);
    }
}

/**
 > struct (0x0f8a7ea5) AskToTransfer {
 >     queryId: uint64
 >     jettonAmount: coins
 >     transferRecipient: address
 >     sendExcessesTo: address?
 >     customPayload: cell?
 >     forwardTonAmount: coins
 >     forwardPayload: ForwardPayloadRemainder
 > }
 */
export interface AskToTransfer {
    readonly $: 'AskToTransfer'
    queryId: uint64
    jettonAmount: coins
    transferRecipient: c.Address
    sendExcessesTo: c.Address | null
    customPayload: c.Cell | null
    forwardTonAmount: coins
    forwardPayload: ForwardPayloadRemainder
}

export const AskToTransfer = {
    PREFIX: 0x0f8a7ea5,

    create(args: {
        queryId: uint64
        jettonAmount: coins
        transferRecipient: c.Address
        sendExcessesTo: c.Address | null
        customPayload: c.Cell | null
        forwardTonAmount: coins
        forwardPayload: ForwardPayloadRemainder
    }): AskToTransfer {
        return {
            $: 'AskToTransfer',
            ...args
        }
    },
    fromSlice(s: c.Slice): AskToTransfer {
        loadAndCheckPrefix32(s, 0x0f8a7ea5, 'AskToTransfer');
        return {
            $: 'AskToTransfer',
            queryId: s.loadUintBig(64),
            jettonAmount: s.loadCoins(),
            transferRecipient: s.loadAddress(),
            sendExcessesTo: s.loadMaybeAddress(),
            customPayload: s.loadBoolean() ? s.loadRef() : null,
            forwardTonAmount: s.loadCoins(),
            forwardPayload: ForwardPayloadRemainder.fromSlice(s),
        }
    },
    store(self: AskToTransfer, b: c.Builder): void {
        b.storeUint(0x0f8a7ea5, 32);
        b.storeUint(self.queryId, 64);
        b.storeCoins(self.jettonAmount);
        b.storeAddress(self.transferRecipient);
        b.storeAddress(self.sendExcessesTo);
        storeTolkNullable<c.Cell>(self.customPayload, b,
            (v,b) => b.storeRef(v)
        );
        b.storeCoins(self.forwardTonAmount);
        ForwardPayloadRemainder.store(self.forwardPayload, b);
    },
    toCell(self: AskToTransfer): c.Cell {
        return makeCellFrom<AskToTransfer>(self, AskToTransfer.store);
    }
}

/**
 > struct (0x074f7a60) PayoutFromPool {
 >     otherVault: address
 >     amount: coins
 >     receiver: address
 >     payloadToForward: cell?
 > }
 */
export interface PayoutFromPool {
    readonly $: 'PayoutFromPool'
    otherVault: c.Address
    amount: coins
    receiver: c.Address
    payloadToForward: c.Cell | null
}

export const PayoutFromPool = {
    PREFIX: 0x074f7a60,

    create(args: {
        otherVault: c.Address
        amount: coins
        receiver: c.Address
        payloadToForward: c.Cell | null
    }): PayoutFromPool {
        return {
            $: 'PayoutFromPool',
            ...args
        }
    },
    fromSlice(s: c.Slice): PayoutFromPool {
        loadAndCheckPrefix32(s, 0x074f7a60, 'PayoutFromPool');
        return {
            $: 'PayoutFromPool',
            otherVault: s.loadAddress(),
            amount: s.loadCoins(),
            receiver: s.loadAddress(),
            payloadToForward: s.loadBoolean() ? s.loadRef() : null,
        }
    },
    store(self: PayoutFromPool, b: c.Builder): void {
        b.storeUint(0x074f7a60, 32);
        b.storeAddress(self.otherVault);
        b.storeCoins(self.amount);
        b.storeAddress(self.receiver);
        storeTolkNullable<c.Cell>(self.payloadToForward, b,
            (v,b) => b.storeRef(v)
        );
    },
    toCell(self: PayoutFromPool): c.Cell {
        return makeCellFrom<PayoutFromPool>(self, PayoutFromPool.store);
    }
}

/**
 > struct SwapStep {
 >     pool: address
 >     minAmountOut: coins
 >     nextStep: Cell<SwapStep>?
 > }
 */
export interface SwapStep {
    readonly $: 'SwapStep'
    pool: c.Address
    minAmountOut: coins
    nextStep: CellRef<SwapStep> | null
}

export const SwapStep = {
    create(args: {
        pool: c.Address
        minAmountOut: coins
        nextStep: CellRef<SwapStep> | null
    }): SwapStep {
        return {
            $: 'SwapStep',
            ...args
        }
    },
    fromSlice(s: c.Slice): SwapStep {
        return {
            $: 'SwapStep',
            pool: s.loadAddress(),
            minAmountOut: s.loadCoins(),
            nextStep: s.loadBoolean() ? loadCellRef<SwapStep>(s, SwapStep.fromSlice) : null,
        }
    },
    store(self: SwapStep, b: c.Builder): void {
        b.storeAddress(self.pool);
        b.storeCoins(self.minAmountOut);
        storeTolkNullable<CellRef<SwapStep>>(self.nextStep, b,
            (v,b) => storeCellRef<SwapStep>(v, b, SwapStep.store)
        );
    },
    toCell(self: SwapStep): c.Cell {
        return makeCellFrom<SwapStep>(self, SwapStep.store);
    }
}

/**
 > struct (0b1) ExactOutSwap {
 >     cashbackAddress: address?
 >     exactOutAmount: coins
 > }
 */
export interface ExactOutSwap {
    readonly $: 'ExactOutSwap'
    cashbackAddress: c.Address | null
    exactOutAmount: coins
}

export const ExactOutSwap = {
    PREFIX: 0b1,

    create(args: {
        cashbackAddress: c.Address | null
        exactOutAmount: coins
    }): ExactOutSwap {
        return {
            $: 'ExactOutSwap',
            ...args
        }
    },
    fromSlice(s: c.Slice): ExactOutSwap {
        loadAndCheckPrefix(s, 0b1, 1, 'ExactOutSwap');
        return {
            $: 'ExactOutSwap',
            cashbackAddress: s.loadMaybeAddress(),
            exactOutAmount: s.loadCoins(),
        }
    },
    store(self: ExactOutSwap, b: c.Builder): void {
        b.storeUint(0b1, 1);
        b.storeAddress(self.cashbackAddress);
        b.storeCoins(self.exactOutAmount);
    },
    toCell(self: ExactOutSwap): c.Cell {
        return makeCellFrom<ExactOutSwap>(self, ExactOutSwap.store);
    }
}

/**
 > struct (0b0) ExactInSwap {
 >     minAmountOut: coins
 >     nextStep: Cell<SwapStep>?
 > }
 */
export interface ExactInSwap {
    readonly $: 'ExactInSwap'
    minAmountOut: coins
    nextStep: CellRef<SwapStep> | null
}

export const ExactInSwap = {
    PREFIX: 0b0,

    create(args: {
        minAmountOut: coins
        nextStep: CellRef<SwapStep> | null
    }): ExactInSwap {
        return {
            $: 'ExactInSwap',
            ...args
        }
    },
    fromSlice(s: c.Slice): ExactInSwap {
        loadAndCheckPrefix(s, 0b0, 1, 'ExactInSwap');
        return {
            $: 'ExactInSwap',
            minAmountOut: s.loadCoins(),
            nextStep: s.loadBoolean() ? loadCellRef<SwapStep>(s, SwapStep.fromSlice) : null,
        }
    },
    store(self: ExactInSwap, b: c.Builder): void {
        b.storeUint(0b0, 1);
        b.storeCoins(self.minAmountOut);
        storeTolkNullable<CellRef<SwapStep>>(self.nextStep, b,
            (v,b) => storeCellRef<SwapStep>(v, b, SwapStep.store)
        );
    },
    toCell(self: ExactInSwap): c.Cell {
        return makeCellFrom<ExactInSwap>(self, ExactInSwap.store);
    }
}

/**
 > type SwapInfo = ExactInSwap | ExactOutSwap
 */
export type SwapInfo =
    | ExactInSwap
    | ExactOutSwap

export const SwapInfo = {
    fromSlice(s: c.Slice): SwapInfo {
        return lookupPrefix(s, 0b0, 1) ? ExactInSwap.fromSlice(s) :
            lookupPrefix(s, 0b1, 1) ? ExactOutSwap.fromSlice(s) :
            throwNonePrefixMatch('SwapInfo');
    },
    store(self: SwapInfo, b: c.Builder): void {
        switch (self.$) {
            case 'ExactInSwap':
                ExactInSwap.store(self, b);
                break;
            case 'ExactOutSwap':
                ExactOutSwap.store(self, b);
                break;
        }
    },
    toCell(self: SwapInfo): c.Cell {
        return makeCellFrom<SwapInfo>(self, SwapInfo.store);
    }
}

/**
 > struct SwapParameters {
 >     timeout: uint32
 >     payloadOnSuccess: cell?
 >     payloadOnFailure: cell?
 > }
 */
export interface SwapParameters {
    readonly $: 'SwapParameters'
    timeout: uint32
    payloadOnSuccess: c.Cell | null
    payloadOnFailure: c.Cell | null
}

export const SwapParameters = {
    create(args: {
        timeout: uint32
        payloadOnSuccess: c.Cell | null
        payloadOnFailure: c.Cell | null
    }): SwapParameters {
        return {
            $: 'SwapParameters',
            ...args
        }
    },
    fromSlice(s: c.Slice): SwapParameters {
        return {
            $: 'SwapParameters',
            timeout: s.loadUintBig(32),
            payloadOnSuccess: s.loadBoolean() ? s.loadRef() : null,
            payloadOnFailure: s.loadBoolean() ? s.loadRef() : null,
        }
    },
    store(self: SwapParameters, b: c.Builder): void {
        b.storeUint(self.timeout, 32);
        storeTolkNullable<c.Cell>(self.payloadOnSuccess, b,
            (v,b) => b.storeRef(v)
        );
        storeTolkNullable<c.Cell>(self.payloadOnFailure, b,
            (v,b) => b.storeRef(v)
        );
    },
    toCell(self: SwapParameters): c.Cell {
        return makeCellFrom<SwapParameters>(self, SwapParameters.store);
    }
}

/**
 > struct Swap {
 >     swapInfo: SwapInfo
 >     parameters: SwapParameters
 > }
 */
export interface Swap {
    readonly $: 'Swap'
    swapInfo: SwapInfo
    parameters: SwapParameters
}

export const Swap = {
    create(args: {
        swapInfo: SwapInfo
        parameters: SwapParameters
    }): Swap {
        return {
            $: 'Swap',
            ...args
        }
    },
    fromSlice(s: c.Slice): Swap {
        return {
            $: 'Swap',
            swapInfo: SwapInfo.fromSlice(s),
            parameters: SwapParameters.fromSlice(s),
        }
    },
    store(self: Swap, b: c.Builder): void {
        SwapInfo.store(self.swapInfo, b);
        SwapParameters.store(self.parameters, b);
    },
    toCell(self: Swap): c.Cell {
        return makeCellFrom<Swap>(self, Swap.store);
    }
}

/**
 > struct SwapRequest {
 >     pool: address
 >     receiver: address?
 >     swap: Swap
 > }
 */
export interface SwapRequest {
    readonly $: 'SwapRequest'
    pool: c.Address
    receiver: c.Address | null
    swap: Swap
}

export const SwapRequest = {
    create(args: {
        pool: c.Address
        receiver: c.Address | null
        swap: Swap
    }): SwapRequest {
        return {
            $: 'SwapRequest',
            ...args
        }
    },
    fromSlice(s: c.Slice): SwapRequest {
        return {
            $: 'SwapRequest',
            pool: s.loadAddress(),
            receiver: s.loadMaybeAddress(),
            swap: Swap.fromSlice(s),
        }
    },
    store(self: SwapRequest, b: c.Builder): void {
        b.storeAddress(self.pool);
        b.storeAddress(self.receiver);
        Swap.store(self.swap, b);
    },
    toCell(self: SwapRequest): c.Cell {
        return makeCellFrom<SwapRequest>(self, SwapRequest.store);
    }
}

/**
 > struct MultihopInfo {
 >     lowerVault: address
 >     higherVault: address
 >     outVault: address
 > }
 */
export interface MultihopInfo {
    readonly $: 'MultihopInfo'
    lowerVault: c.Address
    higherVault: c.Address
    outVault: c.Address
}

export const MultihopInfo = {
    create(args: {
        lowerVault: c.Address
        higherVault: c.Address
        outVault: c.Address
    }): MultihopInfo {
        return {
            $: 'MultihopInfo',
            ...args
        }
    },
    fromSlice(s: c.Slice): MultihopInfo {
        return {
            $: 'MultihopInfo',
            lowerVault: s.loadAddress(),
            higherVault: s.loadAddress(),
            outVault: s.loadAddress(),
        }
    },
    store(self: MultihopInfo, b: c.Builder): void {
        b.storeAddress(self.lowerVault);
        b.storeAddress(self.higherVault);
        b.storeAddress(self.outVault);
    },
    toCell(self: MultihopInfo): c.Cell {
        return makeCellFrom<MultihopInfo>(self, MultihopInfo.store);
    }
}

/**
 > struct (0xac2f5a38) SwapIn {
 >     amount: coins
 >     receiver: address
 >     swap: Cell<Swap>
 >     multihopInfo: Cell<MultihopInfo>?
 > }
 */
export interface SwapIn {
    readonly $: 'SwapIn'
    amount: coins
    receiver: c.Address
    swap: CellRef<Swap>
    multihopInfo: CellRef<MultihopInfo> | null
}

export const SwapIn = {
    PREFIX: 0xac2f5a38,

    create(args: {
        amount: coins
        receiver: c.Address
        swap: CellRef<Swap>
        multihopInfo: CellRef<MultihopInfo> | null
    }): SwapIn {
        return {
            $: 'SwapIn',
            ...args
        }
    },
    fromSlice(s: c.Slice): SwapIn {
        loadAndCheckPrefix32(s, 0xac2f5a38, 'SwapIn');
        return {
            $: 'SwapIn',
            amount: s.loadCoins(),
            receiver: s.loadAddress(),
            swap: loadCellRef<Swap>(s, Swap.fromSlice),
            multihopInfo: s.loadBoolean() ? loadCellRef<MultihopInfo>(s, MultihopInfo.fromSlice) : null,
        }
    },
    store(self: SwapIn, b: c.Builder): void {
        b.storeUint(0xac2f5a38, 32);
        b.storeCoins(self.amount);
        b.storeAddress(self.receiver);
        storeCellRef<Swap>(self.swap, b, Swap.store);
        storeTolkNullable<CellRef<MultihopInfo>>(self.multihopInfo, b,
            (v,b) => storeCellRef<MultihopInfo>(v, b, MultihopInfo.store)
        );
    },
    toCell(self: SwapIn): c.Cell {
        return makeCellFrom<SwapIn>(self, SwapIn.store);
    }
}

/**
 > struct (0x698cba08) SwapRequestTon {
 >     amount: coins
 >     action: Cell<SwapRequest>
 > }
 */
export interface SwapRequestTon {
    readonly $: 'SwapRequestTon'
    amount: coins
    action: CellRef<SwapRequest>
}

export const SwapRequestTon = {
    PREFIX: 0x698cba08,

    create(args: {
        amount: coins
        action: CellRef<SwapRequest>
    }): SwapRequestTon {
        return {
            $: 'SwapRequestTon',
            ...args
        }
    },
    fromSlice(s: c.Slice): SwapRequestTon {
        loadAndCheckPrefix32(s, 0x698cba08, 'SwapRequestTon');
        return {
            $: 'SwapRequestTon',
            amount: s.loadCoins(),
            action: loadCellRef<SwapRequest>(s, SwapRequest.fromSlice),
        }
    },
    store(self: SwapRequestTon, b: c.Builder): void {
        b.storeUint(0x698cba08, 32);
        b.storeCoins(self.amount);
        storeCellRef<SwapRequest>(self.action, b, SwapRequest.store);
    },
    toCell(self: SwapRequestTon): c.Cell {
        return makeCellFrom<SwapRequestTon>(self, SwapRequestTon.store);
    }
}

/**
 > struct (0x2d8b123a) PayoutFromTonVault {
 >     body: cell?
 > }
 */
export interface PayoutFromTonVault {
    readonly $: 'PayoutFromTonVault'
    body: c.Cell | null
}

export const PayoutFromTonVault = {
    PREFIX: 0x2d8b123a,

    create(args: {
        body: c.Cell | null
    }): PayoutFromTonVault {
        return {
            $: 'PayoutFromTonVault',
            ...args
        }
    },
    fromSlice(s: c.Slice): PayoutFromTonVault {
        loadAndCheckPrefix32(s, 0x2d8b123a, 'PayoutFromTonVault');
        return {
            $: 'PayoutFromTonVault',
            body: s.loadBoolean() ? s.loadRef() : null,
        }
    },
    store(self: PayoutFromTonVault, b: c.Builder): void {
        b.storeUint(0x2d8b123a, 32);
        storeTolkNullable<c.Cell>(self.body, b,
            (v,b) => b.storeRef(v)
        );
    },
    toCell(self: PayoutFromTonVault): c.Cell {
        return makeCellFrom<PayoutFromTonVault>(self, PayoutFromTonVault.store);
    }
}

/**
 > struct LiquidityDepositWithInitData {
 >     otherVault: address
 >     otherAmount: coins
 >     contractId: uint64
 > }
 */
export interface LiquidityDepositWithInitData {
    readonly $: 'LiquidityDepositWithInitData'
    otherVault: c.Address
    otherAmount: coins
    contractId: uint64
}

export const LiquidityDepositWithInitData = {
    create(args: {
        otherVault: c.Address
        otherAmount: coins
        contractId: uint64
    }): LiquidityDepositWithInitData {
        return {
            $: 'LiquidityDepositWithInitData',
            ...args
        }
    },
    fromSlice(s: c.Slice): LiquidityDepositWithInitData {
        return {
            $: 'LiquidityDepositWithInitData',
            otherVault: s.loadAddress(),
            otherAmount: s.loadCoins(),
            contractId: s.loadUintBig(64),
        }
    },
    store(self: LiquidityDepositWithInitData, b: c.Builder): void {
        b.storeAddress(self.otherVault);
        b.storeCoins(self.otherAmount);
        b.storeUint(self.contractId, 64);
    },
    toCell(self: LiquidityDepositWithInitData): c.Cell {
        return makeCellFrom<LiquidityDepositWithInitData>(self, LiquidityDepositWithInitData.store);
    }
}

/**
 > struct LpAdditionalParams {
 >     minAmountToDeposit: coins
 >     lpTimeout: uint32
 >     payloadOnSuccess: cell?
 >     payloadOnFailure: cell?
 > }
 */
export interface LpAdditionalParams {
    readonly $: 'LpAdditionalParams'
    minAmountToDeposit: coins
    lpTimeout: uint32
    payloadOnSuccess: c.Cell | null
    payloadOnFailure: c.Cell | null
}

export const LpAdditionalParams = {
    create(args: {
        minAmountToDeposit: coins
        lpTimeout: uint32
        payloadOnSuccess: c.Cell | null
        payloadOnFailure: c.Cell | null
    }): LpAdditionalParams {
        return {
            $: 'LpAdditionalParams',
            ...args
        }
    },
    fromSlice(s: c.Slice): LpAdditionalParams {
        return {
            $: 'LpAdditionalParams',
            minAmountToDeposit: s.loadCoins(),
            lpTimeout: s.loadUintBig(32),
            payloadOnSuccess: s.loadBoolean() ? s.loadRef() : null,
            payloadOnFailure: s.loadBoolean() ? s.loadRef() : null,
        }
    },
    store(self: LpAdditionalParams, b: c.Builder): void {
        b.storeCoins(self.minAmountToDeposit);
        b.storeUint(self.lpTimeout, 32);
        storeTolkNullable<c.Cell>(self.payloadOnSuccess, b,
            (v,b) => b.storeRef(v)
        );
        storeTolkNullable<c.Cell>(self.payloadOnFailure, b,
            (v,b) => b.storeRef(v)
        );
    },
    toCell(self: LpAdditionalParams): c.Cell {
        return makeCellFrom<LpAdditionalParams>(self, LpAdditionalParams.store);
    }
}

/**
 > struct (0x1b434676) AddLiquidityPartTon {
 >     amountIn: coins
 >     destination: LiquidityDepositWithInitData
 >     additionalParams: Cell<LpAdditionalParams>
 >     lpTokensReceiver: address?
 > }
 */
export interface AddLiquidityPartTon {
    readonly $: 'AddLiquidityPartTon'
    amountIn: coins
    destination: LiquidityDepositWithInitData
    additionalParams: CellRef<LpAdditionalParams>
    lpTokensReceiver: c.Address | null
}

export const AddLiquidityPartTon = {
    PREFIX: 0x1b434676,

    create(args: {
        amountIn: coins
        destination: LiquidityDepositWithInitData
        additionalParams: CellRef<LpAdditionalParams>
        lpTokensReceiver: c.Address | null
    }): AddLiquidityPartTon {
        return {
            $: 'AddLiquidityPartTon',
            ...args
        }
    },
    fromSlice(s: c.Slice): AddLiquidityPartTon {
        loadAndCheckPrefix32(s, 0x1b434676, 'AddLiquidityPartTon');
        return {
            $: 'AddLiquidityPartTon',
            amountIn: s.loadCoins(),
            destination: LiquidityDepositWithInitData.fromSlice(s),
            additionalParams: loadCellRef<LpAdditionalParams>(s, LpAdditionalParams.fromSlice),
            lpTokensReceiver: s.loadMaybeAddress(),
        }
    },
    store(self: AddLiquidityPartTon, b: c.Builder): void {
        b.storeUint(0x1b434676, 32);
        b.storeCoins(self.amountIn);
        LiquidityDepositWithInitData.store(self.destination, b);
        storeCellRef<LpAdditionalParams>(self.additionalParams, b, LpAdditionalParams.store);
        b.storeAddress(self.lpTokensReceiver);
    },
    toCell(self: AddLiquidityPartTon): c.Cell {
        return makeCellFrom<AddLiquidityPartTon>(self, AddLiquidityPartTon.store);
    }
}

/**
 > struct (0xe7a3475f) PartHasBeenDeposited {
 >     amount: coins
 >     additionalParams: Cell<LpAdditionalParams>
 > }
 */
export interface PartHasBeenDeposited {
    readonly $: 'PartHasBeenDeposited'
    amount: coins
    additionalParams: CellRef<LpAdditionalParams>
}

export const PartHasBeenDeposited = {
    PREFIX: 0xe7a3475f,

    create(args: {
        amount: coins
        additionalParams: CellRef<LpAdditionalParams>
    }): PartHasBeenDeposited {
        return {
            $: 'PartHasBeenDeposited',
            ...args
        }
    },
    fromSlice(s: c.Slice): PartHasBeenDeposited {
        loadAndCheckPrefix32(s, 0xe7a3475f, 'PartHasBeenDeposited');
        return {
            $: 'PartHasBeenDeposited',
            amount: s.loadCoins(),
            additionalParams: loadCellRef<LpAdditionalParams>(s, LpAdditionalParams.fromSlice),
        }
    },
    store(self: PartHasBeenDeposited, b: c.Builder): void {
        b.storeUint(0xe7a3475f, 32);
        b.storeCoins(self.amount);
        storeCellRef<LpAdditionalParams>(self.additionalParams, b, LpAdditionalParams.store);
    },
    toCell(self: PartHasBeenDeposited): c.Cell {
        return makeCellFrom<PartHasBeenDeposited>(self, PartHasBeenDeposited.store);
    }
}

/**
 > struct (0x7362d09c) JettonNotifyToVault {
 >     queryId: uint64
 >     jettonAmount: coins
 >     transferInitiator: address
 >     forwardPayload: ForwardPayloadRemainder
 > }
 */
export interface JettonNotifyToVault {
    readonly $: 'JettonNotifyToVault'
    queryId: uint64
    jettonAmount: coins
    transferInitiator: c.Address
    forwardPayload: ForwardPayloadRemainder
}

export const JettonNotifyToVault = {
    PREFIX: 0x7362d09c,

    create(args: {
        queryId: uint64
        jettonAmount: coins
        transferInitiator: c.Address
        forwardPayload: ForwardPayloadRemainder
    }): JettonNotifyToVault {
        return {
            $: 'JettonNotifyToVault',
            ...args
        }
    },
    fromSlice(s: c.Slice): JettonNotifyToVault {
        loadAndCheckPrefix32(s, 0x7362d09c, 'JettonNotifyToVault');
        return {
            $: 'JettonNotifyToVault',
            queryId: s.loadUintBig(64),
            jettonAmount: s.loadCoins(),
            transferInitiator: s.loadAddress(),
            forwardPayload: ForwardPayloadRemainder.fromSlice(s),
        }
    },
    store(self: JettonNotifyToVault, b: c.Builder): void {
        b.storeUint(0x7362d09c, 32);
        b.storeUint(self.queryId, 64);
        b.storeCoins(self.jettonAmount);
        b.storeAddress(self.transferInitiator);
        ForwardPayloadRemainder.store(self.forwardPayload, b);
    },
    toCell(self: JettonNotifyToVault): c.Cell {
        return makeCellFrom<JettonNotifyToVault>(self, JettonNotifyToVault.store);
    }
}

/**
 > struct TonVaultStorage {
 >     config: Cell<DexConfig>
 > }
 */
export interface TonVaultStorage {
    readonly $: 'TonVaultStorage'
    config: CellRef<DexConfig>
}

export const TonVaultStorage = {
    create(args: {
        config: CellRef<DexConfig>
    }): TonVaultStorage {
        return {
            $: 'TonVaultStorage',
            ...args
        }
    },
    fromSlice(s: c.Slice): TonVaultStorage {
        return {
            $: 'TonVaultStorage',
            config: loadCellRef<DexConfig>(s, DexConfig.fromSlice),
        }
    },
    store(self: TonVaultStorage, b: c.Builder): void {
        storeCellRef<DexConfig>(self.config, b, DexConfig.store);
    },
    toCell(self: TonVaultStorage): c.Cell {
        return makeCellFrom<TonVaultStorage>(self, TonVaultStorage.store);
    }
}

/**
 > struct DexConfig {
 >     factory: address
 >     ammPoolCode: cell
 >     liquidityDepositCode: cell
 >     lpWalletCode: cell
 > }
 */
export interface DexConfig {
    readonly $: 'DexConfig'
    factory: c.Address
    ammPoolCode: c.Cell
    liquidityDepositCode: c.Cell
    lpWalletCode: c.Cell
}

export const DexConfig = {
    create(args: {
        factory: c.Address
        ammPoolCode: c.Cell
        liquidityDepositCode: c.Cell
        lpWalletCode: c.Cell
    }): DexConfig {
        return {
            $: 'DexConfig',
            ...args
        }
    },
    fromSlice(s: c.Slice): DexConfig {
        return {
            $: 'DexConfig',
            factory: s.loadAddress(),
            ammPoolCode: s.loadRef(),
            liquidityDepositCode: s.loadRef(),
            lpWalletCode: s.loadRef(),
        }
    },
    store(self: DexConfig, b: c.Builder): void {
        b.storeAddress(self.factory);
        b.storeRef(self.ammPoolCode);
        b.storeRef(self.liquidityDepositCode);
        b.storeRef(self.lpWalletCode);
    },
    toCell(self: DexConfig): c.Cell {
        return makeCellFrom<DexConfig>(self, DexConfig.store);
    }
}

// ————————————————————————————————————————————
//    class TonVault
//

interface ExtraSendOptions {
    bounce?: boolean                    // default: false
    sendMode?: SendMode                 // default: SendMode.PAY_GAS_SEPARATELY
    extraCurrencies?: c.ExtraCurrency   // default: empty dict
}

interface DeployedAddrOptions {
    workchain?: number                  // default: 0 (basechain)
    toShard?: { fixedPrefixLength: number; closeTo: c.Address }
    overrideContractCode?: c.Cell
}

function calculateDeployedAddress(code: c.Cell, data: c.Cell, options: DeployedAddrOptions): c.Address {
    const stateInitCell = beginCell().store(c.storeStateInit({
        code,
        data,
        splitDepth: options.toShard?.fixedPrefixLength,
        special: null,
        libraries: null,
    })).endCell();

    let addrHash = stateInitCell.hash();
    if (options.toShard) {
        const shardDepth = options.toShard.fixedPrefixLength;
        addrHash = beginCell()
            .storeBits(new c.BitString(options.toShard.closeTo.hash, 0, shardDepth))
            .storeBits(new c.BitString(stateInitCell.hash(), shardDepth, 256 - shardDepth))
            .endCell()
            .beginParse().loadBuffer(32);
    }

    return new c.Address(options.workchain ?? 0, addrHash);
}

export class TonVault implements c.Contract {
    static CodeCell = c.Cell.fromBase64('te6ccgECBwEAAuwAART/APSkE/S88sgLAQPs0/iR8kAg1ywgOnvTBOMC1ywjTGXQROMC1ywg2hoztOMC1ywjmxaE5I5DMdM/+gD6SDD4km2LBCPIz5A+KfqWF8s/UAX6AhX6UhL6VBP0AM+EIM7JyM+FCBL6UnHPC27MyYBC+wD4D4IAmqHy8OAwhA8BxwDy9AIDBADiMe1E0AH6SPoA+kj0BfgoIPpEMSX6RDG8kQTfBddMgSL4+JIi0NdMyM+MABQCyQjI+lIZ+lLPiAAgF8wSzMlQBsjPhNDMzPkWyM+KAEDL/89QFMcFFPL0yM+FCBP6Ulj6AoIQLYsSOs8LivQAyYBA+wAB/jH6ANdM0PpI+lDXLAKX+gD0BIEAhJ7XLAaS8j/h+lD6AIEAheIB0x/0BPQE0SZus/iSQYDjBIE2wSH6RDCRcJgo+kQwwADDAOLy9IEx+SnCAPL0gSMocPg2KaCBAIUlupFxmyVukXGVJddlpgLi4oEAhSa6kXKRceKBOKRw+DYFAfwx+gD6SPoA0z/U+lAwIG6z+JIS4wSBNsEh+kQw8vKCALKaJsIA8vSBIyhw+DYmoIEfQHD4NoFAdHD4NqCBIyhw+DageoEPoHD4OKcDoIIImJaAoIEZZHD4NnqBD6Bw+Digggr68ICgqgCgoIEx+fiXWL7y9CWAFPsC7UTQ10wGAPx6gQ+gcPg4oBKogRlkcPg2eoEPoHD4OKCCCvrwgKASqKCggTH5+JdYvvL0KIAU+wLIgQCEUAW6mgPPgVAF+gIT9ACaA8+DFfpUUAP6AuISyx8S9AAS9ADJbcjPkrC9aOJQBfoCEvpSzBL0AMnIz4UIEvpScc8LbszJgQCQ+wAA2IEAkPgoIPpEMSj6RDG8kSiTKFCH4gTI+lIWyz/JItDUMddMbW0KyPpSGPpSUAj6AlAE+gITzMzPhIAT9AAU9ADJyM+JCAFTE8jPhNDMzPkWzwv/gQCMzwt0E8wSzM+Tno0dflAD+gLMyQH7AA==');

    static Errors = {
        'SENDER_SHOULD_BE_AMM_POOL': 8952,
        'NOT_ENOUGH_VALUE_FOR_FEES': 12793,
        'ADDRESS_NOT_ON_BASECHAIN': 14017,
        'JETTONS_SENT_TO_TON_VAULT': 39585,
        'BAD_LIQUIDITY_AMOUNT': 45722,
        'ERROR_WRONG_OP': 65535,
    }

    readonly address: c.Address
    readonly init: { code: c.Cell, data: c.Cell } | undefined

    protected constructor(address: c.Address, init?: { code: c.Cell, data: c.Cell }) {
        this.address = address;
        this.init = init;
    }

    static fromAddress(address: c.Address) {
        return new TonVault(address);
    }

    static fromStorage(emptyStorage: {
        config: CellRef<DexConfig>
    }, deployedOptions?: DeployedAddrOptions) {
        const initialState = {
            code: deployedOptions?.overrideContractCode ?? TonVault.CodeCell,
            data: TonVaultStorage.toCell(TonVaultStorage.create(emptyStorage)),
        };
        const address = calculateDeployedAddress(initialState.code, initialState.data, deployedOptions ?? {});
        return new TonVault(address, initialState);
    }

    static createCellOfPayoutFromPool(body: {
        otherVault: c.Address
        amount: coins
        receiver: c.Address
        payloadToForward: c.Cell | null
    }) {
        return PayoutFromPool.toCell(PayoutFromPool.create(body));
    }

    static createCellOfSwapRequestTon(body: {
        amount: coins
        action: CellRef<SwapRequest>
    }) {
        return SwapRequestTon.toCell(SwapRequestTon.create(body));
    }

    static createCellOfAddLiquidityPartTon(body: {
        amountIn: coins
        destination: LiquidityDepositWithInitData
        additionalParams: CellRef<LpAdditionalParams>
        lpTokensReceiver: c.Address | null
    }) {
        return AddLiquidityPartTon.toCell(AddLiquidityPartTon.create(body));
    }

    static createCellOfJettonNotifyToVault(body: {
        queryId: uint64
        jettonAmount: coins
        transferInitiator: c.Address
        forwardPayload: ForwardPayloadRemainder
    }) {
        return JettonNotifyToVault.toCell(JettonNotifyToVault.create(body));
    }

    async sendDeploy(provider: ContractProvider, via: Sender, msgValue: coins, extraOptions?: ExtraSendOptions) {
        return provider.internal(via, {
            value: msgValue,
            body: c.Cell.EMPTY,
            ...extraOptions
        });
    }

    async sendPayoutFromPool(provider: ContractProvider, via: Sender, msgValue: coins, body: {
        otherVault: c.Address
        amount: coins
        receiver: c.Address
        payloadToForward: c.Cell | null
    }, extraOptions?: ExtraSendOptions) {
        return provider.internal(via, {
            value: msgValue,
            body: PayoutFromPool.toCell(PayoutFromPool.create(body)),
            ...extraOptions
        });
    }

    async sendSwapRequestTon(provider: ContractProvider, via: Sender, msgValue: coins, body: {
        amount: coins
        action: CellRef<SwapRequest>
    }, extraOptions?: ExtraSendOptions) {
        return provider.internal(via, {
            value: msgValue,
            body: SwapRequestTon.toCell(SwapRequestTon.create(body)),
            ...extraOptions
        });
    }

    async sendAddLiquidityPartTon(provider: ContractProvider, via: Sender, msgValue: coins, body: {
        amountIn: coins
        destination: LiquidityDepositWithInitData
        additionalParams: CellRef<LpAdditionalParams>
        lpTokensReceiver: c.Address | null
    }, extraOptions?: ExtraSendOptions) {
        return provider.internal(via, {
            value: msgValue,
            body: AddLiquidityPartTon.toCell(AddLiquidityPartTon.create(body)),
            ...extraOptions
        });
    }

    async sendJettonNotifyToVault(provider: ContractProvider, via: Sender, msgValue: coins, body: {
        queryId: uint64
        jettonAmount: coins
        transferInitiator: c.Address
        forwardPayload: ForwardPayloadRemainder
    }, extraOptions?: ExtraSendOptions) {
        return provider.internal(via, {
            value: msgValue,
            body: JettonNotifyToVault.toCell(JettonNotifyToVault.create(body)),
            ...extraOptions
        });
    }
}
