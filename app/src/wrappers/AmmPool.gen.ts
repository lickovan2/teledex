// AUTO-GENERATED, do not edit
// It's a TypeScript wrapper for a AmmPool contract in Tolk.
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

type uint16 = bigint
type uint32 = bigint
type uint64 = bigint

/**
 > struct PoolData {
 >     lowerVault: address
 >     higherVault: address
 >     lowerReserve: coins
 >     higherReserve: coins
 >     totalSupply: coins
 >     protocolFeeBps: uint16
 >     lowerProtocolFee: coins
 >     higherProtocolFee: coins
 > }
 */
export interface PoolData {
    readonly $: 'PoolData'
    lowerVault: c.Address
    higherVault: c.Address
    lowerReserve: coins
    higherReserve: coins
    totalSupply: coins
    protocolFeeBps: uint16
    lowerProtocolFee: coins
    higherProtocolFee: coins
}

export const PoolData = {
    create(args: {
        lowerVault: c.Address
        higherVault: c.Address
        lowerReserve: coins
        higherReserve: coins
        totalSupply: coins
        protocolFeeBps: uint16
        lowerProtocolFee: coins
        higherProtocolFee: coins
    }): PoolData {
        return {
            $: 'PoolData',
            ...args
        }
    },
    fromSlice(s: c.Slice): PoolData {
        return {
            $: 'PoolData',
            lowerVault: s.loadAddress(),
            higherVault: s.loadAddress(),
            lowerReserve: s.loadCoins(),
            higherReserve: s.loadCoins(),
            totalSupply: s.loadCoins(),
            protocolFeeBps: s.loadUintBig(16),
            lowerProtocolFee: s.loadCoins(),
            higherProtocolFee: s.loadCoins(),
        }
    },
    store(self: PoolData, b: c.Builder): void {
        b.storeAddress(self.lowerVault);
        b.storeAddress(self.higherVault);
        b.storeCoins(self.lowerReserve);
        b.storeCoins(self.higherReserve);
        b.storeCoins(self.totalSupply);
        b.storeUint(self.protocolFeeBps, 16);
        b.storeCoins(self.lowerProtocolFee);
        b.storeCoins(self.higherProtocolFee);
    },
    toCell(self: PoolData): c.Cell {
        return makeCellFrom<PoolData>(self, PoolData.store);
    }
}

/**
 > struct LpJettonDataReply {
 >     totalSupply: int
 >     mintable: bool
 >     adminAddress: address?
 >     jettonContent: cell
 >     jettonWalletCode: cell
 > }
 */
export interface LpJettonDataReply {
    readonly $: 'LpJettonDataReply'
    totalSupply: bigint
    mintable: boolean
    adminAddress: c.Address | null
    jettonContent: c.Cell
    jettonWalletCode: c.Cell
}

