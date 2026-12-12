// AUTO-GENERATED, do not edit
// It's a TypeScript wrapper for a Factory contract in Tolk.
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
}

// ————————————————————————————————————————————
//   auto-generated serializers to/from cells
//

type coins = bigint

type uint16 = bigint
type uint64 = bigint

/**
 > struct VaultCodes {
 >     jettonVaultCode: cell
 >     tonVaultCode: cell
 > }
 */
export interface VaultCodes {
    readonly $: 'VaultCodes'
    jettonVaultCode: c.Cell
    tonVaultCode: c.Cell
}

export const VaultCodes = {
    create(args: {
        jettonVaultCode: c.Cell
        tonVaultCode: c.Cell
    }): VaultCodes {
        return {
            $: 'VaultCodes',
            ...args
        }
    },
    fromSlice(s: c.Slice): VaultCodes {
        return {
            $: 'VaultCodes',
            jettonVaultCode: s.loadRef(),
            tonVaultCode: s.loadRef(),
        }
    },
    store(self: VaultCodes, b: c.Builder): void {
        b.storeRef(self.jettonVaultCode);
        b.storeRef(self.tonVaultCode);
    },
    toCell(self: VaultCodes): c.Cell {
        return makeCellFrom<VaultCodes>(self, VaultCodes.store);
    }
}

/**
 > struct FactoryCodes {
 >     ammPoolCode: cell
 >     liquidityDepositCode: cell
 >     lpWalletCode: cell
 >     vaultCodes: Cell<VaultCodes>
 > }
 */
export interface FactoryCodes {
    readonly $: 'FactoryCodes'
    ammPoolCode: c.Cell
    liquidityDepositCode: c.Cell
    lpWalletCode: c.Cell
    vaultCodes: CellRef<VaultCodes>
}

export const FactoryCodes = {
    create(args: {
        ammPoolCode: c.Cell
        liquidityDepositCode: c.Cell
        lpWalletCode: c.Cell
        vaultCodes: CellRef<VaultCodes>
    }): FactoryCodes {
        return {
            $: 'FactoryCodes',
            ...args
        }
    },
    fromSlice(s: c.Slice): FactoryCodes {
        return {
            $: 'FactoryCodes',
            ammPoolCode: s.loadRef(),
            liquidityDepositCode: s.loadRef(),
            lpWalletCode: s.loadRef(),
            vaultCodes: loadCellRef<VaultCodes>(s, VaultCodes.fromSlice),
        }
    },
    store(self: FactoryCodes, b: c.Builder): void {
        b.storeRef(self.ammPoolCode);
        b.storeRef(self.liquidityDepositCode);
        b.storeRef(self.lpWalletCode);
        storeCellRef<VaultCodes>(self.vaultCodes, b, VaultCodes.store);
    },
    toCell(self: FactoryCodes): c.Cell {
        return makeCellFrom<FactoryCodes>(self, FactoryCodes.store);
    }
}

/**
 > struct FactoryStorage {
 >     owner: address
 >     pendingOwner: address?
 >     codes: Cell<FactoryCodes>
 > }
 */
export interface FactoryStorage {
    readonly $: 'FactoryStorage'
    owner: c.Address
    pendingOwner: c.Address | null
    codes: CellRef<FactoryCodes>
}

