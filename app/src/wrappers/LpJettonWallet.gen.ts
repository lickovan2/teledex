// AUTO-GENERATED, do not edit
// It's a TypeScript wrapper for a LpJettonWallet contract in Tolk.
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
 > struct LpWalletDataReply {
 >     jettonBalance: coins
 >     ownerAddress: address
 >     minterAddress: address
 >     jettonWalletCode: cell
 > }
 */
export interface LpWalletDataReply {
    readonly $: 'LpWalletDataReply'
    jettonBalance: coins
    ownerAddress: c.Address
    minterAddress: c.Address
    jettonWalletCode: c.Cell
}

export const LpWalletDataReply = {
    create(args: {
        jettonBalance: coins
        ownerAddress: c.Address
        minterAddress: c.Address
        jettonWalletCode: c.Cell
    }): LpWalletDataReply {
        return {
            $: 'LpWalletDataReply',
            ...args
        }
    },
    fromSlice(s: c.Slice): LpWalletDataReply {
        return {
            $: 'LpWalletDataReply',
            jettonBalance: s.loadCoins(),
            ownerAddress: s.loadAddress(),
            minterAddress: s.loadAddress(),
            jettonWalletCode: s.loadRef(),
        }
    },
    store(self: LpWalletDataReply, b: c.Builder): void {
        b.storeCoins(self.jettonBalance);
        b.storeAddress(self.ownerAddress);
        b.storeAddress(self.minterAddress);
        b.storeRef(self.jettonWalletCode);
    },
    toCell(self: LpWalletDataReply): c.Cell {
        return makeCellFrom<LpWalletDataReply>(self, LpWalletDataReply.store);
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
 > struct (0x7362d09c) TransferNotificationForRecipient {
 >     queryId: uint64
 >     jettonAmount: coins
 >     transferInitiator: address
 >     forwardPayload: ForwardPayloadRemainder
 > }
 */
export interface TransferNotificationForRecipient {
    readonly $: 'TransferNotificationForRecipient'
    queryId: uint64
    jettonAmount: coins
    transferInitiator: c.Address
    forwardPayload: ForwardPayloadRemainder
}

export const TransferNotificationForRecipient = {
    PREFIX: 0x7362d09c,

    create(args: {
        queryId: uint64
        jettonAmount: coins
        transferInitiator: c.Address
        forwardPayload: ForwardPayloadRemainder
    }): TransferNotificationForRecipient {
        return {
            $: 'TransferNotificationForRecipient',
            ...args
        }
    },
    fromSlice(s: c.Slice): TransferNotificationForRecipient {
        loadAndCheckPrefix32(s, 0x7362d09c, 'TransferNotificationForRecipient');
        return {
            $: 'TransferNotificationForRecipient',
            queryId: s.loadUintBig(64),
            jettonAmount: s.loadCoins(),
            transferInitiator: s.loadAddress(),
            forwardPayload: ForwardPayloadRemainder.fromSlice(s),
        }
    },
    store(self: TransferNotificationForRecipient, b: c.Builder): void {
        b.storeUint(0x7362d09c, 32);
        b.storeUint(self.queryId, 64);
        b.storeCoins(self.jettonAmount);
        b.storeAddress(self.transferInitiator);
        ForwardPayloadRemainder.store(self.forwardPayload, b);
    },
    toCell(self: TransferNotificationForRecipient): c.Cell {
        return makeCellFrom<TransferNotificationForRecipient>(self, TransferNotificationForRecipient.store);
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
 > struct (0x595f07bc) LpWithdrawViaJettonBurn {
 >     queryId: uint64
 >     jettonAmount: coins
 >     sendExcessesTo: address?
 >     parameters: Cell<LiquidityWithdrawParameters>
 > }
 */
export interface LpWithdrawViaJettonBurn {
    readonly $: 'LpWithdrawViaJettonBurn'
    queryId: uint64
    jettonAmount: coins
    sendExcessesTo: c.Address | null
    parameters: CellRef<LiquidityWithdrawParameters>
}

export const LpWithdrawViaJettonBurn = {
    PREFIX: 0x595f07bc,

    create(args: {
        queryId: uint64
        jettonAmount: coins
        sendExcessesTo: c.Address | null
        parameters: CellRef<LiquidityWithdrawParameters>
    }): LpWithdrawViaJettonBurn {
        return {
            $: 'LpWithdrawViaJettonBurn',
            ...args
        }
    },
    fromSlice(s: c.Slice): LpWithdrawViaJettonBurn {
        loadAndCheckPrefix32(s, 0x595f07bc, 'LpWithdrawViaJettonBurn');
        return {
            $: 'LpWithdrawViaJettonBurn',
            queryId: s.loadUintBig(64),
            jettonAmount: s.loadCoins(),
            sendExcessesTo: s.loadMaybeAddress(),
            parameters: loadCellRef<LiquidityWithdrawParameters>(s, LiquidityWithdrawParameters.fromSlice),
        }
    },
    store(self: LpWithdrawViaJettonBurn, b: c.Builder): void {
        b.storeUint(0x595f07bc, 32);
        b.storeUint(self.queryId, 64);
        b.storeCoins(self.jettonAmount);
        b.storeAddress(self.sendExcessesTo);
        storeCellRef<LiquidityWithdrawParameters>(self.parameters, b, LiquidityWithdrawParameters.store);
    },
    toCell(self: LpWithdrawViaJettonBurn): c.Cell {
        return makeCellFrom<LpWithdrawViaJettonBurn>(self, LpWithdrawViaJettonBurn.store);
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
 > struct LpWalletStorage {
 >     jettonBalance: coins
 >     ownerAddress: address
 >     minterAddress: address
 > }
 */
export interface LpWalletStorage {
    readonly $: 'LpWalletStorage'
    jettonBalance: coins
    ownerAddress: c.Address
    minterAddress: c.Address
}

export const LpWalletStorage = {
    create(args: {
        jettonBalance: coins
        ownerAddress: c.Address
        minterAddress: c.Address
    }): LpWalletStorage {
        return {
            $: 'LpWalletStorage',
            ...args
        }
    },
    fromSlice(s: c.Slice): LpWalletStorage {
        return {
            $: 'LpWalletStorage',
            jettonBalance: s.loadCoins(),
            ownerAddress: s.loadAddress(),
            minterAddress: s.loadAddress(),
        }
    },
    store(self: LpWalletStorage, b: c.Builder): void {
        b.storeCoins(self.jettonBalance);
        b.storeAddress(self.ownerAddress);
        b.storeAddress(self.minterAddress);
    },
    toCell(self: LpWalletStorage): c.Cell {
        return makeCellFrom<LpWalletStorage>(self, LpWalletStorage.store);
    }
}

// ————————————————————————————————————————————
//    class LpJettonWallet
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

export class LpJettonWallet implements c.Contract {
    static CodeCell = c.Cell.fromBase64('te6ccgECCwEAArkAART/APSkE/S88sgLAQIBYgIDA7LQ+JGONNMfMdcsILxqKMyW0z8x+gAwjhHXLCPe7L70kvI/4dM/MfoAMOLtRND6AAKgyAH6As7J7VTg1ywgvGoozOMC1ywgfFP1LOMC1ywiyvg95OMChA/y8AQFBgAdoPYF2omh9AH0kfSQYfBVAv7tRNAB0z/6APpI0wAx+lD6AAb6ACD6SPpIMPiSIccFkTCOO/iS+CrIz4QgUpD6UhP6Usl4KVQSQsjPg8sEz4WgzMz5FoT3sBOAC1AE1yTIz4oAQM4Sy/fPUMcF8uBK4lEmoMgB+gLOye1UIZNbNFvjDSFukVvg+CdvEPiXofgvBwgB/tM/+gD6SPpQ9AH6ACD0BAFukTCR0eIj+kQw8tFN+Jf4k3D4OiNyceMEqCOgc4EDLHD4PKCBHUxw+DaggSMocPg2oHOBBAKCEAlmAYBw+DegvPKw7UTQ+gAg+kj6SDD4kiLHBfLgSVM4vvKvUTihyAH6AhLOye1U+CrIz4QgUnAJAfz4l3GBAvJw+DiBFXxw+DaggTLIcPg2gRlkcPg2eoEPoHD4OKCCCvrwgKCqAKCgvPKw7UTQ+gAg+kj6SDD4kiLHBfLgSQTTP/oA+lDXTFNivvKvUWKhyAH6AhXOye1UyM+R73ZfehLLPwH6AvpS+lTMycjPhYgS+lJxzwtuzMkKAFLIz5HNi0JyJs8LP1AF+gIT+lIVzsnIz4UIE/pSAfoCcc8LaszJgBH7AABWoHOBBAKCEAlmAYBw+De2CXL7AsjPhQgS+lKCENUydtvPC47LP8mBAIL7AACk+lIT+lLJeMjPkF41FGYayz9QCPoC+lLPgRT6VFj6As7JyM+JiAFUdCXIz4PLBM+FoMzM+RaE97AEgAsn1yQ2Fc4Sy/eBFQ3PC3nMzMzJgFD7AAAIgFD7AA==');

    static Errors = {
        'ERROR_BALANCE_ERROR': 47,
        'ERROR_NOT_ENOUGH_GAS': 48,
        'ERROR_NOT_OWNER': 73,
        'ERROR_NOT_VALID_WALLET': 74,
        'ERROR_WRONG_WORKCHAIN': 333,
        'ERROR_WRONG_OP': 65535,
    }

    readonly address: c.Address
    readonly init: { code: c.Cell, data: c.Cell } | undefined

    protected constructor(address: c.Address, init?: { code: c.Cell, data: c.Cell }) {
        this.address = address;
        this.init = init;
    }

    static fromAddress(address: c.Address) {
        return new LpJettonWallet(address);
    }

    static fromStorage(emptyStorage: {
        jettonBalance: coins
        ownerAddress: c.Address
        minterAddress: c.Address
    }, deployedOptions?: DeployedAddrOptions) {
        const initialState = {
            code: deployedOptions?.overrideContractCode ?? LpJettonWallet.CodeCell,
            data: LpWalletStorage.toCell(LpWalletStorage.create(emptyStorage)),
        };
        const address = calculateDeployedAddress(initialState.code, initialState.data, deployedOptions ?? {});
        return new LpJettonWallet(address, initialState);
    }

    static createCellOfAskToTransfer(body: {
        queryId: uint64
        jettonAmount: coins
        transferRecipient: c.Address
        sendExcessesTo: c.Address | null
        customPayload: c.Cell | null
        forwardTonAmount: coins
        forwardPayload: ForwardPayloadRemainder
    }) {
        return AskToTransfer.toCell(AskToTransfer.create(body));
    }

    static createCellOfLpWithdrawViaJettonBurn(body: {
        queryId: uint64
        jettonAmount: coins
        sendExcessesTo: c.Address | null
        parameters: CellRef<LiquidityWithdrawParameters>
    }) {
        return LpWithdrawViaJettonBurn.toCell(LpWithdrawViaJettonBurn.create(body));
    }

    static createCellOfLpJettonTransferInternal(body: {
        queryId: uint64
        jettonAmount: coins
        transferInitiator: c.Address
        sendAllTonsInNotifyFlag: boolean
        sendExcessesTo: c.Address | null
        forwardTonAmount: coins
        forwardPayload: ForwardPayloadRemainder
    }) {
        return LpJettonTransferInternal.toCell(LpJettonTransferInternal.create(body));
    }

    async sendDeploy(provider: ContractProvider, via: Sender, msgValue: coins, extraOptions?: ExtraSendOptions) {
        return provider.internal(via, {
            value: msgValue,
            body: c.Cell.EMPTY,
            ...extraOptions
        });
    }

    async sendAskToTransfer(provider: ContractProvider, via: Sender, msgValue: coins, body: {
        queryId: uint64
        jettonAmount: coins
        transferRecipient: c.Address
        sendExcessesTo: c.Address | null
        customPayload: c.Cell | null
        forwardTonAmount: coins
        forwardPayload: ForwardPayloadRemainder
    }, extraOptions?: ExtraSendOptions) {
        return provider.internal(via, {
            value: msgValue,
            body: AskToTransfer.toCell(AskToTransfer.create(body)),
            ...extraOptions
        });
    }

    async sendLpWithdrawViaJettonBurn(provider: ContractProvider, via: Sender, msgValue: coins, body: {
        queryId: uint64
        jettonAmount: coins
        sendExcessesTo: c.Address | null
        parameters: CellRef<LiquidityWithdrawParameters>
    }, extraOptions?: ExtraSendOptions) {
        return provider.internal(via, {
            value: msgValue,
            body: LpWithdrawViaJettonBurn.toCell(LpWithdrawViaJettonBurn.create(body)),
            ...extraOptions
        });
    }

    async sendLpJettonTransferInternal(provider: ContractProvider, via: Sender, msgValue: coins, body: {
        queryId: uint64
        jettonAmount: coins
        transferInitiator: c.Address
        sendAllTonsInNotifyFlag: boolean
        sendExcessesTo: c.Address | null
        forwardTonAmount: coins
        forwardPayload: ForwardPayloadRemainder
    }, extraOptions?: ExtraSendOptions) {
        return provider.internal(via, {
            value: msgValue,
            body: LpJettonTransferInternal.toCell(LpJettonTransferInternal.create(body)),
            ...extraOptions
        });
    }

    async getWalletData(provider: ContractProvider): Promise<LpWalletDataReply> {
        const r = StackReader.fromGetMethod(4, await provider.get('get_wallet_data', []));
        return ({
            $: 'LpWalletDataReply',
            jettonBalance: r.readBigInt(),
            ownerAddress: r.readSlice().loadAddress(),
            minterAddress: r.readSlice().loadAddress(),
            jettonWalletCode: r.readCell(),
        });
    }
}