export const LpJettonDataReply = {
    create(args: {
        totalSupply: bigint
        mintable: boolean
        adminAddress: c.Address | null
        jettonContent: c.Cell
        jettonWalletCode: c.Cell
    }): LpJettonDataReply {
        return {
            $: 'LpJettonDataReply',
            ...args
        }
    },
    fromSlice(s: c.Slice): LpJettonDataReply {
        throw new Error(`Can't unpack 'LpJettonDataReply' from cell, because 'LpJettonDataReply.totalSupply' is 'int' (not int32/uint64/etc.)`);
    },
    store(self: LpJettonDataReply, b: c.Builder): void {
        throw new Error(`Can't pack 'LpJettonDataReply' to cell, because 'self.totalSupply' is 'int' (not int32/uint64/etc.)`);
    },
    toCell(self: LpJettonDataReply): c.Cell {
        return makeCellFrom<LpJettonDataReply>(self, LpJettonDataReply.store);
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
 > struct (0x178d4519) LpJettonTransferInternal {
 >     queryId: uint64
 >     jettonAmount: coins
 >     transferInitiator: address
 >     sendAllTonsInNotifyFlag: bool
 >     sendExcessesTo: address?
 >     forwardTonAmount: coins
 >     forwardPayload: ForwardPayloadRemainder
 > }
 */
export interface LpJettonTransferInternal {
    readonly $: 'LpJettonTransferInternal'
    queryId: uint64
    jettonAmount: coins
    transferInitiator: c.Address
    sendAllTonsInNotifyFlag: boolean
    sendExcessesTo: c.Address | null
    forwardTonAmount: coins
    forwardPayload: ForwardPayloadRemainder
}

export const LpJettonTransferInternal = {
    PREFIX: 0x178d4519,

    create(args: {
        queryId: uint64
        jettonAmount: coins
        transferInitiator: c.Address
        sendAllTonsInNotifyFlag: boolean
        sendExcessesTo: c.Address | null
        forwardTonAmount: coins
        forwardPayload: ForwardPayloadRemainder
    }): LpJettonTransferInternal {
        return {
            $: 'LpJettonTransferInternal',
            ...args
        }
    },
    fromSlice(s: c.Slice): LpJettonTransferInternal {
        loadAndCheckPrefix32(s, 0x178d4519, 'LpJettonTransferInternal');
        return {
            $: 'LpJettonTransferInternal',
            queryId: s.loadUintBig(64),
            jettonAmount: s.loadCoins(),
            transferInitiator: s.loadAddress(),
            sendAllTonsInNotifyFlag: s.loadBoolean(),
            sendExcessesTo: s.loadMaybeAddress(),
            forwardTonAmount: s.loadCoins(),
            forwardPayload: ForwardPayloadRemainder.fromSlice(s),
        }
    },
    store(self: LpJettonTransferInternal, b: c.Builder): void {
        b.storeUint(0x178d4519, 32);
        b.storeUint(self.queryId, 64);
        b.storeCoins(self.jettonAmount);
        b.storeAddress(self.transferInitiator);
        b.storeBit(self.sendAllTonsInNotifyFlag);
        b.storeAddress(self.sendExcessesTo);
        b.storeCoins(self.forwardTonAmount);
        ForwardPayloadRemainder.store(self.forwardPayload, b);
    },
    toCell(self: LpJettonTransferInternal): c.Cell {
        return makeCellFrom<LpJettonTransferInternal>(self, LpJettonTransferInternal.store);
    }
}

/**
 > struct LiquidityWithdrawParameters {
 >     lowerAmountMin: coins
 >     higherAmountMin: coins
 >     timeout: uint32
 >     receiver: address
 >     liquidityWithdrawPayload: cell?
 > }
 */
export interface LiquidityWithdrawParameters {
    readonly $: 'LiquidityWithdrawParameters'
    lowerAmountMin: coins
    higherAmountMin: coins
    timeout: uint32
    receiver: c.Address
    liquidityWithdrawPayload: c.Cell | null
}

export const LiquidityWithdrawParameters = {
    create(args: {
        lowerAmountMin: coins
        higherAmountMin: coins
        timeout: uint32
        receiver: c.Address
        liquidityWithdrawPayload: c.Cell | null
    }): LiquidityWithdrawParameters {
        return {
            $: 'LiquidityWithdrawParameters',
            ...args
        }
    },
    fromSlice(s: c.Slice): LiquidityWithdrawParameters {
        return {
            $: 'LiquidityWithdrawParameters',
            lowerAmountMin: s.loadCoins(),
            higherAmountMin: s.loadCoins(),
            timeout: s.loadUintBig(32),
            receiver: s.loadAddress(),
            liquidityWithdrawPayload: s.loadBoolean() ? s.loadRef() : null,
        }
    },
    store(self: LiquidityWithdrawParameters, b: c.Builder): void {
        b.storeCoins(self.lowerAmountMin);
        b.storeCoins(self.higherAmountMin);
        b.storeUint(self.timeout, 32);
        b.storeAddress(self.receiver);
        storeTolkNullable<c.Cell>(self.liquidityWithdrawPayload, b,
            (v,b) => b.storeRef(v)
        );
    },
    toCell(self: LiquidityWithdrawParameters): c.Cell {
        return makeCellFrom<LiquidityWithdrawParameters>(self, LiquidityWithdrawParameters.store);
    }
}

/**
 > struct (0x7bdd97de) LiquidityWithdrawViaBurnNotification {
 >     queryId: uint64
 >     jettonAmount: coins
 >     burnInitiator: address
 >     sendExcessesTo: address?
 >     parameters: Cell<LiquidityWithdrawParameters>
 > }
 */
export interface LiquidityWithdrawViaBurnNotification {
    readonly $: 'LiquidityWithdrawViaBurnNotification'
    queryId: uint64
    jettonAmount: coins
    burnInitiator: c.Address
    sendExcessesTo: c.Address | null
    parameters: CellRef<LiquidityWithdrawParameters>
}

export const LiquidityWithdrawViaBurnNotification = {
    PREFIX: 0x7bdd97de,

    create(args: {
        queryId: uint64
        jettonAmount: coins
        burnInitiator: c.Address
        sendExcessesTo: c.Address | null
        parameters: CellRef<LiquidityWithdrawParameters>
    }): LiquidityWithdrawViaBurnNotification {
        return {
            $: 'LiquidityWithdrawViaBurnNotification',
            ...args
        }
    },
    fromSlice(s: c.Slice): LiquidityWithdrawViaBurnNotification {
        loadAndCheckPrefix32(s, 0x7bdd97de, 'LiquidityWithdrawViaBurnNotification');
        return {
            $: 'LiquidityWithdrawViaBurnNotification',
            queryId: s.loadUintBig(64),
            jettonAmount: s.loadCoins(),
            burnInitiator: s.loadAddress(),
            sendExcessesTo: s.loadMaybeAddress(),
            parameters: loadCellRef<LiquidityWithdrawParameters>(s, LiquidityWithdrawParameters.fromSlice),
        }
    },
    store(self: LiquidityWithdrawViaBurnNotification, b: c.Builder): void {
        b.storeUint(0x7bdd97de, 32);
        b.storeUint(self.queryId, 64);
        b.storeCoins(self.jettonAmount);
        b.storeAddress(self.burnInitiator);
        b.storeAddress(self.sendExcessesTo);
        storeCellRef<LiquidityWithdrawParameters>(self.parameters, b, LiquidityWithdrawParameters.store);
    },
    toCell(self: LiquidityWithdrawViaBurnNotification): c.Cell {
        return makeCellFrom<LiquidityWithdrawViaBurnNotification>(self, LiquidityWithdrawViaBurnNotification.store);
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
 > struct LiquidityDepositExtraFields {
 >     lpTokensReceiver: address
 >     contractId: uint64
 > }
 */
export interface LiquidityDepositExtraFields {
    readonly $: 'LiquidityDepositExtraFields'
    lpTokensReceiver: c.Address
    contractId: uint64
}

export const LiquidityDepositExtraFields = {
    create(args: {
        lpTokensReceiver: c.Address
        contractId: uint64
    }): LiquidityDepositExtraFields {
        return {
            $: 'LiquidityDepositExtraFields',
            ...args
        }
    },
    fromSlice(s: c.Slice): LiquidityDepositExtraFields {
        return {
            $: 'LiquidityDepositExtraFields',
            lpTokensReceiver: s.loadAddress(),
            contractId: s.loadUintBig(64),
        }
    },
    store(self: LiquidityDepositExtraFields, b: c.Builder): void {
        b.storeAddress(self.lpTokensReceiver);
        b.storeUint(self.contractId, 64);
    },
    toCell(self: LiquidityDepositExtraFields): c.Cell {
        return makeCellFrom<LiquidityDepositExtraFields>(self, LiquidityDepositExtraFields.store);
    }
}

/**
 > struct (0x642b7d07) NotifyPoolAboutLiquidityDeposit {
 >     lowerAmount: coins
 >     higherAmount: coins
 >     extra: Cell<LiquidityDepositExtraFields>
 >     lowerAdditionalParams: Cell<LpAdditionalParams>
 >     higherAdditionalParams: Cell<LpAdditionalParams>
 > }
 */
export interface NotifyPoolAboutLiquidityDeposit {
    readonly $: 'NotifyPoolAboutLiquidityDeposit'
    lowerAmount: coins
    higherAmount: coins
    extra: CellRef<LiquidityDepositExtraFields>
    lowerAdditionalParams: CellRef<LpAdditionalParams>
    higherAdditionalParams: CellRef<LpAdditionalParams>
}

export const NotifyPoolAboutLiquidityDeposit = {
    PREFIX: 0x642b7d07,

    create(args: {
        lowerAmount: coins
        higherAmount: coins
        extra: CellRef<LiquidityDepositExtraFields>
        lowerAdditionalParams: CellRef<LpAdditionalParams>
        higherAdditionalParams: CellRef<LpAdditionalParams>
    }): NotifyPoolAboutLiquidityDeposit {
        return {
            $: 'NotifyPoolAboutLiquidityDeposit',
            ...args
        }
    },
    fromSlice(s: c.Slice): NotifyPoolAboutLiquidityDeposit {
        loadAndCheckPrefix32(s, 0x642b7d07, 'NotifyPoolAboutLiquidityDeposit');
        return {
            $: 'NotifyPoolAboutLiquidityDeposit',
            lowerAmount: s.loadCoins(),
            higherAmount: s.loadCoins(),
            extra: loadCellRef<LiquidityDepositExtraFields>(s, LiquidityDepositExtraFields.fromSlice),
            lowerAdditionalParams: loadCellRef<LpAdditionalParams>(s, LpAdditionalParams.fromSlice),
            higherAdditionalParams: loadCellRef<LpAdditionalParams>(s, LpAdditionalParams.fromSlice),
        }
    },
    store(self: NotifyPoolAboutLiquidityDeposit, b: c.Builder): void {
        b.storeUint(0x642b7d07, 32);
        b.storeCoins(self.lowerAmount);
        b.storeCoins(self.higherAmount);
        storeCellRef<LiquidityDepositExtraFields>(self.extra, b, LiquidityDepositExtraFields.store);
        storeCellRef<LpAdditionalParams>(self.lowerAdditionalParams, b, LpAdditionalParams.store);
        storeCellRef<LpAdditionalParams>(self.higherAdditionalParams, b, LpAdditionalParams.store);
    },
    toCell(self: NotifyPoolAboutLiquidityDeposit): c.Cell {
        return makeCellFrom<NotifyPoolAboutLiquidityDeposit>(self, NotifyPoolAboutLiquidityDeposit.store);
    }
}

/**
 > struct RefundSides {
 >     refundLower: bool
 >     refundHigher: bool
 >     lowerPayload: cell?
 >     higherPayload: cell?
 > }
 */
export interface RefundSides {
    readonly $: 'RefundSides'
    refundLower: boolean
    refundHigher: boolean
    lowerPayload: c.Cell | null
    higherPayload: c.Cell | null
}

export const RefundSides = {
    create(args: {
        refundLower: boolean
        refundHigher: boolean
        lowerPayload: c.Cell | null
        higherPayload: c.Cell | null
    }): RefundSides {
        return {
            $: 'RefundSides',
            ...args
        }
    },
    fromSlice(s: c.Slice): RefundSides {
        return {
            $: 'RefundSides',
            refundLower: s.loadBoolean(),
            refundHigher: s.loadBoolean(),
            lowerPayload: s.loadBoolean() ? s.loadRef() : null,
            higherPayload: s.loadBoolean() ? s.loadRef() : null,
        }
    },
    store(self: RefundSides, b: c.Builder): void {
        b.storeBit(self.refundLower);
        b.storeBit(self.refundHigher);
        storeTolkNullable<c.Cell>(self.lowerPayload, b,
            (v,b) => b.storeRef(v)
        );
        storeTolkNullable<c.Cell>(self.higherPayload, b,
            (v,b) => b.storeRef(v)
        );
    },
    toCell(self: RefundSides): c.Cell {
        return makeCellFrom<RefundSides>(self, RefundSides.store);
    }
}

/**
 > struct (0x3e9d7a54) RefundLiquidityPart {
 >     lowerAmount: coins
 >     higherAmount: coins
 >     extra: Cell<LiquidityDepositExtraFields>
 >     sides: Cell<RefundSides>
 > }
 */
export interface RefundLiquidityPart {
    readonly $: 'RefundLiquidityPart'
    lowerAmount: coins
    higherAmount: coins
    extra: CellRef<LiquidityDepositExtraFields>
    sides: CellRef<RefundSides>
}

export const RefundLiquidityPart = {
    PREFIX: 0x3e9d7a54,

    create(args: {
        lowerAmount: coins
        higherAmount: coins
        extra: CellRef<LiquidityDepositExtraFields>
        sides: CellRef<RefundSides>
    }): RefundLiquidityPart {
        return {
            $: 'RefundLiquidityPart',
            ...args
        }
    },
    fromSlice(s: c.Slice): RefundLiquidityPart {
        loadAndCheckPrefix32(s, 0x3e9d7a54, 'RefundLiquidityPart');
        return {
            $: 'RefundLiquidityPart',
            lowerAmount: s.loadCoins(),
            higherAmount: s.loadCoins(),
            extra: loadCellRef<LiquidityDepositExtraFields>(s, LiquidityDepositExtraFields.fromSlice),
            sides: loadCellRef<RefundSides>(s, RefundSides.fromSlice),
        }
    },
    store(self: RefundLiquidityPart, b: c.Builder): void {
        b.storeUint(0x3e9d7a54, 32);
        b.storeCoins(self.lowerAmount);
        b.storeCoins(self.higherAmount);
        storeCellRef<LiquidityDepositExtraFields>(self.extra, b, LiquidityDepositExtraFields.store);
        storeCellRef<RefundSides>(self.sides, b, RefundSides.store);
    },
    toCell(self: RefundLiquidityPart): c.Cell {
        return makeCellFrom<RefundLiquidityPart>(self, RefundLiquidityPart.store);
    }
}

/**
 > struct (0x4c5b9e32) CollectProtocolFees {
 >     queryId: uint64
 >     receiver: address
 > }
 */
export interface CollectProtocolFees {
    readonly $: 'CollectProtocolFees'
    queryId: uint64
    receiver: c.Address
}

export const CollectProtocolFees = {
    PREFIX: 0x4c5b9e32,

    create(args: {
        queryId: uint64
        receiver: c.Address
    }): CollectProtocolFees {
        return {
            $: 'CollectProtocolFees',
            ...args
        }
    },
    fromSlice(s: c.Slice): CollectProtocolFees {
        loadAndCheckPrefix32(s, 0x4c5b9e32, 'CollectProtocolFees');
        return {
            $: 'CollectProtocolFees',
            queryId: s.loadUintBig(64),
            receiver: s.loadAddress(),
        }
    },
    store(self: CollectProtocolFees, b: c.Builder): void {
        b.storeUint(0x4c5b9e32, 32);
        b.storeUint(self.queryId, 64);
        b.storeAddress(self.receiver);
    },
    toCell(self: CollectProtocolFees): c.Cell {
        return makeCellFrom<CollectProtocolFees>(self, CollectProtocolFees.store);
    }
}

/**
 > struct (0x1d2e6f73) SetProtocolFee {
 >     queryId: uint64
 >     newProtocolFeeBps: uint16
 > }
 */
export interface SetProtocolFee {
    readonly $: 'SetProtocolFee'
    queryId: uint64
    newProtocolFeeBps: uint16
}

export const SetProtocolFee = {
    PREFIX: 0x1d2e6f73,

    create(args: {
        queryId: uint64
        newProtocolFeeBps: uint16
    }): SetProtocolFee {
        return {
            $: 'SetProtocolFee',
            ...args
        }
    },
    fromSlice(s: c.Slice): SetProtocolFee {
        loadAndCheckPrefix32(s, 0x1d2e6f73, 'SetProtocolFee');
        return {
            $: 'SetProtocolFee',
            queryId: s.loadUintBig(64),
            newProtocolFeeBps: s.loadUintBig(16),
        }
    },
    store(self: SetProtocolFee, b: c.Builder): void {
        b.storeUint(0x1d2e6f73, 32);
        b.storeUint(self.queryId, 64);
        b.storeUint(self.newProtocolFeeBps, 16);
    },
    toCell(self: SetProtocolFee): c.Cell {
        return makeCellFrom<SetProtocolFee>(self, SetProtocolFee.store);
    }
}

/**
 > struct PoolFees {
 >     protocolFeeBps: uint16
 >     lowerProtocolFee: coins
 >     higherProtocolFee: coins
 > }
 */
export interface PoolFees {
    readonly $: 'PoolFees'
    protocolFeeBps: uint16
    lowerProtocolFee: coins
    higherProtocolFee: coins
}

export const PoolFees = {
    create(args: {
        protocolFeeBps: uint16
        lowerProtocolFee: coins
        higherProtocolFee: coins
    }): PoolFees {
        return {
            $: 'PoolFees',
            ...args
        }
    },
    fromSlice(s: c.Slice): PoolFees {
        return {
            $: 'PoolFees',
            protocolFeeBps: s.loadUintBig(16),
            lowerProtocolFee: s.loadCoins(),
            higherProtocolFee: s.loadCoins(),
        }
    },
    store(self: PoolFees, b: c.Builder): void {
        b.storeUint(self.protocolFeeBps, 16);
        b.storeCoins(self.lowerProtocolFee);
        b.storeCoins(self.higherProtocolFee);
    },
    toCell(self: PoolFees): c.Cell {
        return makeCellFrom<PoolFees>(self, PoolFees.store);
    }
}

/**
 > struct AmmPoolStorage {
 >     lowerVault: address
 >     higherVault: address
 >     lowerSideReserve: coins
 >     higherSideReserve: coins
 >     totalSupply: coins
 >     fees: Cell<PoolFees>
 >     config: Cell<DexConfig>
 > }
 */
export interface AmmPoolStorage {
    readonly $: 'AmmPoolStorage'
    lowerVault: c.Address
    higherVault: c.Address
    lowerSideReserve: coins
    higherSideReserve: coins
    totalSupply: coins
    fees: CellRef<PoolFees>
    config: CellRef<DexConfig>
}

export const AmmPoolStorage = {
    create(args: {
        lowerVault: c.Address
        higherVault: c.Address
        lowerSideReserve: coins
        higherSideReserve: coins
        totalSupply: coins
        fees: CellRef<PoolFees>
        config: CellRef<DexConfig>
    }): AmmPoolStorage {
        return {
            $: 'AmmPoolStorage',
            ...args
        }
    },
    fromSlice(s: c.Slice): AmmPoolStorage {
        return {
            $: 'AmmPoolStorage',
            lowerVault: s.loadAddress(),
            higherVault: s.loadAddress(),
            lowerSideReserve: s.loadCoins(),
            higherSideReserve: s.loadCoins(),
            totalSupply: s.loadCoins(),
            fees: loadCellRef<PoolFees>(s, PoolFees.fromSlice),
            config: loadCellRef<DexConfig>(s, DexConfig.fromSlice),
        }
    },
    store(self: AmmPoolStorage, b: c.Builder): void {
        b.storeAddress(self.lowerVault);
        b.storeAddress(self.higherVault);
        b.storeCoins(self.lowerSideReserve);
        b.storeCoins(self.higherSideReserve);
        b.storeCoins(self.totalSupply);
        storeCellRef<PoolFees>(self.fees, b, PoolFees.store);
        storeCellRef<DexConfig>(self.config, b, DexConfig.store);
    },
    toCell(self: AmmPoolStorage): c.Cell {
        return makeCellFrom<AmmPoolStorage>(self, AmmPoolStorage.store);
    }
}

// ————————————————————————————————————————————
//    class AmmPool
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

export class AmmPool implements c.Contract {
    static CodeCell = c.Cell.fromBase64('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');

    static Errors = {
        'ERROR_NOT_VALID_WALLET': 74,
        'INSUFFICIENT_RESERVES_FOR_EXACT_OUT_VALUE': 5596,
        'MULTIHOP_SWAP_SENDER_MUST_BE_POOL': 8254,
        'NOT_ENOUGH_VALUE_FOR_FEES': 12793,
        'MULTIHOP_SWAP_OUT_VAULT_MUST_BE_NEXT_POOL_VAULT': 21392,
        'MSG_NOT_FROM_VAULTS': 23922,
        'SWAP_SENDER_MUST_BE_VAULT': 33275,
        'NO_LIQUIDITY_IN_POOL': 34638,
        'BAD_LIQUIDITY_AMOUNT': 45722,
        'BAD_LIQUIDITY_DEPOSIT_NOTIFY_MSG_SENDER': 48988,
        'SENDER_IS_NOT_FACTORY': 50001,
        'PROTOCOL_FEE_CAN_ONLY_DECREASE': 50002,
        'LIQUIDITY_WITHDRAWAL_TIMEOUT_EXCEEDED': 54536,
        'WITHDRAWN_LIQUIDITY_AMOUNT_IS_LESS_THAN_LIMIT': 57106,
        'ERROR_WRONG_OP': 65535,
    }

    readonly address: c.Address
    readonly init: { code: c.Cell, data: c.Cell } | undefined

    protected constructor(address: c.Address, init?: { code: c.Cell, data: c.Cell }) {
        this.address = address;
        this.init = init;
    }

    static fromAddress(address: c.Address) {
        return new AmmPool(address);
    }

    static fromStorage(emptyStorage: {
        lowerVault: c.Address
        higherVault: c.Address
        lowerSideReserve: coins
        higherSideReserve: coins
        totalSupply: coins
        fees: CellRef<PoolFees>
        config: CellRef<DexConfig>
    }, deployedOptions?: DeployedAddrOptions) {
        const initialState = {
            code: deployedOptions?.overrideContractCode ?? AmmPool.CodeCell,
            data: AmmPoolStorage.toCell(AmmPoolStorage.create(emptyStorage)),
        };
        const address = calculateDeployedAddress(initialState.code, initialState.data, deployedOptions ?? {});
        return new AmmPool(address, initialState);
    }

    static createCellOfNotifyPoolAboutLiquidityDeposit(body: {
        lowerAmount: coins
        higherAmount: coins
        extra: CellRef<LiquidityDepositExtraFields>
        lowerAdditionalParams: CellRef<LpAdditionalParams>
        higherAdditionalParams: CellRef<LpAdditionalParams>
    }) {
        return NotifyPoolAboutLiquidityDeposit.toCell(NotifyPoolAboutLiquidityDeposit.create(body));
    }

    static createCellOfSwapIn(body: {
        amount: coins
        receiver: c.Address
        swap: CellRef<Swap>
        multihopInfo: CellRef<MultihopInfo> | null
    }) {
        return SwapIn.toCell(SwapIn.create(body));
    }

    static createCellOfLiquidityWithdrawViaBurnNotification(body: {
        queryId: uint64
        jettonAmount: coins
        burnInitiator: c.Address
        sendExcessesTo: c.Address | null
        parameters: CellRef<LiquidityWithdrawParameters>
    }) {
        return LiquidityWithdrawViaBurnNotification.toCell(LiquidityWithdrawViaBurnNotification.create(body));
    }

    static createCellOfRefundLiquidityPart(body: {
        lowerAmount: coins
        higherAmount: coins
        extra: CellRef<LiquidityDepositExtraFields>
        sides: CellRef<RefundSides>
    }) {
        return RefundLiquidityPart.toCell(RefundLiquidityPart.create(body));
    }

    static createCellOfRequestWalletAddress(body: {
        queryId: uint64
        ownerAddress: c.Address
        includeOwnerAddress: boolean
    }) {
        return RequestWalletAddress.toCell(RequestWalletAddress.create(body));
    }

    static createCellOfCollectProtocolFees(body: {
        queryId: uint64
        receiver: c.Address
    }) {
        return CollectProtocolFees.toCell(CollectProtocolFees.create(body));
    }

    static createCellOfSetProtocolFee(body: {
        queryId: uint64
        newProtocolFeeBps: uint16
    }) {
        return SetProtocolFee.toCell(SetProtocolFee.create(body));
    }

    async sendDeploy(provider: ContractProvider, via: Sender, msgValue: coins, extraOptions?: ExtraSendOptions) {
        return provider.internal(via, {
            value: msgValue,
            body: c.Cell.EMPTY,
            ...extraOptions
        });
    }

    async sendNotifyPoolAboutLiquidityDeposit(provider: ContractProvider, via: Sender, msgValue: coins, body: {
        lowerAmount: coins
        higherAmount: coins
        extra: CellRef<LiquidityDepositExtraFields>
        lowerAdditionalParams: CellRef<LpAdditionalParams>
        higherAdditionalParams: CellRef<LpAdditionalParams>
    }, extraOptions?: ExtraSendOptions) {
        return provider.internal(via, {
            value: msgValue,
            body: NotifyPoolAboutLiquidityDeposit.toCell(NotifyPoolAboutLiquidityDeposit.create(body)),
            ...extraOptions
        });
    }

    async sendSwapIn(provider: ContractProvider, via: Sender, msgValue: coins, body: {
        amount: coins
        receiver: c.Address
        swap: CellRef<Swap>
        multihopInfo: CellRef<MultihopInfo> | null
    }, extraOptions?: ExtraSendOptions) {
        return provider.internal(via, {
            value: msgValue,
            body: SwapIn.toCell(SwapIn.create(body)),
            ...extraOptions
        });
    }

    async sendLiquidityWithdrawViaBurnNotification(provider: ContractProvider, via: Sender, msgValue: coins, body: {
        queryId: uint64
        jettonAmount: coins
        burnInitiator: c.Address
        sendExcessesTo: c.Address | null
        parameters: CellRef<LiquidityWithdrawParameters>
    }, extraOptions?: ExtraSendOptions) {
        return provider.internal(via, {
            value: msgValue,
            body: LiquidityWithdrawViaBurnNotification.toCell(LiquidityWithdrawViaBurnNotification.create(body)),
            ...extraOptions
        });
    }

    async sendRefundLiquidityPart(provider: ContractProvider, via: Sender, msgValue: coins, body: {
        lowerAmount: coins
        higherAmount: coins
        extra: CellRef<LiquidityDepositExtraFields>
        sides: CellRef<RefundSides>
    }, extraOptions?: ExtraSendOptions) {
        return provider.internal(via, {
            value: msgValue,
            body: RefundLiquidityPart.toCell(RefundLiquidityPart.create(body)),
            ...extraOptions
        });
    }

    async sendRequestWalletAddress(provider: ContractProvider, via: Sender, msgValue: coins, body: {
        queryId: uint64
        ownerAddress: c.Address
        includeOwnerAddress: boolean
    }, extraOptions?: ExtraSendOptions) {
        return provider.internal(via, {
            value: msgValue,
            body: RequestWalletAddress.toCell(RequestWalletAddress.create(body)),
            ...extraOptions
        });
    }

    async sendCollectProtocolFees(provider: ContractProvider, via: Sender, msgValue: coins, body: {
        queryId: uint64
        receiver: c.Address
    }, extraOptions?: ExtraSendOptions) {
        return provider.internal(via, {
            value: msgValue,
            body: CollectProtocolFees.toCell(CollectProtocolFees.create(body)),
            ...extraOptions
        });
    }

    async sendSetProtocolFee(provider: ContractProvider, via: Sender, msgValue: coins, body: {
        queryId: uint64
        newProtocolFeeBps: uint16
    }, extraOptions?: ExtraSendOptions) {
        return provider.internal(via, {
            value: msgValue,
            body: SetProtocolFee.toCell(SetProtocolFee.create(body)),
            ...extraOptions
        });
    }

    async getPoolData(provider: ContractProvider): Promise<PoolData> {
        const r = StackReader.fromGetMethod(8, await provider.get('poolData', []));
        return ({
            $: 'PoolData',
            lowerVault: r.readSlice().loadAddress(),
            higherVault: r.readSlice().loadAddress(),
            lowerReserve: r.readBigInt(),
            higherReserve: r.readBigInt(),
            totalSupply: r.readBigInt(),
            protocolFeeBps: r.readBigInt(),
            lowerProtocolFee: r.readBigInt(),
            higherProtocolFee: r.readBigInt(),
        });
    }

    async getExpectedOut(provider: ContractProvider, inVault: c.Address, inAmount: coins): Promise<coins> {
        const r = StackReader.fromGetMethod(1, await provider.get('expectedOut', [
            { type: 'slice', cell: makeCellFrom<c.Address>(inVault,
                (v,b) => b.storeAddress(v)
            ) },
            { type: 'int', value: inAmount },
        ]));
        return r.readBigInt();
    }

    async getExpectedIn(provider: ContractProvider, inVault: c.Address, exactOutAmount: coins): Promise<coins> {
        const r = StackReader.fromGetMethod(1, await provider.get('expectedIn', [
            { type: 'slice', cell: makeCellFrom<c.Address>(inVault,
                (v,b) => b.storeAddress(v)
            ) },
            { type: 'int', value: exactOutAmount },
        ]));
        return r.readBigInt();
    }

    async getJettonData(provider: ContractProvider): Promise<LpJettonDataReply> {
        const r = StackReader.fromGetMethod(5, await provider.get('get_jetton_data', []));
        return ({
            $: 'LpJettonDataReply',
            totalSupply: r.readBigInt(),
            mintable: r.readBoolean(),
            adminAddress: r.readNullable<c.Address>(
                (r) => r.readSlice().loadAddress()
            ),
            jettonContent: r.readCell(),
            jettonWalletCode: r.readCell(),
        });
    }

    async getWalletAddress(provider: ContractProvider, ownerAddress: c.Address): Promise<c.Address> {
        const r = StackReader.fromGetMethod(1, await provider.get('get_wallet_address', [
            { type: 'slice', cell: makeCellFrom<c.Address>(ownerAddress,
                (v,b) => b.storeAddress(v)
            ) },
        ]));
        return r.readSlice().loadAddress();
    }
}
