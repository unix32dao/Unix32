#!/usr/bin/env bash
# Local-only simulation: fresh anvil (chain-id 97), anvil default unlocked test accounts, no keys used.
set -euo pipefail
export PATH=$PATH:$HOME/.foundry/bin
cd "$(dirname "$0")/.."
anvil --chain-id 97 --port 8547 --silent & APID=$!
trap "kill $APID" EXIT
sleep 2
R=http://127.0.0.1:8547
ACCTS=($(cast rpc eth_accounts --rpc-url $R | jq -r ".[]"))
export LP_HOLDER=${ACCTS[1]} COMMUNITY_POOL=${ACCTS[2]} ECO_TREASURY=${ACCTS[3]} OPS_TREASURY=${ACCTS[4]}
forge script script/Deploy.s.sol:Deploy --rpc-url $R --broadcast --unlocked --sender ${ACCTS[0]} 2>&1 | grep -vE "^\s*$" | tail -n 25
T=$(jq -r '.transactions[0].contractAddress' broadcast/Deploy.s.sol/97/run-latest.json)
echo "token=$T"
echo "name/symbol/decimals: $(cast call $T 'name()(string)' --rpc-url $R) $(cast call $T 'symbol()(string)' --rpc-url $R) $(cast call $T 'decimals()(uint8)' --rpc-url $R)"
echo "totalSupply: $(cast call $T 'totalSupply()(uint256)' --rpc-url $R)"
for a in $LP_HOLDER $COMMUNITY_POOL $ECO_TREASURY $OPS_TREASURY; do echo "bal $a $(cast call $T 'balanceOf(address)(uint256)' $a --rpc-url $R)"; done
cast send $T 'transfer(address,uint256)' ${ACCTS[5]} 1000000000000000000000 --from $LP_HOLDER --unlocked --rpc-url $R >/dev/null && echo "transfer 1000 U32 -> acct5 ok: $(cast call $T 'balanceOf(address)(uint256)' ${ACCTS[5]} --rpc-url $R)"
if cast send $T 'transfer(address,uint256)' 0x000000000000000000000000000000000000dEaD 1 --from $LP_HOLDER --unlocked --rpc-url $R >/dev/null 2>&1; then echo "dEaD transfer UNEXPECTEDLY ok"; else echo "transfer to 0xdEaD reverted (expected)"; fi
echo "totalSupply after: $(cast call $T 'totalSupply()(uint256)' --rpc-url $R)"
# move broadcast record so it is not confused with a real testnet deployment
mkdir -p sim/out && mv broadcast/Deploy.s.sol/97 sim/out/anvil-local-97 && rmdir -p broadcast/Deploy.s.sol 2>/dev/null || true
