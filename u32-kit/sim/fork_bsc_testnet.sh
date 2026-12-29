#!/usr/bin/env bash
# Fork simulation: local anvil forking BSC testnet (read-only use of the public RPC).
# Every transaction below goes to the LOCAL fork only; nothing is sent to the real testnet.
set -euo pipefail
export PATH=$PATH:$HOME/.foundry/bin
cd "$(dirname "$0")/.."
FORK=${FORK_URL:-https://bsc-testnet-rpc.publicnode.com}
anvil --fork-url $FORK --chain-id 97 --port 8548 --silent & APID=$!
trap "kill $APID" EXIT
sleep 6
R=http://127.0.0.1:8548
ROUTER=0xD99D1c33F9fC3444f8101754aBC46c52416550D1
FACTORY=0x6725F303b657a9451d8BA641348b6761A6CC7a17
WBNB=0xae13d989daC2f0dEbFf460aC112a837C89BAa7cd
echo "fork chainId=$(cast chain-id --rpc-url $R) block=$(cast block-number --rpc-url $R)"
echo "router.factory=$(cast call $ROUTER 'factory()(address)' --rpc-url $R) router.WETH=$(cast call $ROUTER 'WETH()(address)' --rpc-url $R)"
# NOTE: anvil's well-known default accounts are EIP-7702-delegated to sweeper contracts on the
# real BSC testnet (their keys are public), so BNB sent to them is swept even on a fork.
# Use fresh keyless addresses + anvil impersonation instead.
DEP=0x000000000000000000000000000000000000D001
LP_HOLDER=0x000000000000000000000000000000000000A001; COMMUNITY_POOL=0x000000000000000000000000000000000000A002
ECO_TREASURY=0x000000000000000000000000000000000000A003; OPS_TREASURY=0x000000000000000000000000000000000000A004
U=0x000000000000000000000000000000000000B001
for a in $DEP $LP_HOLDER $COMMUNITY_POOL $ECO_TREASURY $OPS_TREASURY $U; do
  cast rpc anvil_impersonateAccount $a --rpc-url $R >/dev/null
  cast rpc anvil_setBalance $a 0x56BC75E2D63100000 --rpc-url $R >/dev/null   # 100 tBNB, fork only
done
echo "code at test user (should be 0x): $(cast code $U --rpc-url $R)"
export LP_HOLDER COMMUNITY_POOL ECO_TREASURY OPS_TREASURY
forge script script/Deploy.s.sol:Deploy --rpc-url $R --broadcast --unlocked --sender $DEP >/tmp/fork_deploy.log 2>&1 || { tail -n 30 /tmp/fork_deploy.log; exit 1; }
T=$(jq -r '.transactions[0].contractAddress' broadcast/Deploy.s.sol/97/run-latest.json)
echo "U32 token on fork: $T  totalSupply=$(cast call $T 'totalSupply()(uint256)' --rpc-url $R)"
for a in $LP_HOLDER $COMMUNITY_POOL $ECO_TREASURY $OPS_TREASURY; do echo "  bal $a $(cast call $T 'balanceOf(address)(uint256)' $a --rpc-url $R)"; done
DL=$(( $(cast block --rpc-url $R -f timestamp) + 3600 ))
TOK=1000000000000000000000000   # 1,000,000 U32 (wei)
cast send $T 'approve(address,uint256)' $ROUTER $TOK --from $LP_HOLDER --unlocked --rpc-url $R >/dev/null
cast send $ROUTER 'addLiquidityETH(address,uint256,uint256,uint256,address,uint256)' $T $TOK 0 0 $LP_HOLDER $DL --value 1ether --from $LP_HOLDER --unlocked --rpc-url $R >/dev/null
PAIR=$(cast call $FACTORY 'getPair(address,address)(address)' $T $WBNB --rpc-url $R)
echo "addLiquidityETH: 1,000,000 U32 + 1 tBNB -> pair $PAIR"
echo "pair reserves: $(cast call $PAIR 'getReserves()(uint112,uint112,uint32)' --rpc-url $R | head -n 2 | tr '\n' ' ') token0=$(cast call $PAIR 'token0()(address)' --rpc-url $R)"
echo "LP tokens held by LP_HOLDER: $(cast call $PAIR 'balanceOf(address)(uint256)' $LP_HOLDER --rpc-url $R)"
cast send $ROUTER 'swapExactETHForTokens(uint256,address[],address,uint256)' 0 "[$WBNB,$T]" $U $DL --value 0.01ether --from $U --unlocked --rpc-url $R >/dev/null
GOT=$(cast call $T 'balanceOf(address)(uint256)' $U --rpc-url $R | awk '{print $1}')
echo "swap 0.01 tBNB -> U32: received $GOT wei ($(python3 -c "print($GOT/1e18)") U32)"
HALF=$(python3 -c "print($GOT//2)")
cast send $T 'approve(address,uint256)' $ROUTER $HALF --from $U --unlocked --rpc-url $R >/dev/null
B0=$(cast balance $U --rpc-url $R | awk '{print $1}')
RCPT=$(cast send $ROUTER 'swapExactTokensForETH(uint256,uint256,address[],address,uint256)' $HALF 0 "[$T,$WBNB]" $U $DL --from $U --unlocked --rpc-url $R --json)
GASCOST=$(echo "$RCPT" | python3 -c "import sys,json;r=json.load(sys.stdin);print(int(r['gasUsed'],16)*int(r['effectiveGasPrice'],16))")
B1=$(cast balance $U --rpc-url $R | awk '{print $1}')
echo "swap $(python3 -c "print($HALF/1e18)") U32 -> tBNB: received $(python3 -c "print(($B1-$B0+$GASCOST)/1e18)") tBNB (gas excluded), status=$(echo "$RCPT" | jq -r .status)"
echo "U32 left with user: $(cast call $T 'balanceOf(address)(uint256)' $U --rpc-url $R)"
echo "totalSupply after LP + swaps: $(cast call $T 'totalSupply()(uint256)' --rpc-url $R)"
mkdir -p sim/out && rm -rf sim/out/fork-bsc-testnet-97 && mv broadcast/Deploy.s.sol/97 sim/out/fork-bsc-testnet-97 && rmdir -p broadcast/Deploy.s.sol 2>/dev/null || true
