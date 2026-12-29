#!/usr/bin/env bash
# Full deployment simulation on a LOCAL anvil fork of BSC testnet (chainId 97) using the real
# test wallets from testnet-wallets/ (deployer signs with its encrypted keystore).
# Every transaction goes to the local fork only. Nothing is broadcast to the real testnet or mainnet.
set -euo pipefail
export PATH=$PATH:$HOME/.foundry/bin
cd "$(dirname "$0")/.."
FORK=${FORK_URL:-https://bsc-testnet-dataseed.bnbchain.org}
W=testnet-wallets
anvil --fork-url $FORK --chain-id 97 --port 8549 --silent & APID=$!
trap "kill $APID" EXIT
sleep 6
R=http://127.0.0.1:8549
[ "$(cast chain-id --rpc-url $R)" = "97" ] || { echo "not a chain-97 fork"; exit 1; }
addr() { cast wallet address --keystore $W/$1 --password-file $W/.password; }
DEP=$(addr u32-deployer); LP_HOLDER=$(addr u32-lp); COMMUNITY_POOL=$(addr u32-community); ECO_TREASURY=$(addr u32-eco); OPS_TREASURY=$(addr u32-ops)
export LP_HOLDER COMMUNITY_POOL ECO_TREASURY OPS_TREASURY
echo "fork block $(cast block-number --rpc-url $R)"
for a in $DEP $LP_HOLDER $COMMUNITY_POOL $ECO_TREASURY $OPS_TREASURY; do
  echo "  $a real-testnet code=$(cast code $a --rpc-url $R) nonce=$(cast nonce $a --rpc-url $R) bal=$(cast balance $a --rpc-url $R)"
done
cast rpc anvil_setBalance $DEP 0x16345785D8A0000 --rpc-url $R >/dev/null   # 0.1 tBNB, fork only
forge script script/Deploy.s.sol:Deploy --rpc-url $R --broadcast \
  --keystore $W/u32-deployer --password-file $W/.password --sender $DEP > /tmp/u32_fork_wallets.log 2>&1 || { tail -n 30 /tmp/u32_fork_wallets.log; exit 1; }
J=broadcast/Deploy.s.sol/97/run-latest.json
T=$(jq -r '.transactions[0].contractAddress' $J)
GAS=$(jq -r '.receipts[0].gasUsed' $J)
echo "U32 on fork: $T  deploy gasUsed=$((GAS))  deployer bal after=$(cast balance $DEP --rpc-url $R --ether) tBNB"
echo "name=$(cast call $T 'name()(string)' --rpc-url $R) symbol=$(cast call $T 'symbol()(string)' --rpc-url $R) decimals=$(cast call $T 'decimals()(uint8)' --rpc-url $R)"
echo "totalSupply=$(cast call $T 'totalSupply()(uint256)' --rpc-url $R)"
SUM=0
for pair in LP:$LP_HOLDER COMMUNITY:$COMMUNITY_POOL ECO:$ECO_TREASURY OPS:$OPS_TREASURY; do
  n=${pair%%:*}; a=${pair#*:}
  b=$(cast call $T 'balanceOf(address)(uint256)' $a --rpc-url $R | awk '{print $1}'); SUM=$(python3 -c "print($SUM+$b)")
  echo "  $n $a $(python3 -c "print($b//10**18)") U32"
done
echo "sum of 4 balances=$SUM  deployer U32 bal=$(cast call $T 'balanceOf(address)(uint256)' $DEP --rpc-url $R)"
echo "AddLiquidity default run (must skip):"
U32_TOKEN=$T forge script script/AddLiquidity.s.sol:AddLiquidity --rpc-url $R 2>&1 | grep -E "skipping|Error" || true
echo "attack checks on fork:"
cast rpc anvil_setBalance $OPS_TREASURY 0x16345785D8A0000 --rpc-url $R >/dev/null
cast rpc anvil_impersonateAccount $OPS_TREASURY --rpc-url $R >/dev/null
for bad in 0x0000000000000000000000000000000000000000 0x000000000000000000000000000000000000dEaD $T; do
  st=$(cast send $T 'transfer(address,uint256)' $bad 1 --gas-limit 100000 --from $OPS_TREASURY --unlocked --rpc-url $R --json | jq -r .status)
  echo "  transfer 1 wei to $bad status=$st (0x0 = reverted, expected)"
done
cast call $T 'mint(address,uint256)' $OPS_TREASURY 1 --rpc-url $R >/dev/null 2>&1 && echo "  mint EXISTS (unexpected)" || echo "  mint(address,uint256) -> reverts"
cast call $T 'burn(uint256)' 1 --rpc-url $R >/dev/null 2>&1 && echo "  burn EXISTS (unexpected)" || echo "  burn(uint256) -> reverts"
cast call $T 'owner()' --rpc-url $R >/dev/null 2>&1 && echo "  owner EXISTS (unexpected)" || echo "  owner() -> reverts"
echo "totalSupply after attacks=$(cast call $T 'totalSupply()(uint256)' --rpc-url $R)"
mkdir -p sim/out && rm -rf sim/out/fork-wallets-97 && mv broadcast/Deploy.s.sol/97 sim/out/fork-wallets-97 && rmdir -p broadcast/Deploy.s.sol 2>/dev/null || true
if [ "${RUN_LOGGER:-1}" = "1" ]; then
  rm -rf /tmp/u32-fork-logs
  /workspace/tx-src/venv/bin/python tools/logger/u32_event_logger.py --rpc $R --token $T --from-block $(( $(jq -r '.receipts[0].blockNumber' sim/out/fork-wallets-97/run-latest.json) )) --out-dir /tmp/u32-fork-logs --once | tail -n 6
fi
