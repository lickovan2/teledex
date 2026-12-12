// AUTO-GENERATED, do not edit
// It's a TypeScript wrapper for a JettonVault contract in Tolk.
/* eslint-disable */

import * as c from '@ton/core';
import { beginCell, ContractProvider, Sender, SendMode } from '@ton/core';

// ————————————————————————————————————————————
//   predefined types and functions
//

type RemainingBitsAndRefs = c.Slice

export type any_address = c.Address | c.ExternalAddress | 'none'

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

function storeTolkAddressAny(a: any_address, b: c.Builder): void {
    let maybe_addr = a === 'none' ? null : a;
    b.storeAddress(maybe_addr);
}

function loadTolkAddressAny(s: c.Slice): any_address {
    let maybe_addr = s.loadAddressAny();
    return maybe_addr === null ? 'none' : maybe_addr;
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

    readNullable<T>(readFn_T: (r: StackReader) => T): T | null {
        if (this.tuple[0].type === 'null') {
            this.tuple.shift();
            return null;
        }
        return readFn_T(this);
    }
}

// ————————————————————————————————————————————
//   auto-generated serializers to/from cells
//

type coins = bigint

type uint32 = bigint
type uint64 = bigint

/**
 > struct JettonVaultInfo {
 >     jettonMaster: address
 >     jettonWallet: address?
 > }
 */
export interface JettonVaultInfo {
    readonly $: 'JettonVaultInfo'
    jettonMaster: c.Address
    jettonWallet: c.Address | null
}

