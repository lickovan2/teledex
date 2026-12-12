// AUTO-GENERATED, do not edit
// It's a TypeScript wrapper for a LiquidityDeposit contract in Tolk.
/* eslint-disable */

import * as c from '@ton/core';
import { beginCell, ContractProvider, Sender, SendMode } from '@ton/core';

// ————————————————————————————————————————————
//   predefined types and functions
//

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

    readCellRef<T>(loadFn_T: LoadCallback<T>): CellRef<T> {
        return { ref: loadFn_T(this.readCell().beginParse()) };
    }
}

// ————————————————————————————————————————————
//   auto-generated serializers to/from cells
//

type coins = bigint

type uint32 = bigint
type uint64 = bigint

/**
 > struct LiquidityDepositStatus {
 >     isLowerSideFilled: bool
 >     isHigherSideFilled: bool
 > }
 */
export interface LiquidityDepositStatus {
    readonly $: 'LiquidityDepositStatus'
    isLowerSideFilled: boolean
    isHigherSideFilled: boolean
}

export const LiquidityDepositStatus = {
    create(args: {
        isLowerSideFilled: boolean
        isHigherSideFilled: boolean
    }): LiquidityDepositStatus {
        return {
            $: 'LiquidityDepositStatus',
            ...args
        }
    },
    fromSlice(s: c.Slice): LiquidityDepositStatus {
        return {
            $: 'LiquidityDepositStatus',
            isLowerSideFilled: s.loadBoolean(),
            isHigherSideFilled: s.loadBoolean(),
        }
    },
    store(self: LiquidityDepositStatus, b: c.Builder): void {
        b.storeBit(self.isLowerSideFilled);
        b.storeBit(self.isHigherSideFilled);
    },
    toCell(self: LiquidityDepositStatus): c.Cell {
        return makeCellFrom<LiquidityDepositStatus>(self, LiquidityDepositStatus.store);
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
 > struct (0x6b8a4c19) CancelLiquidityDeposit {
 >     queryId: uint64
 > }
 */
export interface CancelLiquidityDeposit {
    readonly $: 'CancelLiquidityDeposit'
    queryId: uint64
}

export const CancelLiquidityDeposit = {
    PREFIX: 0x6b8a4c19,

    create(args: {
        queryId: uint64
    }): CancelLiquidityDeposit {
        return {
            $: 'CancelLiquidityDeposit',
            ...args
        }
    },
    fromSlice(s: c.Slice): CancelLiquidityDeposit {
        loadAndCheckPrefix32(s, 0x6b8a4c19, 'CancelLiquidityDeposit');
        return {
            $: 'CancelLiquidityDeposit',
            queryId: s.loadUintBig(64),
        }
    },
    store(self: CancelLiquidityDeposit, b: c.Builder): void {
        b.storeUint(0x6b8a4c19, 32);
        b.storeUint(self.queryId, 64);
    },
    toCell(self: CancelLiquidityDeposit): c.Cell {
        return makeCellFrom<CancelLiquidityDeposit>(self, CancelLiquidityDeposit.store);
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
 > struct LiquidityDepositStorage {
 >     lowerVault: address
 >     higherVault: address
 >     lowerAmount: coins
 >     higherAmount: coins
 >     extra: Cell<LiquidityDepositExtraFields>
 >     config: Cell<DexConfig>
 >     isLowerSideFilled: bool
 >     isHigherSideFilled: bool
 >     lowerAdditionalParams: Cell<LpAdditionalParams>?
 >     higherAdditionalParams: Cell<LpAdditionalParams>?
 > }
 */
export interface LiquidityDepositStorage {
    readonly $: 'LiquidityDepositStorage'
    lowerVault: c.Address
    higherVault: c.Address
    lowerAmount: coins
    higherAmount: coins
    extra: CellRef<LiquidityDepositExtraFields>
    config: CellRef<DexConfig>
    isLowerSideFilled: boolean
    isHigherSideFilled: boolean
    lowerAdditionalParams: CellRef<LpAdditionalParams> | null
    higherAdditionalParams: CellRef<LpAdditionalParams> | null
}

export const LiquidityDepositStorage = {
    create(args: {
        lowerVault: c.Address
        higherVault: c.Address
        lowerAmount: coins
        higherAmount: coins
        extra: CellRef<LiquidityDepositExtraFields>
        config: CellRef<DexConfig>
        isLowerSideFilled: boolean
        isHigherSideFilled: boolean
        lowerAdditionalParams: CellRef<LpAdditionalParams> | null
        higherAdditionalParams: CellRef<LpAdditionalParams> | null
    }): LiquidityDepositStorage {
        return {
            $: 'LiquidityDepositStorage',
            ...args
        }
    },
    fromSlice(s: c.Slice): LiquidityDepositStorage {
        return {
            $: 'LiquidityDepositStorage',
            lowerVault: s.loadAddress(),
            higherVault: s.loadAddress(),
            lowerAmount: s.loadCoins(),
            higherAmount: s.loadCoins(),
            extra: loadCellRef<LiquidityDepositExtraFields>(s, LiquidityDepositExtraFields.fromSlice),
            config: loadCellRef<DexConfig>(s, DexConfig.fromSlice),
            isLowerSideFilled: s.loadBoolean(),
            isHigherSideFilled: s.loadBoolean(),
            lowerAdditionalParams: s.loadBoolean() ? loadCellRef<LpAdditionalParams>(s, LpAdditionalParams.fromSlice) : null,
            higherAdditionalParams: s.loadBoolean() ? loadCellRef<LpAdditionalParams>(s, LpAdditionalParams.fromSlice) : null,
        }
    },
    store(self: LiquidityDepositStorage, b: c.Builder): void {
        b.storeAddress(self.lowerVault);
        b.storeAddress(self.higherVault);
        b.storeCoins(self.lowerAmount);
        b.storeCoins(self.higherAmount);
        storeCellRef<LiquidityDepositExtraFields>(self.extra, b, LiquidityDepositExtraFields.store);
        storeCellRef<DexConfig>(self.config, b, DexConfig.store);
        b.storeBit(self.isLowerSideFilled);
        b.storeBit(self.isHigherSideFilled);
        storeTolkNullable<CellRef<LpAdditionalParams>>(self.lowerAdditionalParams, b,
            (v,b) => storeCellRef<LpAdditionalParams>(v, b, LpAdditionalParams.store)
        );
        storeTolkNullable<CellRef<LpAdditionalParams>>(self.higherAdditionalParams, b,
            (v,b) => storeCellRef<LpAdditionalParams>(v, b, LpAdditionalParams.store)
        );
    },
    toCell(self: LiquidityDepositStorage): c.Cell {
        return makeCellFrom<LiquidityDepositStorage>(self, LiquidityDepositStorage.store);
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
//    class LiquidityDeposit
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

export class LiquidityDeposit implements c.Contract {
    static CodeCell = c.Cell.fromBase64('te6ccgECDQEAAuYAART/APSkE/S88sgLAQIBYgIDAkDQ+JHyQCDXLCc9Gjr84wLXLCNcUmDMMeMChA8BxwDy9AQFAgFYCwwD/DHtRND6SPpI+gD6ANTU0gDSAPQE9ATRgVMIU6nHBbPy9PiSKscF+JIqxwWBXXIikX+TIcMA4vL0VHGY4wRUcmXjBA76ANdMAYFriAO6EvL0DeMCMJMxMn+WMDFQiH8B4iCTIcMAkXDi4wIIyPpSF/pSUAX6AlAD+gLMzBPKAAYHCAL+MO1E0PpI+kj6APoA1NTSANIA9AT0BNGBXrYkkX+TI8MA4vL0JdD6SNM/MdFwI26OECPQ+gAx0x/0BDH0BDHRtgnfIm6OECLQ+gAx0x/0BDH0BDHRtgnfgV61+JJQA8cFkjB/nyDCAJX4I7nDAJIwcOLDAOLy9CFukjFt4w4hbgkKANpsQgjQ+gAx0x8x9AQx9ATRgEACyMoAGcoAUoD0ABj0AMkh0NdMyM+MABQCyQjI+lIX+lLPiAAgF8zMycjPkPp16VJQBPoCWPoCzBPMycjPiQgBXcjPhNDMzPkWzwv/gQCNzwt0EswSzMzJAfsAANBbJvpEMSb6RDG8kSWRJuKBXrRRGMcF8vQh0NdMyM+MABQCyQjI+lIX+lLPiAAgF8zMycjPkZCt9B5QBPoCWPoCzBTMEszJyM+JCAFdyM+E0MzM+RbPC/+BAI3PC3QSzBLMzMmBAKD7AAAUygAS9AD0AMntVAAcAdD6ADHTHzH0BDH0BNEA4JIxbZ4B0PoAMdMfMfQEMfQE0eKBAKAEyMoAE8oA9AD0AMki0NdMyM+MABQCyQnI+lIY+lLPiAAgGMwSzMnIz5D6delSUAX6AlAD+gLMFMzJyM+JCAFTI8jPhNDMzPkWzwv/gQCNzwt0E8zMzMkB+wAAQbjQrtRND6SDH6SDH6ADH6ADHUMdQx0gDSAPQEMfQEMdGAAxuOA+1E0PpI+kj6APoA1NTSANIA9AT0BNGA==');

    static Errors = {
        'VAULTS_MUST_BE_DIFFERENT': 21256,
        'MSG_NOT_FROM_VAULTS': 23922,
        'VAULTS_MUST_BE_SORTED': 24244,
        'CANCEL_NOT_ALLOWED': 24245,
        'NOTHING_TO_CANCEL': 24246,
        'INCORRECT_LIQUIDITY_DEPOSIT_AMOUNT': 27528,
        'ERROR_WRONG_OP': 65535,
    }

    readonly address: c.Address
    readonly init: { code: c.Cell, data: c.Cell } | undefined

    protected constructor(address: c.Address, init?: { code: c.Cell, data: c.Cell }) {
        this.address = address;
        this.init = init;
    }

    static fromAddress(address: c.Address) {
        return new LiquidityDeposit(address);
    }

    static fromStorage(emptyStorage: {
        lowerVault: c.Address
        higherVault: c.Address
        lowerAmount: coins
        higherAmount: coins
        extra: CellRef<LiquidityDepositExtraFields>
        config: CellRef<DexConfig>
        isLowerSideFilled: boolean
        isHigherSideFilled: boolean
        lowerAdditionalParams: CellRef<LpAdditionalParams> | null
        higherAdditionalParams: CellRef<LpAdditionalParams> | null
    }, deployedOptions?: DeployedAddrOptions) {
        const initialState = {
            code: deployedOptions?.overrideContractCode ?? LiquidityDeposit.CodeCell,
            data: LiquidityDepositStorage.toCell(LiquidityDepositStorage.create(emptyStorage)),
        };
        const address = calculateDeployedAddress(initialState.code, initialState.data, deployedOptions ?? {});
        return new LiquidityDeposit(address, initialState);
    }

    static createCellOfPartHasBeenDeposited(body: {
        amount: coins
        additionalParams: CellRef<LpAdditionalParams>
    }) {
        return PartHasBeenDeposited.toCell(PartHasBeenDeposited.create(body));
    }

    static createCellOfCancelLiquidityDeposit(body: {
        queryId: uint64
    }) {
        return CancelLiquidityDeposit.toCell(CancelLiquidityDeposit.create(body));
    }

    async sendDeploy(provider: ContractProvider, via: Sender, msgValue: coins, extraOptions?: ExtraSendOptions) {
        return provider.internal(via, {
            value: msgValue,
            body: c.Cell.EMPTY,
            ...extraOptions
        });
    }

    async sendPartHasBeenDeposited(provider: ContractProvider, via: Sender, msgValue: coins, body: {
        amount: coins
        additionalParams: CellRef<LpAdditionalParams>
    }, extraOptions?: ExtraSendOptions) {
        return provider.internal(via, {
            value: msgValue,
            body: PartHasBeenDeposited.toCell(PartHasBeenDeposited.create(body)),
            ...extraOptions
        });
    }

    async sendCancelLiquidityDeposit(provider: ContractProvider, via: Sender, msgValue: coins, body: {
        queryId: uint64
    }, extraOptions?: ExtraSendOptions) {
        return provider.internal(via, {
            value: msgValue,
            body: CancelLiquidityDeposit.toCell(CancelLiquidityDeposit.create(body)),
            ...extraOptions
        });
    }

    async getStorage(provider: ContractProvider): Promise<LiquidityDepositStorage> {
        const r = StackReader.fromGetMethod(10, await provider.get('storage', []));
        return ({
            $: 'LiquidityDepositStorage',
            lowerVault: r.readSlice().loadAddress(),
            higherVault: r.readSlice().loadAddress(),
            lowerAmount: r.readBigInt(),
            higherAmount: r.readBigInt(),
            extra: r.readCellRef<LiquidityDepositExtraFields>(LiquidityDepositExtraFields.fromSlice),
            config: r.readCellRef<DexConfig>(DexConfig.fromSlice),
            isLowerSideFilled: r.readBoolean(),
            isHigherSideFilled: r.readBoolean(),
            lowerAdditionalParams: r.readNullable<CellRef<LpAdditionalParams>>(
                (r) => r.readCellRef<LpAdditionalParams>(LpAdditionalParams.fromSlice)
            ),
            higherAdditionalParams: r.readNullable<CellRef<LpAdditionalParams>>(
                (r) => r.readCellRef<LpAdditionalParams>(LpAdditionalParams.fromSlice)
            ),
        });
    }

    async getStatus(provider: ContractProvider): Promise<LiquidityDepositStatus> {
        const r = StackReader.fromGetMethod(2, await provider.get('status', []));
        return ({
            $: 'LiquidityDepositStatus',
            isLowerSideFilled: r.readBoolean(),
            isHigherSideFilled: r.readBoolean(),
        });
    }
}
