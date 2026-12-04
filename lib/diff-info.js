// One drill-down blurb per chain-diff dimension: [what the dimension measures, why chains differ].
// These describe the dimension itself, not any chain; per-chain facts stay in data/diffs/<id>.json.
export const DIMENSION_INFO = {
  'consensus.settlement': [
    'The chain whose consensus ultimately settles this chain: where its canonical history is decided and, for rollups, where its data is posted and its state can be challenged.',
    'L1s settle themselves. Rollups post to an L1 (Ethereum or BSC) and inherit its finality, and some L1s add their own checkpoints to Ethereum.',
  ],
  'consensus.mechanism': [
    'How the chain picks who builds the next block and how nodes agree on it: the consensus protocol, and for rollups the sequencer that orders transactions.',
    'Each chain trades off validator count, block speed and trust. Some run BFT or proof-of-stake among many validators; rollups use a single sequencer and rely on the settlement chain for safety.',
  ],
  'consensus.finality': [
    'How long until an included block can be treated as irreversible, and what kind of guarantee that is: deterministic BFT finality, economic finality after epochs, or L1 finality of a posted batch.',
    'Fast BFT chains finalize in under a second. Ethereum-style chains wait for epochs. Rollups have a soft sequencer confirmation first and only become final once their batch is final on the settlement chain.',
  ],
  'consensus.validators': [
    'Who can produce or attest blocks: how large the active set is, whether anyone can join, and the stake or permission needed.',
    'Some chains are permissionless with a minimum stake, some cap the active set, some restrict it to approved operators, and rollups usually have one sequencer.',
  ],
  'blocks.time': [
    'The target time between consecutive blocks.',
    'Block time follows from the consensus design and network assumptions. Rollups and fast BFT chains produce blocks in fractions of a second; Ethereum uses fixed 12 s slots.',
  ],
  'blocks.gas_limit': [
    'The most execution gas one block can hold, which caps how much work fits in a block.',
    'It is set by validator vote, governance, or protocol parameters, and reflects how much throughput the node hardware and network are expected to handle. Some chains add a second cap in bytes.',
  ],
  'blocks.tx_gas_cap': [
    'The most gas a single transaction may use.',
    'Ethereum introduced a per-transaction cap (EIP-7825) so one transaction cannot fill a block. Chains adopt it as is, enforce a different number, or apply it only in the transaction pool.',
  ],
  'fees.gas_token': [
    'The asset used to pay gas.',
    'Most chains charge gas in their own native token. Rollups on Ethereum usually keep ETH. Tempo has no native token and charges in USD stablecoins.',
  ],
  'fees.eip1559': [
    'How the base fee moves with demand: the EIP-1559 controller, its elasticity and its adjustment speed.',
    'Chains retune the controller for faster blocks or steadier fees, replace it with their own dynamic fee, or switch it off and pin the base fee to 0.',
  ],
  'fees.min_base_fee': [
    'The lowest base fee the protocol allows.',
    'Some chains set a floor, fixed or voted by governance or validators, to limit spam; others have no protocol floor.',
  ],
  'fees.base_fee_dest': [
    'Where the base fee goes: burned, paid to validators, or collected by a vault or network account.',
    'Burning removes supply and pays nobody. Chains that want to pay operators, or that follow a different design, route it to validators, a fee vault or a burn address.',
  ],
  'fees.extra': [
    'Fee parts beyond execution gas: blob gas, the cost of posting data to a parent chain, operator fees, or minimum charges.',
    'Rollups charge users for the L1 data they consume. Some chains add operator fees or charge on gas limit rather than gas used. Blank cells mean no source was found, not that no extra fee exists.',
  ],
  'evm.baseline': [
    'Which Ethereum execution-layer fork the chain\'s EVM matches, such as Cancun, Prague or Osaka.',
    'Chains adopt Ethereum forks on their own schedule, sometimes only in part, so the baseline tells you which EIPs and opcodes to expect.',
  ],
  'evm.opcodes_added': [
    'Opcodes the chain adds beyond Ethereum, or Ethereum opcodes it does not have.',
    'Missing opcodes usually follow from an older fork baseline (for example no CLZ before Osaka) or from features the chain does not support, such as blobs.',
  ],
  'evm.opcodes_changed': [
    'Ethereum opcodes whose meaning differs on the chain: what PREVRANDAO, COINBASE, BLOCKHASH, NUMBER or TIMESTAMP return, and rules such as SELFDESTRUCT.',
    'Block-context opcodes read values the chain may not have (a RANDAO, a fee recipient) or that change meaning on an L2 (L1 versus L2 block numbers). Chains substitute constants, sequencer addresses or parent-chain values. Contracts that rely on these opcodes can behave differently.',
  ],
  'evm.gas_repricing': [
    'Changes to the gas cost of opcodes or state access relative to Ethereum\'s schedule.',
    'Chains reprice storage and account access to reflect their state size and hardware, remove refunds, or adopt Ethereum repricings on their own schedule.',
  ],
  'evm.contract_size': [
    'The largest deployed contract code and initcode allowed (EIP-170 and EIP-3860 on Ethereum).',
    'Some chains raise the limits to fit larger contracts; others keep Ethereum\'s 24,576 B code and 49,152 B initcode.',
  ],
  'precompiles.added': [
    'Precompiled contracts the chain adds at addresses Ethereum does not use.',
    'Chains expose their own features to contracts this way: staking, bridges and cross-chain messages, signature schemes, or native token standards.',
  ],
  'precompiles.missing': [
    'Ethereum precompiles the chain lacks or changes.',
    'Older fork baselines or unsupported features leave gaps, most often the BLS12-381 set (0x0b-0x11), KZG point evaluation (0x0a) or P256 (0x100).',
  ],
  'tx.types_added': [
    'The transaction types the chain accepts, by type byte.',
    'Rollups add system deposit types for messages from the settlement chain. Some chains drop blob transactions or add their own envelope.',
  ],
  'tx.blob': [
    'Whether the chain accepts blob-carrying transactions (type 3, EIP-4844).',
    'Blobs serve Ethereum\'s data-availability market. L2s post data to their settlement chain instead, and some L1s chose not to add blobs.',
  ],
  'tx.setcode': [
    'Whether EIP-7702 set-code transactions (type 4) are live, which let an EOA delegate to contract code.',
    'It arrived with Ethereum\'s Prague fork. Chains adopt it with their Prague-equivalent upgrade, skip it, or extend it with extra rules.',
  ],
  'da.layer': [
    'Where the chain\'s block data is published so others can reconstruct it.',
    'L1s keep data in their own blocks and may add blobs. Rollups post batches to their settlement chain as calldata or blobs.',
  ],
  'clients.execution': [
    'The software that executes blocks on the chain, and whether more than one implementation exists.',
    'Ethereum has several independent clients. Many chains run one client, often a fork of Geth or Reth with chain-specific changes.',
  ],
  'native.features': [
    'Protocol features the chain has that Ethereum does not, such as native token standards, alternate execution environments or new transaction flows.',
    'Each chain adds features for its own goals; this row lists the main ones with sources.',
  ],
  'ordering.mempool': [
    'Where pending transactions wait before inclusion (a public gossiped mempool, a sequencer-only pool, or local mempools) and what decides their order in a block (arrival time, priority fee, or builder bids).',
    'Public mempools expose pending transactions to everyone and invite front-running. Sequencer rollups keep the pool private and order by arrival or priority fee. Fast BFT chains may forward transactions only to upcoming leaders.',
  ],
  'rpc.block_tags': [
    'What the latest, safe and finalized block tags of eth_getBlockByNumber mean on the chain, and how far apart they were at a recorded RPC read.',
    'Ethereum defines safe and finalized from its proof-of-stake consensus. Other chains map the tags to their own finality stages: justified and finalized blocks, sequencer and L1 stages on rollups, or consensus states. Some chains return the same block for all three, and some do not support the safe tag.',
  ],
};
