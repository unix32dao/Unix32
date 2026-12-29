"""Local in-memory EVM test for Unix32.sol (py-evm via eth-tester). No network, no real keys."""
import json, subprocess
from web3 import Web3, EthereumTesterProvider

OZ = "../oz5/node_modules/@openzeppelin/"
out = subprocess.run(["solc", f"@openzeppelin/={OZ}", "--optimize", "--combined-json", "abi,bin", "Unix32.sol"],
                     capture_output=True, text=True, check=True).stdout
art = json.loads(out)["contracts"]
art = [v for k, v in art.items() if k.endswith(":Unix32")][0]
abi = art["abi"] if isinstance(art["abi"], list) else json.loads(art["abi"])

w3 = Web3(EthereumTesterProvider())
a, b, c = w3.eth.accounts[:3]
UNIT = 10**18
TOTAL = 2_147_483_647 * UNIT
DEAD = Web3.to_checksum_address("0x000000000000000000000000000000000000dEaD")
C = w3.eth.contract(abi=abi, bytecode=art["bin"])

def deploy(recips, amts):
    tx = C.constructor(recips, amts).transact({"from": a})
    return w3.eth.contract(address=w3.eth.wait_for_transaction_receipt(tx).contractAddress, abi=abi)

def reverts(fn):
    try:
        fn(); return False
    except Exception:
        return True

results = []
def check(name, cond):
    results.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name)

tok = deploy([a, b], [TOTAL - 1_000 * UNIT, 1_000 * UNIT])
check("totalSupply == 2,147,483,647e18 after deploy", tok.functions.totalSupply().call() == TOTAL)
check("name/symbol", tok.functions.name().call() == "Unix32" and tok.functions.symbol().call() == "U32")
check("no burn() in ABI", not any(e.get("name") in ("burn", "burnFrom") for e in abi))
tok.functions.transfer(b, 5 * UNIT).transact({"from": a})
check("normal transfer works", tok.functions.balanceOf(b).call() == 1_005 * UNIT)
check("transfer to address(0) reverts", reverts(lambda: tok.functions.transfer("0x" + "0"*40, 1).transact({"from": a})))
check("transfer to 0xdead reverts", reverts(lambda: tok.functions.transfer(DEAD, 1).transact({"from": a})))
check("transfer to token contract reverts", reverts(lambda: tok.functions.transfer(tok.address, 1).transact({"from": a})))
tok.functions.approve(c, 10).transact({"from": a})
check("transferFrom to 0xdead reverts", reverts(lambda: tok.functions.transferFrom(a, DEAD, 1).transact({"from": c})))
check("totalSupply unchanged after all attempts", tok.functions.totalSupply().call() == TOTAL)
check("deploy with sum != TOTAL reverts", reverts(lambda: deploy([a], [TOTAL - 1])))
check("deploy to 0xdead reverts", reverts(lambda: deploy([DEAD], [TOTAL])))
check("deploy to address(0) reverts", reverts(lambda: deploy(["0x" + "0"*40], [TOTAL])))
print(f"{sum(ok for _, ok in results)}/{len(results)} passed")