export const FactoryStorage = {
    create(args: {
        owner: c.Address
        pendingOwner: c.Address | null
        codes: CellRef<FactoryCodes>
    }): FactoryStorage {
        return {
            $: 'FactoryStorage',
            ...args
        }
    },
    fromSlice(s: c.Slice): FactoryStorage {
        return {
            $: 'FactoryStorage',
            owner: s.loadAddress(),
            pendingOwner: s.loadMaybeAddress(),
            codes: loadCellRef<FactoryCodes>(s, FactoryCodes.fromSlice),
        }
    },
    store(self: FactoryStorage, b: c.Builder): void {
        b.storeAddress(self.owner);
        b.storeAddress(self.pendingOwner);
        storeCellRef<FactoryCodes>(self.codes, b, FactoryCodes.store);
    },
    toCell(self: FactoryStorage): c.Cell {
        return makeCellFrom<FactoryStorage>(self, FactoryStorage.store);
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
 > struct (0x45d2a7c3) DeployJettonVault {
 >     queryId: uint64
 >     jettonMaster: address
 > }
 */
export interface DeployJettonVault {
    readonly $: 'DeployJettonVault'
    queryId: uint64
    jettonMaster: c.Address
}

export const DeployJettonVault = {
    PREFIX: 0x45d2a7c3,

    create(args: {
        queryId: uint64
        jettonMaster: c.Address
    }): DeployJettonVault {
        return {
            $: 'DeployJettonVault',
            ...args
        }
    },
    fromSlice(s: c.Slice): DeployJettonVault {
        loadAndCheckPrefix32(s, 0x45d2a7c3, 'DeployJettonVault');
        return {
            $: 'DeployJettonVault',
            queryId: s.loadUintBig(64),
            jettonMaster: s.loadAddress(),
        }
    },
    store(self: DeployJettonVault, b: c.Builder): void {
        b.storeUint(0x45d2a7c3, 32);
        b.storeUint(self.queryId, 64);
        b.storeAddress(self.jettonMaster);
    },
    toCell(self: DeployJettonVault): c.Cell {
        return makeCellFrom<DeployJettonVault>(self, DeployJettonVault.store);
    }
}

/**
 > struct (0x45d2a7c4) DeployTonVault {
 >     queryId: uint64
 > }
 */
export interface DeployTonVault {
    readonly $: 'DeployTonVault'
    queryId: uint64
}

export const DeployTonVault = {
    PREFIX: 0x45d2a7c4,

    create(args: {
        queryId: uint64
    }): DeployTonVault {
        return {
            $: 'DeployTonVault',
            ...args
        }
    },
    fromSlice(s: c.Slice): DeployTonVault {
        loadAndCheckPrefix32(s, 0x45d2a7c4, 'DeployTonVault');
        return {
            $: 'DeployTonVault',
            queryId: s.loadUintBig(64),
        }
    },
    store(self: DeployTonVault, b: c.Builder): void {
        b.storeUint(0x45d2a7c4, 32);
        b.storeUint(self.queryId, 64);
    },
    toCell(self: DeployTonVault): c.Cell {
        return makeCellFrom<DeployTonVault>(self, DeployTonVault.store);
    }
}

/**
 > struct (0x5a1f3c88) FactoryCollectFees {
 >     queryId: uint64
 >     pool: address
 >     receiver: address
 > }
 */
export interface FactoryCollectFees {
    readonly $: 'FactoryCollectFees'
    queryId: uint64
    pool: c.Address
    receiver: c.Address
}

export const FactoryCollectFees = {
    PREFIX: 0x5a1f3c88,

    create(args: {
        queryId: uint64
        pool: c.Address
        receiver: c.Address
    }): FactoryCollectFees {
        return {
            $: 'FactoryCollectFees',
            ...args
        }
    },
    fromSlice(s: c.Slice): FactoryCollectFees {
        loadAndCheckPrefix32(s, 0x5a1f3c88, 'FactoryCollectFees');
        return {
            $: 'FactoryCollectFees',
            queryId: s.loadUintBig(64),
            pool: s.loadAddress(),
            receiver: s.loadAddress(),
        }
    },
    store(self: FactoryCollectFees, b: c.Builder): void {
        b.storeUint(0x5a1f3c88, 32);
        b.storeUint(self.queryId, 64);
        b.storeAddress(self.pool);
        b.storeAddress(self.receiver);
    },
    toCell(self: FactoryCollectFees): c.Cell {
        return makeCellFrom<FactoryCollectFees>(self, FactoryCollectFees.store);
    }
}

/**
 > struct (0x7e2b4d96) FactorySetPoolFee {
 >     queryId: uint64
 >     pool: address
 >     newProtocolFeeBps: uint16
 > }
 */
export interface FactorySetPoolFee {
    readonly $: 'FactorySetPoolFee'
    queryId: uint64
    pool: c.Address
    newProtocolFeeBps: uint16
}

export const FactorySetPoolFee = {
    PREFIX: 0x7e2b4d96,

    create(args: {
        queryId: uint64
        pool: c.Address
        newProtocolFeeBps: uint16
    }): FactorySetPoolFee {
        return {
            $: 'FactorySetPoolFee',
            ...args
        }
    },
    fromSlice(s: c.Slice): FactorySetPoolFee {
        loadAndCheckPrefix32(s, 0x7e2b4d96, 'FactorySetPoolFee');
        return {
            $: 'FactorySetPoolFee',
            queryId: s.loadUintBig(64),
            pool: s.loadAddress(),
            newProtocolFeeBps: s.loadUintBig(16),
        }
    },
    store(self: FactorySetPoolFee, b: c.Builder): void {
        b.storeUint(0x7e2b4d96, 32);
        b.storeUint(self.queryId, 64);
        b.storeAddress(self.pool);
        b.storeUint(self.newProtocolFeeBps, 16);
    },
    toCell(self: FactorySetPoolFee): c.Cell {
        return makeCellFrom<FactorySetPoolFee>(self, FactorySetPoolFee.store);
    }
}

/**
 > struct (0x0c4e8a27) ChangeFactoryOwner {
 >     queryId: uint64
 >     newOwner: address
 > }
 */
export interface ChangeFactoryOwner {
    readonly $: 'ChangeFactoryOwner'
    queryId: uint64
    newOwner: c.Address
}

export const ChangeFactoryOwner = {
    PREFIX: 0x0c4e8a27,

    create(args: {
        queryId: uint64
        newOwner: c.Address
    }): ChangeFactoryOwner {
        return {
            $: 'ChangeFactoryOwner',
            ...args
        }
    },
    fromSlice(s: c.Slice): ChangeFactoryOwner {
        loadAndCheckPrefix32(s, 0x0c4e8a27, 'ChangeFactoryOwner');
        return {
            $: 'ChangeFactoryOwner',
            queryId: s.loadUintBig(64),
            newOwner: s.loadAddress(),
        }
    },
    store(self: ChangeFactoryOwner, b: c.Builder): void {
        b.storeUint(0x0c4e8a27, 32);
        b.storeUint(self.queryId, 64);
        b.storeAddress(self.newOwner);
    },
    toCell(self: ChangeFactoryOwner): c.Cell {
        return makeCellFrom<ChangeFactoryOwner>(self, ChangeFactoryOwner.store);
    }
}

/**
 > struct (0x9b3f1d65) ClaimFactoryOwnership {
 >     queryId: uint64
 > }
 */
export interface ClaimFactoryOwnership {
    readonly $: 'ClaimFactoryOwnership'
    queryId: uint64
}

export const ClaimFactoryOwnership = {
    PREFIX: 0x9b3f1d65,

    create(args: {
        queryId: uint64
    }): ClaimFactoryOwnership {
        return {
            $: 'ClaimFactoryOwnership',
            ...args
        }
    },
    fromSlice(s: c.Slice): ClaimFactoryOwnership {
        loadAndCheckPrefix32(s, 0x9b3f1d65, 'ClaimFactoryOwnership');
        return {
            $: 'ClaimFactoryOwnership',
            queryId: s.loadUintBig(64),
        }
    },
    store(self: ClaimFactoryOwnership, b: c.Builder): void {
        b.storeUint(0x9b3f1d65, 32);
        b.storeUint(self.queryId, 64);
    },
    toCell(self: ClaimFactoryOwnership): c.Cell {
        return makeCellFrom<ClaimFactoryOwnership>(self, ClaimFactoryOwnership.store);
    }
}

/**
 > struct (0xd372158c) TopUpTons {
 > }
 */
export interface TopUpTons {
    readonly $: 'TopUpTons'
}

export const TopUpTons = {
    PREFIX: 0xd372158c,

    create(): TopUpTons {
        return {
            $: 'TopUpTons',
        }
    },
    fromSlice(s: c.Slice): TopUpTons {
        loadAndCheckPrefix32(s, 0xd372158c, 'TopUpTons');
        return {
            $: 'TopUpTons',
        }
    },
    store(self: TopUpTons, b: c.Builder): void {
        b.storeUint(0xd372158c, 32);
    },
    toCell(self: TopUpTons): c.Cell {
        return makeCellFrom<TopUpTons>(self, TopUpTons.store);
    }
}

// ————————————————————————————————————————————
//    class Factory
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

export class Factory implements c.Contract {
    static CodeCell = c.Cell.fromBase64('te6ccgECHQEABGAAART/APSkE/S88sgLAQIBYgIDA/jQ+JHyQCDXLCIulT4cjmcx7UTQ+kgx+lAx1NEB0z/6SDAi0NTU1NQx0fgoyPpSE8zMzMkD0NQx1DHUMdTR0NTUMdFtAsj6UhL6VBPMycjPiQgBUxPIz4TQzMz5Fs8L/4EAjM8LdBPMEszPkL6e14bLP8mAQPsA4InXJ+MCBAUGAgEgCwwACEXSp8QAolvtRND6SDH6UDHU0SDQ1NTU1DHR+CjI+lITzMzMyQHQ1DHUMdQx1NHQ1DHU0QHIzMnIz4kIAVMSyM+E0MzM+RbPC/+BAIzPC3QSzMzJgED7AAP+idcnjjMx7UTQ+kgwggDDU/iSWMcF8vTTP/pI+kgwyM+FCBL6UoIQTFueMs8LjhLLP/pSyYBA+wDg1ywj8VpstI4zMe1E0PpIMIIAw1P4kljHBfL00z/6SNcLD8jPhQgS+lKCEB0ub3PPC44Syz/LD8mAQPsA4NcsIGJ0UTzjAgcICQAIWh88iABKMe1E0PpI+lAxggDDU/iSI8cF8vQC0z8x+kgwAcj6UvpUzsntVAGCidcnjilb7UTQ+kgx+lCCAMNUIm6zl/iSI8cFwwCRcOLy9G0CyPpSEvpUzsntVODXLCabkKxkMZEw4IQPAccA8vQKAAibPx1lAgEgDQ4CASAXGAIBIA8QAgEgERIAPbYsvaiaH0kGP0oGOpo6GpqamoY6PwUZH0pCeZmZmTAArbdbnaiaH0kGP0oGOpokX0iGJF9IhjeSIlv6GpqamoY6PwUZH0pCeZmZmSQaGumZGfGAAoBZIHkfSkKfSlnxAAQCWZmZIDkZ8JoZmZ8i2RnxQAgZf/nqEAIBSBMUAgFYFRYAG66O9qJofSR9KBjqGOjAANWv1PaiaH0kGP0oGOpok30iGJN9IhjeSggrCBpv6GpqamoY6PwUZH0pCeZmZmSBZH0pZZ/kkOhqGOumNraD5H0pDH0pKAJ9ASgCfQEJ5glmZ8JACfoAegBkgORnwmhmZnyLZGfFACBl/+eoQACJrefAkZQ4fBtAj6A4fBtAoDo4fBtQQJGUOHwbUD1Ah9A4fBxTgdBBBExLQFBAjLI4fBs9QIfQOHwcUEEFfXhAUFUAUFBAAButdfaiaH0kGP0oahjowAIBIBkaAgFqGxwAlba13aiaH0kGP0oGOpokGhqampqGOj8FGR9KQnmZmZkgOhqGOoY6hjqaOhqahjotoHkfSkJ/SpmZIDkZ8JoZmZ8i2RnxQAgZf/nqEABdtOYwJlkOHwbQIyyOHwbPUCH0Dh8HFBBBX14QFBVAFBAir44fBtQPUCH0Dh8HFBAAia4ldqJofSQY/SgY6miQaGpqamoY6PwUZH0pCeZmZmSA6GoY6hjqGOpo6GoY6miA5GZkgORnwmhmZnyLZGfFACBl/+eoQABtryFAkZQ4fBsAuTjxgkCcUjh8Gz1Ah9A4fBxQCdRAjLI4fBs9QIfQOHwcUEEFfXhAUAnUCVBQQA==');

    static Errors = {
        'NOT_FACTORY_OWNER': 50003,
        'NOT_PENDING_OWNER': 50004,
        'ERROR_WRONG_OP': 65535,
    }

    readonly address: c.Address
    readonly init: { code: c.Cell, data: c.Cell } | undefined

    protected constructor(address: c.Address, init?: { code: c.Cell, data: c.Cell }) {
        this.address = address;
        this.init = init;
    }

    static fromAddress(address: c.Address) {
        return new Factory(address);
    }

    static fromStorage(emptyStorage: {
        owner: c.Address
        pendingOwner: c.Address | null
        codes: CellRef<FactoryCodes>
    }, deployedOptions?: DeployedAddrOptions) {
        const initialState = {
            code: deployedOptions?.overrideContractCode ?? Factory.CodeCell,
            data: FactoryStorage.toCell(FactoryStorage.create(emptyStorage)),
        };
        const address = calculateDeployedAddress(initialState.code, initialState.data, deployedOptions ?? {});
        return new Factory(address, initialState);
    }

    static createCellOfDeployJettonVault(body: {
        queryId: uint64
        jettonMaster: c.Address
    }) {
        return DeployJettonVault.toCell(DeployJettonVault.create(body));
    }

    static createCellOfDeployTonVault(body: {
        queryId: uint64
    }) {
        return DeployTonVault.toCell(DeployTonVault.create(body));
    }

    static createCellOfFactoryCollectFees(body: {
        queryId: uint64
        pool: c.Address
        receiver: c.Address
    }) {
        return FactoryCollectFees.toCell(FactoryCollectFees.create(body));
    }

    static createCellOfFactorySetPoolFee(body: {
        queryId: uint64
        pool: c.Address
        newProtocolFeeBps: uint16
    }) {
        return FactorySetPoolFee.toCell(FactorySetPoolFee.create(body));
    }

    static createCellOfChangeFactoryOwner(body: {
        queryId: uint64
        newOwner: c.Address
    }) {
        return ChangeFactoryOwner.toCell(ChangeFactoryOwner.create(body));
    }

    static createCellOfClaimFactoryOwnership(body: {
        queryId: uint64
    }) {
        return ClaimFactoryOwnership.toCell(ClaimFactoryOwnership.create(body));
    }

    static createCellOfTopUpTons(body: {
    }) {
        return TopUpTons.toCell(TopUpTons.create());
    }

    async sendDeploy(provider: ContractProvider, via: Sender, msgValue: coins, extraOptions?: ExtraSendOptions) {
        return provider.internal(via, {
            value: msgValue,
            body: c.Cell.EMPTY,
            ...extraOptions
        });
    }

    async sendDeployJettonVault(provider: ContractProvider, via: Sender, msgValue: coins, body: {
        queryId: uint64
        jettonMaster: c.Address
    }, extraOptions?: ExtraSendOptions) {
        return provider.internal(via, {
            value: msgValue,
            body: DeployJettonVault.toCell(DeployJettonVault.create(body)),
            ...extraOptions
        });
    }

    async sendDeployTonVault(provider: ContractProvider, via: Sender, msgValue: coins, body: {
        queryId: uint64
    }, extraOptions?: ExtraSendOptions) {
        return provider.internal(via, {
            value: msgValue,
            body: DeployTonVault.toCell(DeployTonVault.create(body)),
            ...extraOptions
        });
    }

    async sendFactoryCollectFees(provider: ContractProvider, via: Sender, msgValue: coins, body: {
        queryId: uint64
        pool: c.Address
        receiver: c.Address
    }, extraOptions?: ExtraSendOptions) {
        return provider.internal(via, {
            value: msgValue,
            body: FactoryCollectFees.toCell(FactoryCollectFees.create(body)),
            ...extraOptions
        });
    }

    async sendFactorySetPoolFee(provider: ContractProvider, via: Sender, msgValue: coins, body: {
        queryId: uint64
        pool: c.Address
        newProtocolFeeBps: uint16
    }, extraOptions?: ExtraSendOptions) {
        return provider.internal(via, {
            value: msgValue,
            body: FactorySetPoolFee.toCell(FactorySetPoolFee.create(body)),
            ...extraOptions
        });
    }

    async sendChangeFactoryOwner(provider: ContractProvider, via: Sender, msgValue: coins, body: {
        queryId: uint64
        newOwner: c.Address
    }, extraOptions?: ExtraSendOptions) {
        return provider.internal(via, {
            value: msgValue,
            body: ChangeFactoryOwner.toCell(ChangeFactoryOwner.create(body)),
            ...extraOptions
        });
    }

    async sendClaimFactoryOwnership(provider: ContractProvider, via: Sender, msgValue: coins, body: {
        queryId: uint64
    }, extraOptions?: ExtraSendOptions) {
        return provider.internal(via, {
            value: msgValue,
            body: ClaimFactoryOwnership.toCell(ClaimFactoryOwnership.create(body)),
            ...extraOptions
        });
    }

    async sendTopUpTons(provider: ContractProvider, via: Sender, msgValue: coins, body: {
    }, extraOptions?: ExtraSendOptions) {
        return provider.internal(via, {
            value: msgValue,
            body: TopUpTons.toCell(TopUpTons.create()),
            ...extraOptions
        });
    }

    async getOwner(provider: ContractProvider): Promise<c.Address> {
        const r = StackReader.fromGetMethod(1, await provider.get('owner', []));
        return r.readSlice().loadAddress();
    }

    async getPendingOwner(provider: ContractProvider): Promise<c.Address | null> {
        const r = StackReader.fromGetMethod(1, await provider.get('pendingOwner', []));
        return r.readNullable<c.Address>(
            (r) => r.readSlice().loadAddress()
        );
    }

    async getDexConfig(provider: ContractProvider): Promise<c.Cell> {
        const r = StackReader.fromGetMethod(1, await provider.get('dexConfig', []));
        return r.readCell();
    }

    async getTonVaultAddress(provider: ContractProvider): Promise<c.Address> {
        const r = StackReader.fromGetMethod(1, await provider.get('tonVaultAddress', []));
        return r.readSlice().loadAddress();
    }

    async getJettonVaultAddress(provider: ContractProvider, jettonMaster: c.Address): Promise<c.Address> {
        const r = StackReader.fromGetMethod(1, await provider.get('jettonVaultAddress', [
            { type: 'slice', cell: makeCellFrom<c.Address>(jettonMaster,
                (v,b) => b.storeAddress(v)
            ) },
        ]));
        return r.readSlice().loadAddress();
    }

    async getPoolAddress(provider: ContractProvider, firstVault: c.Address, secondVault: c.Address): Promise<c.Address> {
        const r = StackReader.fromGetMethod(1, await provider.get('poolAddress', [
            { type: 'slice', cell: makeCellFrom<c.Address>(firstVault,
                (v,b) => b.storeAddress(v)
            ) },
            { type: 'slice', cell: makeCellFrom<c.Address>(secondVault,
                (v,b) => b.storeAddress(v)
            ) },
        ]));
        return r.readSlice().loadAddress();
    }

    async getLiquidityDepositAddress(provider: ContractProvider, firstVault: c.Address, secondVault: c.Address, firstAmount: coins, secondAmount: coins, lpTokensReceiver: c.Address, contractId: uint64): Promise<c.Address> {
        const r = StackReader.fromGetMethod(1, await provider.get('liquidityDepositAddress', [
            { type: 'slice', cell: makeCellFrom<c.Address>(firstVault,
                (v,b) => b.storeAddress(v)
            ) },
            { type: 'slice', cell: makeCellFrom<c.Address>(secondVault,
                (v,b) => b.storeAddress(v)
            ) },
            { type: 'int', value: firstAmount },
            { type: 'int', value: secondAmount },
            { type: 'slice', cell: makeCellFrom<c.Address>(lpTokensReceiver,
                (v,b) => b.storeAddress(v)
            ) },
            { type: 'int', value: contractId },
        ]));
        return r.readSlice().loadAddress();
    }

    async getSwapFeeValue(provider: ContractProvider, hops: bigint, exactOut: boolean): Promise<coins> {
        const r = StackReader.fromGetMethod(1, await provider.get('swapFeeValue', [
            { type: 'int', value: hops },
            { type: 'int', value: (exactOut ? -1n : 0n) },
        ]));
        return r.readBigInt();
    }

    async getLiquidityPartFeeValue(provider: ContractProvider): Promise<coins> {
        const r = StackReader.fromGetMethod(1, await provider.get('liquidityPartFeeValue', []));
        return r.readBigInt();
    }

    async getWithdrawFeeValue(provider: ContractProvider): Promise<coins> {
        const r = StackReader.fromGetMethod(1, await provider.get('withdrawFeeValue', []));
        return r.readBigInt();
    }
}