export const JettonVaultInfo = {
    create(args: {
        jettonMaster: c.Address
        jettonWallet: c.Address | null
    }): JettonVaultInfo {
        return {
            $: 'JettonVaultInfo',
            ...args
        }
    },
    fromSlice(s: c.Slice): JettonVaultInfo {
        return {
            $: 'JettonVaultInfo',
            jettonMaster: s.loadAddress(),
            jettonWallet: s.loadMaybeAddress(),
        }
    },
    store(self: JettonVaultInfo, b: c.Builder): void {
        b.storeAddress(self.jettonMaster);
        b.storeAddress(self.jettonWallet);
    },
    toCell(self: JettonVaultInfo): c.Cell {
        return makeCellFrom<JettonVaultInfo>(self, JettonVaultInfo.store);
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
 > struct (0xd53276db) ReturnExcessesBack {
 >     queryId: uint64
 > }
 */
export interface ReturnExcessesBack {
    readonly $: 'ReturnExcessesBack'
    queryId: uint64
}

export const ReturnExcessesBack = {
    PREFIX: 0xd53276db,

    create(args: {
        queryId: uint64
    }): ReturnExcessesBack {
        return {
            $: 'ReturnExcessesBack',
            ...args
        }
    },
    fromSlice(s: c.Slice): ReturnExcessesBack {
        loadAndCheckPrefix32(s, 0xd53276db, 'ReturnExcessesBack');
        return {
            $: 'ReturnExcessesBack',
            queryId: s.loadUintBig(64),
        }
    },
    store(self: ReturnExcessesBack, b: c.Builder): void {
        b.storeUint(0xd53276db, 32);
        b.storeUint(self.queryId, 64);
    },
    toCell(self: ReturnExcessesBack): c.Cell {
        return makeCellFrom<ReturnExcessesBack>(self, ReturnExcessesBack.store);
    }
}

/**
 > struct (0x2c76b973) RequestWalletAddress {
 >     queryId: uint64
 >     ownerAddress: address
 >     includeOwnerAddress: bool
 > }
 */
export interface RequestWalletAddress {
    readonly $: 'RequestWalletAddress'
    queryId: uint64
    ownerAddress: c.Address
    includeOwnerAddress: boolean
}

export const RequestWalletAddress = {
    PREFIX: 0x2c76b973,

    create(args: {
        queryId: uint64
        ownerAddress: c.Address
        includeOwnerAddress: boolean
    }): RequestWalletAddress {
        return {
            $: 'RequestWalletAddress',
            ...args
        }
    },
    fromSlice(s: c.Slice): RequestWalletAddress {
        loadAndCheckPrefix32(s, 0x2c76b973, 'RequestWalletAddress');
        return {
            $: 'RequestWalletAddress',
            queryId: s.loadUintBig(64),
            ownerAddress: s.loadAddress(),
            includeOwnerAddress: s.loadBoolean(),
        }
    },
    store(self: RequestWalletAddress, b: c.Builder): void {
        b.storeUint(0x2c76b973, 32);
        b.storeUint(self.queryId, 64);
        b.storeAddress(self.ownerAddress);
        b.storeBit(self.includeOwnerAddress);
    },
    toCell(self: RequestWalletAddress): c.Cell {
        return makeCellFrom<RequestWalletAddress>(self, RequestWalletAddress.store);
    }
}

/**
 > struct (0xd1735400) ResponseWalletAddress {
 >     queryId: uint64
 >     jettonWalletAddress: any_address
 >     ownerAddress: Cell<address>?
 > }
 */
export interface ResponseWalletAddress {
    readonly $: 'ResponseWalletAddress'
    queryId: uint64
    jettonWalletAddress: any_address
    ownerAddress: CellRef<c.Address> | null
}

export const ResponseWalletAddress = {
    PREFIX: 0xd1735400,

    create(args: {
        queryId: uint64
        jettonWalletAddress: any_address
        ownerAddress: CellRef<c.Address> | null
    }): ResponseWalletAddress {
        return {
            $: 'ResponseWalletAddress',
            ...args
        }
    },
    fromSlice(s: c.Slice): ResponseWalletAddress {
        loadAndCheckPrefix32(s, 0xd1735400, 'ResponseWalletAddress');
        return {
            $: 'ResponseWalletAddress',
            queryId: s.loadUintBig(64),
            jettonWalletAddress: loadTolkAddressAny(s),
            ownerAddress: s.loadBoolean() ? loadCellRef<c.Address>(s,
                (s) => s.loadAddress()
            ) : null,
        }
    },
    store(self: ResponseWalletAddress, b: c.Builder): void {
        b.storeUint(0xd1735400, 32);
        b.storeUint(self.queryId, 64);
        storeTolkAddressAny(self.jettonWalletAddress, b);
        storeTolkNullable<CellRef<c.Address>>(self.ownerAddress, b,
            (v,b) => { storeCellRef<c.Address>(v, b,
                (v,b) => b.storeAddress(v)
            ); }
        );
    },
    toCell(self: ResponseWalletAddress): c.Cell {
        return makeCellFrom<ResponseWalletAddress>(self, ResponseWalletAddress.store);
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
 > struct (0x2fa7b5e1) InitJettonVault {
 >     queryId: uint64
 > }
 */
export interface InitJettonVault {
    readonly $: 'InitJettonVault'
    queryId: uint64
}

export const InitJettonVault = {
    PREFIX: 0x2fa7b5e1,

    create(args: {
        queryId: uint64
    }): InitJettonVault {
        return {
            $: 'InitJettonVault',
            ...args
        }
    },
    fromSlice(s: c.Slice): InitJettonVault {
        loadAndCheckPrefix32(s, 0x2fa7b5e1, 'InitJettonVault');
        return {
            $: 'InitJettonVault',
            queryId: s.loadUintBig(64),
        }
    },
    store(self: InitJettonVault, b: c.Builder): void {
        b.storeUint(0x2fa7b5e1, 32);
        b.storeUint(self.queryId, 64);
    },
    toCell(self: InitJettonVault): c.Cell {
        return makeCellFrom<InitJettonVault>(self, InitJettonVault.store);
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
 > struct JettonVaultStorage {
 >     jettonMaster: address
 >     jettonWallet: address?
 >     config: Cell<DexConfig>
 > }
 */
export interface JettonVaultStorage {
    readonly $: 'JettonVaultStorage'
    jettonMaster: c.Address
    jettonWallet: c.Address | null
    config: CellRef<DexConfig>
}

export const JettonVaultStorage = {
    create(args: {
        jettonMaster: c.Address
        jettonWallet: c.Address | null
        config: CellRef<DexConfig>
    }): JettonVaultStorage {
        return {
            $: 'JettonVaultStorage',
            ...args
        }
    },
    fromSlice(s: c.Slice): JettonVaultStorage {
        return {
            $: 'JettonVaultStorage',
            jettonMaster: s.loadAddress(),
            jettonWallet: s.loadMaybeAddress(),
            config: loadCellRef<DexConfig>(s, DexConfig.fromSlice),
        }
    },
    store(self: JettonVaultStorage, b: c.Builder): void {
        b.storeAddress(self.jettonMaster);
        b.storeAddress(self.jettonWallet);
        storeCellRef<DexConfig>(self.config, b, DexConfig.store);
    },
    toCell(self: JettonVaultStorage): c.Cell {
        return makeCellFrom<JettonVaultStorage>(self, JettonVaultStorage.store);
    }
}

// ————————————————————————————————————————————
//    class JettonVault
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

export class JettonVault implements c.Contract {
    static CodeCell = c.Cell.fromBase64('te6ccgECEQEABKsAART/APSkE/S88sgLAQIBYgIDA/jQ+JHyQCDXLCObFoTk4wLXLCA6e9ME4wLXLCF9Pa8Mjkkx7UTQAdcLPwH6SPpQMG6OGTD4ksjPhQj6UoIQ1TJ2288Ljss/yYBC+wDh+CjIz4UIEvpSghAsdrlzzwuOEss/+lLPgcmAQPsA4NcsJouaoATjAjCEDwHHAPL0BAUGAgFiDxAD+jHtRNAB0z/6APpIBPpIMfpQ10whbo49WzP4km2LBCXIz5A+KfqWFss/UAT6AhT6UhT6VBL0AM+EIM7JyM+FCBL6UnHPC27MyYBC+wD4D4IAmqLy8OD4kljHBeMDggCapFR0MpVbggCapO3junN/7RGK7UHt8QHy/yDjAl8EBwgJAfwx7UTQAfpI+gD6SPQF+Cgg+kQxJfpEMbyRBN8F+kgx+lDXTIEi+PiSItDXTMjPjAAUAskJyPpSGvpSz4gAIBjMEszJUAfIz4TQzMz5FsjPigBAy//PUBXHBRXy9G0kbrNxcOMEBcj0AM9QIsiLwPin6lAAAAAAAAAACM8WUAUOAHox7UTQ+kj6UIIAmqP4kiTHBfL0A9M/MfpAMAFulyDXLAUxwwCRcOKOESDXLAUx8okByPpS+lTOye1U4F8DAHgwM/iSbYsEJcjPkD4p+pYWyz9QBPoCFPpSFPpUEvQAz4QgzsnIz4UIEvpScc8LbszJgEL7APgPgTbZ8vAC1jAE0gABk9dM0N7XLCX9NAAMjin6SPpQ1ywCl/oA9ASBAISe1ywGkvI/4fpQ+gCBAIXiAdMf9AT0BIEAho4f1ywjJgRf5JLyP+H6SPoA0z/U+lBtBm1tRXZQQ4EAh+IB0fiXgQCGWLrjD0EwCgsAcPiSbYsEJMjPkD4p+pYYyz9QBvoCFvpSE/pUFPQAz4QgEs7JyM+FCBL6UnHPC27MyYBC+wD4D/LwAfg8Jm6zVBB54wQg+kQwwwCRf5gn+kQwwwDDAOKWXwgzgTbBjteBIyhw+DaBAIUlupFxmyVukXGVJddlpgLi4oEAhSa6kXKRceKBOKRw+DZ6gQ+gcPg4oBKogRlkcPg2eoEPoHD4OKCCCvrwgKASqKCgHLmWXwczgTbA4w7iDAHMNjY2JG6zVBBX4wQg+kQwll8GM4E2wY7NgSMocPg2gR9AcPg2gUB0cPg2oIEjKHD4NqB6gQ+gcPg4pwOgggiYloCggRlkcPg2eoEPoHD4OKCCCvrwgKCqAKCgFLmWXwUzgTbA4w7iDQCWyIEAhFAEupoCz4FQBPoCEvQAmQLPgxT6VFj6AuISyx/0APQAyW3Iz5KwvWjiJfoCF/pSzBX0AMnIz4UIFfpScc8LbhTMyYBA+wBwANyAQPgoIPpEMST6RDG8kSiTKFBD4gXI+lIWyz/JKtDUMddMbW0GyPpSGPpSUAT6AlAF+gIUzBnMz4SAE/QAEvQAySTIz4kIAVMoyM+E0MzM+RbPC/+BAIzPC3QYzMzPk56NHX5QBvoCzMlQBPsAcABE+gIU+lIS+lT0AFAD+gISzsnIz4UIEvpScc8LbszJgED7AAAftZn9qJofSQY/ShqGOi3WcAAZtPg9qJofSR9KGoY6MA==');

    static Errors = {
        'SENDER_SHOULD_BE_AMM_POOL': 8952,
        'SENDER_IS_NOT_THE_VAULT_JETTON_WALLET': 14041,
        'VAULT_NOT_INITIALIZED': 39586,
        'SENDER_IS_NOT_JETTON_MASTER': 39587,
        'ERROR_WRONG_OP': 65535,
    }

    readonly address: c.Address
    readonly init: { code: c.Cell, data: c.Cell } | undefined

    protected constructor(address: c.Address, init?: { code: c.Cell, data: c.Cell }) {
        this.address = address;
        this.init = init;
    }

    static fromAddress(address: c.Address) {
        return new JettonVault(address);
    }

    static fromStorage(emptyStorage: {
        jettonMaster: c.Address
        jettonWallet: c.Address | null
        config: CellRef<DexConfig>
    }, deployedOptions?: DeployedAddrOptions) {
        const initialState = {
            code: deployedOptions?.overrideContractCode ?? JettonVault.CodeCell,
            data: JettonVaultStorage.toCell(JettonVaultStorage.create(emptyStorage)),
        };
        const address = calculateDeployedAddress(initialState.code, initialState.data, deployedOptions ?? {});
        return new JettonVault(address, initialState);
    }

    static createCellOfJettonNotifyToVault(body: {
        queryId: uint64
        jettonAmount: coins
        transferInitiator: c.Address
        forwardPayload: ForwardPayloadRemainder
    }) {
        return JettonNotifyToVault.toCell(JettonNotifyToVault.create(body));
    }

    static createCellOfPayoutFromPool(body: {
        otherVault: c.Address
        amount: coins
        receiver: c.Address
        payloadToForward: c.Cell | null
    }) {
        return PayoutFromPool.toCell(PayoutFromPool.create(body));
    }

    static createCellOfInitJettonVault(body: {
        queryId: uint64
    }) {
        return InitJettonVault.toCell(InitJettonVault.create(body));
    }

    static createCellOfResponseWalletAddress(body: {
        queryId: uint64
        jettonWalletAddress: any_address
        ownerAddress: CellRef<c.Address> | null
    }) {
        return ResponseWalletAddress.toCell(ResponseWalletAddress.create(body));
    }

    async sendDeploy(provider: ContractProvider, via: Sender, msgValue: coins, extraOptions?: ExtraSendOptions) {
        return provider.internal(via, {
            value: msgValue,
            body: c.Cell.EMPTY,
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

    async sendInitJettonVault(provider: ContractProvider, via: Sender, msgValue: coins, body: {
        queryId: uint64
    }, extraOptions?: ExtraSendOptions) {
        return provider.internal(via, {
            value: msgValue,
            body: InitJettonVault.toCell(InitJettonVault.create(body)),
            ...extraOptions
        });
    }

    async sendResponseWalletAddress(provider: ContractProvider, via: Sender, msgValue: coins, body: {
        queryId: uint64
        jettonWalletAddress: any_address
        ownerAddress: CellRef<c.Address> | null
    }, extraOptions?: ExtraSendOptions) {
        return provider.internal(via, {
            value: msgValue,
            body: ResponseWalletAddress.toCell(ResponseWalletAddress.create(body)),
            ...extraOptions
        });
    }

    async getVaultInfo(provider: ContractProvider): Promise<JettonVaultInfo> {
        const r = StackReader.fromGetMethod(2, await provider.get('vaultInfo', []));
        return ({
            $: 'JettonVaultInfo',
            jettonMaster: r.readSlice().loadAddress(),
            jettonWallet: r.readNullable<c.Address>(
                (r) => r.readSlice().loadAddress()
            ),
        });
    }

    async getIsInitialized(provider: ContractProvider): Promise<boolean> {
        const r = StackReader.fromGetMethod(1, await provider.get('isInitialized', []));
        return r.readBoolean();
    }
}
